import { projectSchema, type Project } from '../schema/project';
import type { ExportEvent, ExportRequest } from '../lib/export';
import type { AiBackend, AiStatus, GenerateResult } from '../ai/types';
import type { ScreenshotAppDef, ScreenshotLibrary } from '../registry/apps/screenshot/schema';

const json = async <T>(res: Response): Promise<T> => {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `Request failed (${res.status})`);
  return body as T;
};

export const api = {
  listProjects: () => fetch('/api/projects').then((r) => json<string[]>(r)),
  loadProject: async (id: string): Promise<Project> =>
    projectSchema.parse(await fetch(`/api/projects/${id}`).then((r) => json<unknown>(r))),
  /** `create`: fail rather than overwrite an existing file (Save as). */
  saveProject: (id: string, project: Project, create = false) =>
    fetch(`/api/projects/${id}${create ? '?create=1' : ''}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    }).then((r) => json<{ ok: true }>(r)),
  loadLibrary: () => fetch('/api/screenshot-apps').then((r) => json<ScreenshotLibrary>(r)),
  /** `images`: new screenshots by style, as data URLs. */
  saveScreenshotApp: (def: ScreenshotAppDef, images: Record<string, string>) =>
    fetch(`/api/screenshot-apps/${def.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ def, images }),
    }).then((r) => json<ScreenshotAppDef>(r)),
  listWallpapers: () => fetch('/api/wallpapers').then((r) => json<string[]>(r)),
  startExport: (req: ExportRequest) =>
    fetch('/api/render', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    }).then((r) => json<{ jobId: string }>(r)),
  /** Streams export progress over Server-Sent Events. Returns an unsubscribe. */
  watchExport: (jobId: string, onEvent: (e: ExportEvent) => void) => {
    const es = new EventSource(`/api/render/${jobId}/events`);
    es.onmessage = (m) => {
      const e = JSON.parse(m.data) as ExportEvent;
      onEvent(e);
      if (e.type === 'done' || e.type === 'error') es.close();
    };
    es.onerror = () => {
      es.close();
    };
    return () => es.close();
  },
  aiStatus: () => fetch('/api/ai/settings').then((r) => json<AiStatus>(r)),
  /** `apiKey: ''` removes the saved key. The key goes to the local server only. */
  updateAi: (patch: { backend?: AiBackend; apiKey?: string }) =>
    fetch('/api/ai/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }).then((r) => json<AiStatus>(r)),
  generate: (prompt: string, project: Project | null) =>
    fetch('/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, project }),
    }).then((r) => json<GenerateResult>(r)),
  reveal: (path: string) =>
    fetch('/api/reveal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path }),
    }).then((r) => json<{ ok: boolean; path: string }>(r)),
};
