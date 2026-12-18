import React, { useEffect, useMemo, useState } from 'react';
import { projectSchema, type Project } from '../schema/project';
import { api } from './api';
import { selectedSequenceIndex, useEditor } from './store';
import { Preview } from './Preview';
import { Panel, type Issues } from './Panel';
import { ExportDialog } from './ExportDialog';
import { HotspotEditor } from './hotspots/HotspotEditor';

const issuesOf = (project: Project): { valid: boolean; issues: Issues } => {
  const r = projectSchema.safeParse(project);
  if (r.success) return { valid: true, issues: {} };
  const issues: Issues = {};
  for (const i of r.error.issues) {
    const key = i.path.join('.');
    issues[key] ??= i.message;
  }
  return { valid: false, issues };
};

export const App: React.FC = () => {
  const state = useEditor();
  const { project, fileId, dirty, previewMode } = state;
  const [error, setError] = useState('');
  const [files, setFiles] = useState<string[]>([]);
  const [exportOpen, setExportOpen] = useState(false);
  const [runToken, setRunToken] = useState(0);
  const [saving, setSaving] = useState(false);

  const load = async (id: string) => {
    try {
      const loaded = await api.loadProject(id);
      state.setProject(id, loaded);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  useEffect(() => {
    api.listProjects().then(setFiles).catch(() => undefined);
    api
      .loadLibrary()
      .then((lib) => useEditor.getState().setLibrary(lib))
      .catch(() => undefined);
    api
      .loadProject('demo')
      .then((p) => useEditor.getState().setProject('demo', p))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const { valid, issues } = useMemo(() => (project ? issuesOf(project) : { valid: false, issues: {} }), [project]);

  // The Player only ever sees a valid project: while a field is invalid it
  // keeps showing the last valid one, and the field shows its error inline.
  const previewProject = state.validProject;

  const save = async () => {
    if (!project) return;
    setSaving(true);
    try {
      await api.saveProject(fileId, project);
      state.markSaved();
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full flex-col text-zinc-100">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-4 text-sm">
        <span className="font-semibold">{project?.name ?? 'UI Sequence Builder'}</span>
        <span className="text-xs text-zinc-500">
          projects/{fileId}.json{dirty ? ' · unsaved' : ''}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <select
            className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1"
            value={fileId}
            onChange={(e) => load(e.target.value)}
            title="Load project"
          >
            {files.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <button
            className="rounded-md border border-zinc-700 px-3 py-1 hover:bg-zinc-800 disabled:opacity-50"
            onClick={save}
            disabled={!valid || saving}
          >
            Save
          </button>
          <button className="rounded-md border border-zinc-700 px-3 py-1 hover:bg-zinc-800" onClick={() => setRunToken((t) => t + 1)}>
            Run
          </button>
          <button
            className="rounded-md bg-sky-600 px-3 py-1 font-medium text-white disabled:opacity-50"
            onClick={() => setExportOpen(true)}
            disabled={!valid}
          >
            Export
          </button>
        </div>
      </header>
      {error ? <div className="bg-rose-950 px-4 py-2 text-sm text-rose-200">{error}</div> : null}
      <main className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 bg-zinc-950">
          {previewProject ? (
            <Preview
              project={previewProject}
              mode={previewMode}
              sequenceIndex={selectedSequenceIndex({ project: previewProject, selectedSequenceId: state.selectedSequenceId })}
              selectedActionId={state.selectedActionId}
              onModeChange={state.setPreviewMode}
              runToken={runToken}
            />
          ) : null}
        </div>
        <aside className="w-[380px] shrink-0 border-l border-zinc-800 bg-zinc-900/60">
          {project ? <Panel project={project} issues={issues} /> : null}
        </aside>
      </main>
      {state.hotspotEditor ? <HotspotEditor key={state.hotspotEditor.appId ?? 'new'} /> : null}
      {exportOpen && project ? (
        <ExportDialog project={project} selectedSequenceId={state.selectedSequenceId} onClose={() => setExportOpen(false)} />
      ) : null}
    </div>
  );
};
