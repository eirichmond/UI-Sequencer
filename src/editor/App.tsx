import React, { useEffect, useMemo, useState } from 'react';
import { projectSchema, type Project } from '../schema/project';
import { api } from './api';
import { selectedSequenceIndex, useEditor } from './store';
import { Preview } from './Preview';
import { Panel, type Issues } from './Panel';
import { ExportDialog } from './ExportDialog';
import { HotspotEditor } from './hotspots/HotspotEditor';
import { TopBar } from './TopBar';
import { GenerateDialog } from './GenerateDialog';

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
  const { project, previewMode } = state;
  const [error, setError] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [runToken, setRunToken] = useState(0);

  useEffect(() => {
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

  return (
    <div className="flex h-full flex-col text-zinc-100">
      <TopBar
        valid={valid}
        onRun={() => setRunToken((t) => t + 1)}
        onExport={() => setExportOpen(true)}
        onGenerate={() => setGenerateOpen(true)}
        onError={setError}
      />
      {error ? <div className="bg-rose-950 px-4 py-2 text-sm text-rose-200">{error}</div> : null}
      <main className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1 bg-zinc-950">
          {previewProject ? (
            <Preview
              project={previewProject}
              mode={previewMode}
              sequenceIndex={selectedSequenceIndex({
                project: previewProject,
                selectedSequenceId: state.selectedSequenceId,
              })}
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
      {generateOpen ? <GenerateDialog onClose={() => setGenerateOpen(false)} /> : null}
      {exportOpen && project ? (
        <ExportDialog
          project={project}
          selectedSequenceId={state.selectedSequenceId}
          onClose={() => setExportOpen(false)}
        />
      ) : null}
    </div>
  );
};
