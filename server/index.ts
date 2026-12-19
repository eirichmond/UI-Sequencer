import express from 'express';
import cors from 'cors';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { ensureBrowser } from '@remotion/renderer';
import { projectSchema } from '../src/schema/project';
import type { ExportEvent, ExportRequest } from '../src/lib/export';
import { BROWSER_EXECUTABLE, OUT_DIR, ROOT, runExport } from './render';
import { LibraryError, loadLibrary, saveScreenshotApp } from './library';
import { AiError, aiStatus, generateSequences, updateAiSettings } from './ai';

const PORT = Number(process.env.RENDER_SERVER_PORT ?? 3101);
const PROJECTS_DIR = path.join(ROOT, 'projects');
const WALLPAPERS_DIR = path.join(ROOT, 'public/wallpapers');

const app = express();
app.use(cors());
app.use(express.json({ limit: '120mb' }));

const safeId = (id: string) => /^[a-z0-9][a-z0-9-_]*$/i.test(id);

// ---- Projects -------------------------------------------------------------

app.get('/api/projects', async (_req, res) => {
  const files = (await fs.readdir(PROJECTS_DIR)).filter((f) => f.endsWith('.json'));
  res.json(files.map((f) => f.replace(/\.json$/, '')));
});

app.get('/api/projects/:id', async (req, res) => {
  if (!safeId(req.params.id)) return void res.status(400).json({ error: 'Bad project id' });
  try {
    const raw = JSON.parse(await fs.readFile(path.join(PROJECTS_DIR, `${req.params.id}.json`), 'utf8'));
    const parsed = projectSchema.safeParse(raw);
    if (!parsed.success) return void res.status(422).json({ error: 'Invalid project', issues: parsed.error.issues });
    res.json(parsed.data);
  } catch {
    res.status(404).json({ error: 'Project not found' });
  }
});

app.put('/api/projects/:id', async (req, res) => {
  if (!safeId(req.params.id)) return void res.status(400).json({ error: 'Bad project id' });
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(422).json({ error: 'Invalid project', issues: parsed.error.issues });
  const file = path.join(PROJECTS_DIR, `${req.params.id}.json`);
  // "Save as" must not overwrite another project by accident.
  if (req.query.create === '1') {
    const exists = await fs.access(file).then(() => true, () => false);
    if (exists) return void res.status(409).json({ error: `There's already a project called ${req.params.id}` });
  }
  await fs.writeFile(file, JSON.stringify(parsed.data, null, 2) + '\n');
  res.json({ ok: true });
});

app.get('/api/wallpapers', async (_req, res) => {
  const files = (await fs.readdir(WALLPAPERS_DIR)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));
  res.json(files.map((f) => `wallpapers/${f}`));
});

// ---- Simple (screenshot) apps -------------------------------------------

app.get('/api/screenshot-apps', async (_req, res) => {
  res.json(await loadLibrary());
});

app.put('/api/screenshot-apps/:id', async (req, res) => {
  const def = req.body?.def as { id?: string } | undefined;
  if (!safeId(req.params.id) || def?.id !== req.params.id) return void res.status(400).json({ error: 'Bad app id' });
  try {
    const saved = await saveScreenshotApp(def, (req.body?.images ?? {}) as Record<string, string>);
    res.json(saved);
  } catch (err) {
    if (err instanceof LibraryError) return void res.status(422).json({ error: err.message });
    throw err;
  }
});

// ---- Generate sequences with Claude ---------------------------------------

const aiFail = (res: express.Response, err: unknown) => {
  if (err instanceof AiError) return void res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: err instanceof Error ? err.message : String(err) });
};

app.get('/api/ai/settings', async (_req, res) => {
  aiStatus().then((s) => res.json(s), (err: unknown) => aiFail(res, err));
});

app.put('/api/ai/settings', async (req, res) => {
  updateAiSettings(req.body ?? {}).then((s) => res.json(s), (err: unknown) => aiFail(res, err));
});

app.post('/api/ai/generate', async (req, res) => {
  generateSequences(String(req.body?.prompt ?? ''), req.body?.project).then(
    (r) => res.json(r),
    (err: unknown) => aiFail(res, err),
  );
});

// ---- Rendering ------------------------------------------------------------

type Job = { events: ExportEvent[]; listeners: Set<(e: ExportEvent) => void>; finished: boolean };
const jobs = new Map<string, Job>();
let queue: Promise<void> = Promise.resolve();

app.post('/api/render', (req, res) => {
  const parsed = projectSchema.safeParse(req.body?.project);
  if (!parsed.success) return void res.status(422).json({ error: 'Invalid project', issues: parsed.error.issues });
  const body = req.body as ExportRequest;
  const exportReq: ExportRequest = { project: parsed.data, scope: body.scope ?? 'separate', sequenceId: body.sequenceId };

  const id = randomUUID();
  const job: Job = { events: [], listeners: new Set(), finished: false };
  jobs.set(id, job);
  const emit = (e: ExportEvent) => {
    job.events.push(e);
    if (e.type === 'done' || e.type === 'error') job.finished = true;
    job.listeners.forEach((l) => l(e));
  };
  // One render at a time; renders already use several CPU cores each.
  queue = queue.then(() =>
    runExport(exportReq, emit).catch((err: unknown) => {
      console.error(err);
      emit({ type: 'error', message: err instanceof Error ? err.message : String(err) });
    }),
  );
  res.json({ jobId: id });
});

/** Server-Sent Events: replays everything so far, then streams new events. */
app.get('/api/render/:id/events', (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return void res.status(404).end();
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  const send = (e: ExportEvent) => {
    res.write(`data: ${JSON.stringify(e)}\n\n`);
    if (e.type === 'done' || e.type === 'error') res.end();
  };
  job.events.forEach(send);
  if (job.finished) return;
  job.listeners.add(send);
  req.on('close', () => job.listeners.delete(send));
});

/** Opens the output folder in Finder (macOS). */
app.post('/api/reveal', (req, res) => {
  const target = path.resolve(String(req.body?.path ?? OUT_DIR));
  if (!target.startsWith(OUT_DIR)) return void res.status(400).json({ error: 'Only folders inside out/ can be opened' });
  if (process.platform !== 'darwin') return void res.json({ ok: false, path: target });
  execFile('open', [target], (err) => res.json({ ok: !err, path: target }));
});

// Keep the server up if a render fails in an unexpected place.
process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));

app.listen(PORT, () => {
  console.log(`Render server on http://localhost:${PORT}`);
  // Download Chrome Headless Shell up front so the first export doesn't stall.
  ensureBrowser({ browserExecutable: BROWSER_EXECUTABLE }).catch((err) =>
    console.error('Could not prepare the browser for rendering:', err instanceof Error ? err.message : err),
  );
});
