import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import Anthropic from '@anthropic-ai/sdk';
import type { Project, Sequence } from '../src/schema/project';
import { projectSchema } from '../src/schema/project';
import { buildCatalogue, checkGenerated, withFreshIds } from '../src/ai/catalogue';
import { buildRetryPrompt, buildSystemPrompt, buildUserPrompt, extractJson } from '../src/ai/prompt';
import type { AiBackend, AiStatus, GenerateResult } from '../src/ai/types';
import { loadLibrary, ROOT } from './library';

/**
 * Generates sequences from a description. Two backends:
 *
 * - "claude-code" (default): runs the Claude Code CLI already installed and
 *   signed in on this Mac (`claude -p`), so it uses the user's own Claude
 *   plan. The app never sees or stores any Claude login.
 * - "api": calls the Claude API with an Anthropic API key, from the
 *   ANTHROPIC_API_KEY environment variable or saved in the settings file.
 *
 * Keys stay in this server. The browser only learns whether one is set.
 */

/** Git-ignored (*.local.json). Holds the chosen backend and an optional API key. */
const SETTINGS_FILE = path.join(ROOT, 'ai-settings.local.json');
const API_MODEL = process.env.AI_MODEL ?? 'claude-opus-5-5';
const MAX_ATTEMPTS = 3;
const CLI_TIMEOUT_MS = 5 * 60_000;

type Settings = { backend: AiBackend; apiKey?: string };

const readSettings = async (): Promise<Settings> => {
  try {
    const raw = JSON.parse(await fs.readFile(SETTINGS_FILE, 'utf8')) as Partial<Settings>;
    return { backend: raw.backend === 'api' ? 'api' : 'claude-code', apiKey: raw.apiKey || undefined };
  } catch {
    return { backend: 'claude-code' };
  }
};

const writeSettings = async (s: Settings) => {
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(s, null, 2) + '\n', { mode: 0o600 });
};

export class AiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

// ---- Claude Code CLI ------------------------------------------------------

const run = (file: string, args: string[], timeout = 15_000) =>
  new Promise<{ ok: boolean; stdout: string; stderr: string }>((resolve) =>
    execFile(file, args, { timeout, env: cliEnv() }, (err, stdout, stderr) => resolve({ ok: !err, stdout, stderr })),
  );

/** The CLI's environment, without an API key, so it always uses the signed-in plan. */
const cliEnv = () => {
  const env = { ...process.env };
  delete env.ANTHROPIC_API_KEY;
  return env;
};

/** Where `claude` usually lives, after whatever is on PATH. */
const cliCandidates = () => [
  ...(process.env.CLAUDE_CLI_PATH ? [process.env.CLAUDE_CLI_PATH] : []),
  'claude',
  path.join(os.homedir(), '.claude/local/claude'),
  path.join(os.homedir(), '.local/bin/claude'),
  '/opt/homebrew/bin/claude',
  '/usr/local/bin/claude',
];

const findCli = async (): Promise<{ path: string; version: string } | null> => {
  for (const file of cliCandidates()) {
    const r = await run(file, ['--version']);
    if (r.ok) return { path: file, version: r.stdout.replace(/\(Claude Code\)/, '').trim() };
  }
  return null;
};

const cliSignedIn = async (cli: string): Promise<boolean | null> => {
  const r = await run(cli, ['auth', 'status', '--json']);
  try {
    return Boolean((JSON.parse(r.stdout) as { loggedIn?: boolean }).loggedIn);
  } catch {
    return null; // Older CLI without `auth status`: find out when we generate.
  }
};

const NOT_INSTALLED =
  "Claude Code isn't installed on this Mac, or the server can't find it. Install it from claude.com/claude-code, " +
  'sign in by running `claude` in Terminal, then try again. If it is installed somewhere unusual, start the server ' +
  'with CLAUDE_CLI_PATH set to it.';
const NOT_SIGNED_IN = "Claude Code isn't signed in. Run `claude` in Terminal, type /login, sign in, then try again.";

type CliResult = { result?: string; is_error?: boolean; session_id?: string; subtype?: string };

/** One headless Claude Code turn. Runs in an empty folder with no tools, so it can only answer. */
const cliTurn = (cli: string, system: string, prompt: string, sessionId?: string) =>
  new Promise<{ text: string; sessionId?: string }>((resolve, reject) => {
    void fs.mkdtemp(path.join(os.tmpdir(), 'ui-sequencer-')).then((cwd) => {
      const args = ['-p', '--output-format', 'json', '--tools', '', '--strict-mcp-config', '--system-prompt', system];
      if (sessionId) args.push('--resume', sessionId);
      const child = spawn(cli, args, { cwd, env: cliEnv() });
      let stdout = '';
      let stderr = '';
      const timer = setTimeout(() => child.kill(), CLI_TIMEOUT_MS);
      child.stdout.on('data', (d: Buffer) => (stdout += d));
      child.stderr.on('data', (d: Buffer) => (stderr += d));
      child.on('error', () => reject(new AiError(NOT_INSTALLED)));
      child.on('close', () => {
        clearTimeout(timer);
        void fs.rm(cwd, { recursive: true, force: true });
        let out: CliResult;
        try {
          out = JSON.parse(stdout) as CliResult;
        } catch {
          const msg = (stderr || stdout).trim();
          return reject(new AiError(/log ?in|auth|api key/i.test(msg) ? NOT_SIGNED_IN : `Claude Code failed: ${msg || 'no output'}`, 502));
        }
        const text = out.result ?? '';
        if (out.is_error) {
          return reject(new AiError(/log ?in|auth|api key|credential/i.test(text) ? NOT_SIGNED_IN : `Claude Code failed: ${text || out.subtype}`, 502));
        }
        resolve({ text, sessionId: out.session_id });
      });
      child.stdin.end(prompt);
    }, reject);
  });

// ---- Claude API -------------------------------------------------------------

const apiKeyOf = async () => process.env.ANTHROPIC_API_KEY || (await readSettings()).apiKey;

const apiTurn = async (client: Anthropic, system: string, messages: Anthropic.Beta.BetaMessageParam[]) => {
  const stream = client.beta.messages.stream({
    model: API_MODEL,
    max_tokens: 64000,
    system,
    messages,
    output_config: { effort: 'medium' },
    // If the model declines, the API retries on another model in the same call.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
  });
  const response = await stream.finalMessage();
  if (response.stop_reason === 'refusal') throw new AiError("Claude declined to write that. Try rewording the description.", 422);
  if (response.stop_reason === 'max_tokens') throw new AiError('The reply was too long. Try asking for fewer sequences at once.', 422);
  messages.push({ role: 'assistant', content: response.content });
  return response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n');
};

const apiError = (err: unknown): never => {
  if (err instanceof AiError) throw err;
  if (err instanceof Anthropic.AuthenticationError) throw new AiError('The Anthropic API key was rejected. Check it in AI settings.', 401);
  if (err instanceof Anthropic.PermissionDeniedError) throw new AiError("That API key can't use this model.", 403);
  if (err instanceof Anthropic.RateLimitError) throw new AiError('The Claude API is rate limiting this key. Wait a moment and try again.', 429);
  if (err instanceof Anthropic.APIError) throw new AiError(`Claude API error ${err.status ?? ''}: ${err.message}`, 502);
  if (err instanceof Anthropic.APIConnectionError) throw new AiError("Couldn't reach the Claude API. Check your connection.", 502);
  throw err;
};

// ---- Shared ----------------------------------------------------------------

/** An example sequence for the prompt: the demo project's first, if it's still there. */
const exampleSequence = async (): Promise<Sequence | undefined> => {
  try {
    const raw = JSON.parse(await fs.readFile(path.join(ROOT, 'projects/three-apps.json'), 'utf8'));
    const p = projectSchema.safeParse(raw);
    return p.success ? p.data.sequences.find((s) => s.actions.length > 0) : undefined;
  } catch {
    return undefined;
  }
};

export const aiStatus = async (): Promise<AiStatus> => {
  const settings = await readSettings();
  const cli = await findCli();
  const signedIn = cli ? await cliSignedIn(cli.path) : null;
  const key = process.env.ANTHROPIC_API_KEY ? 'env' : settings.apiKey ? 'settings' : null;
  const raw = process.env.ANTHROPIC_API_KEY || settings.apiKey;
  return {
    backend: settings.backend,
    claudeCode: { installed: Boolean(cli), version: cli?.version, signedIn },
    api: { keySource: key, keyHint: raw ? `…${raw.slice(-4)}` : undefined, model: API_MODEL },
  };
};

export const updateAiSettings = async (patch: { backend?: unknown; apiKey?: unknown }) => {
  const s = await readSettings();
  if (patch.backend !== undefined) {
    if (patch.backend !== 'api' && patch.backend !== 'claude-code') throw new AiError('Unknown backend');
    s.backend = patch.backend;
  }
  if (patch.apiKey !== undefined) {
    const key = String(patch.apiKey ?? '').trim();
    if (key && !key.startsWith('sk-ant-')) throw new AiError("That doesn't look like an Anthropic API key (they start sk-ant-).");
    s.apiKey = key || undefined;
  }
  await writeSettings(s);
  return aiStatus();
};

/**
 * Turns a description into sequences that pass every check the editor and
 * renderer rely on. Problems go back to Claude to fix, up to MAX_ATTEMPTS.
 */
export const generateSequences = async (description: string, rawProject: unknown): Promise<GenerateResult> => {
  if (!description.trim()) throw new AiError('Describe what should happen first.');
  const parsedProject = projectSchema.safeParse(rawProject);
  const project: Project | null = parsedProject.success ? parsedProject.data : null;
  const fps = project?.fps ?? 30;
  const library = await loadLibrary();
  const system = buildSystemPrompt(buildCatalogue(library), await exampleSequence());
  let prompt = buildUserPrompt(description, project);

  const settings = await readSettings();
  let turn: (prompt: string) => Promise<string>;
  if (settings.backend === 'api') {
    const apiKey = await apiKeyOf();
    if (!apiKey) throw new AiError('Add an Anthropic API key in AI settings, or switch to Claude Code.');
    const client = new Anthropic({ apiKey });
    const messages: Anthropic.Beta.BetaMessageParam[] = [];
    turn = async (text) => {
      messages.push({ role: 'user', content: text });
      return apiTurn(client, system, messages).catch(apiError);
    };
  } else {
    const cli = await findCli();
    if (!cli) throw new AiError(NOT_INSTALLED);
    if ((await cliSignedIn(cli.path)) === false) throw new AiError(NOT_SIGNED_IN);
    let sessionId: string | undefined;
    turn = async (text) => {
      const r = await cliTurn(cli.path, system, text, sessionId);
      sessionId = r.sessionId;
      return r.text;
    };
  }

  let problems: string[] = [];
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const reply = await turn(prompt);
    let json: unknown;
    try {
      json = extractJson(reply);
    } catch (e) {
      problems = [`The reply wasn't valid JSON: ${e instanceof Error ? e.message : String(e)}`];
      prompt = buildRetryPrompt(problems);
      continue;
    }
    const checked = checkGenerated(json, library, fps);
    if (checked.value) {
      let n = 0;
      const ids = () => `${Date.now().toString(36)}${(n++).toString(36)}`;
      return {
        sequences: withFreshIds(checked.value.sequences, (prefix) => `${prefix}-${ids()}`),
        notes: checked.value.notes,
        attempts: attempt,
      };
    }
    problems = checked.problems;
    prompt = buildRetryPrompt(problems);
  }
  throw new AiError(`Claude couldn't produce a valid sequence after ${MAX_ATTEMPTS} tries. Last problems: ${problems.slice(0, 5).join('; ')}`, 422);
};
