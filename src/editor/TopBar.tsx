import React, { useEffect, useRef, useState } from 'react';
import { slugify } from '../lib/export';
import { appChoices, resolveApp } from '../registry/apps';
import { api } from './api';
import { blankProject } from './sequences';
import { newId, useEditor } from './store';

const btn = 'rounded-md border border-zinc-700 px-3 py-1 hover:bg-zinc-800 disabled:opacity-40';
const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform);
const mod = isMac ? '⌘' : 'Ctrl+';

/** Something waiting for "discard unsaved changes?" */
type Pending = { label: string; run: () => void };

/**
 * Project name, Undo/Redo, New, Load, Save, Save as, Run and Export.
 * Keyboard: ⌘Z undo, ⇧⌘Z (or Ctrl+Y) redo, ⌘S save.
 */
export const TopBar: React.FC<{
  valid: boolean;
  onRun: () => void;
  onExport: () => void;
  onGenerate: () => void;
  onError: (message: string) => void;
}> = ({ valid, onRun, onExport, onGenerate, onError }) => {
  const { project, fileId, dirty, past, future, undo, redo, setProject, markSaved, library } = useEditor();
  const [files, setFiles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveAs, setSaveAs] = useState<{ name: string; error: string } | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const saveAsInput = useRef<HTMLInputElement>(null);

  const refreshFiles = () =>
    api
      .listProjects()
      .then(setFiles)
      .catch(() => undefined);
  useEffect(() => {
    refreshFiles();
  }, []);

  /** Runs `fn` now, or after the user agrees to lose unsaved changes. */
  const guard = (label: string, fn: () => void) => (dirty ? setPending({ label, run: fn }) : fn());

  const load = (id: string) =>
    guard(`open ${id}`, async () => {
      try {
        setProject(id, await api.loadProject(id));
        onError('');
      } catch (e) {
        onError(e instanceof Error ? e.message : String(e));
      }
    });

  const create = () =>
    guard('start a new project', async () => {
      const first = appChoices(library)[0];
      const mode = first.modes[0];
      const style = resolveApp(first.id, mode, library[first.id])?.styles[0]?.id ?? 'light';
      const wallpapers = await api.listWallpapers().catch(() => [] as string[]);
      setProject(
        '',
        blankProject({ id: first.id, mode, style }, wallpapers[0] ?? 'wallpapers/default-gradient.jpg', newId('seq')),
      );
      onError('');
    });

  const write = async (id: string, create: boolean) => {
    const current = useEditor.getState().project;
    if (!current) return false;
    setSaving(true);
    try {
      await api.saveProject(id, { ...current, id }, create);
      markSaved(id);
      onError('');
      refreshFiles();
      return true;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (create) setSaveAs((s) => (s ? { ...s, error: message } : s));
      else onError(message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const openSaveAs = () => {
    setSaveAs({ name: slugify(project?.name ?? 'untitled'), error: '' });
    setTimeout(() => saveAsInput.current?.select(), 0);
  };

  const save = () => (fileId ? write(fileId, false) : openSaveAs());

  const confirmSaveAs = async () => {
    if (!saveAs) return;
    const id = slugify(saveAs.name);
    if (!id || (id === 'untitled' && !saveAs.name.trim())) return setSaveAs({ ...saveAs, error: 'Give it a name' });
    if (await write(id, true)) setSaveAs(null);
  };

  // Shortcuts. Undo/redo are the project's, even inside a text field: the
  // fields are controlled, so the browser's own undo there can't work anyway.
  const keys = useRef({ undo, redo, save, valid });
  useEffect(() => {
    keys.current = { undo, redo, save, valid };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === 'z') {
        e.preventDefault();
        if (e.shiftKey) keys.current.redo();
        else keys.current.undo();
      } else if (k === 'y' && !isMac) {
        e.preventDefault();
        keys.current.redo();
      } else if (k === 's') {
        e.preventDefault();
        if (keys.current.valid) keys.current.save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  return (
    <>
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-4 text-sm">
        <span className="font-semibold">{project?.name ?? 'UI Sequence Builder'}</span>
        <span className="text-xs text-zinc-500">
          {fileId ? `projects/${fileId}.json` : 'not saved yet'}
          {dirty ? ' · unsaved' : ''}
        </span>
        <div className="flex items-center gap-1">
          <button className={btn} onClick={undo} disabled={past.length === 0} title={`Undo (${mod}Z)`}>
            ↶
          </button>
          <button
            className={btn}
            onClick={redo}
            disabled={future.length === 0}
            title={`Redo (${isMac ? '⇧⌘Z' : 'Ctrl+Y'})`}
          >
            ↷
          </button>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button className={btn} onClick={create} title="New project">
            New
          </button>
          <select
            className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1"
            value={fileId}
            onChange={(e) => e.target.value && load(e.target.value)}
            title="Load project"
          >
            {fileId ? null : <option value="">Load…</option>}
            {files.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <button className={btn} onClick={save} disabled={!valid || saving} title={`Save (${mod}S)`}>
            Save
          </button>
          <button className={btn} onClick={openSaveAs} disabled={!valid || saving}>
            Save as…
          </button>
          <button className={btn} onClick={onGenerate} disabled={!project} title="Describe a clip and let Claude write it">
            Generate…
          </button>
          <button className={btn} onClick={onRun} title="Restart the preview from the first frame and play">
            Run
          </button>
          <button
            className="rounded-md bg-sky-600 px-3 py-1 font-medium text-white disabled:opacity-50"
            onClick={onExport}
            disabled={!valid}
          >
            Export
          </button>
        </div>
      </header>
      {saveAs ? (
        <form
          className="flex items-center gap-2 border-b border-zinc-800 bg-zinc-900 px-4 py-2 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            confirmSaveAs();
          }}
        >
          <span className="text-zinc-400">Save as projects/</span>
          <input
            ref={saveAsInput}
            className="w-64 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1"
            value={saveAs.name}
            onChange={(e) => setSaveAs({ name: e.target.value, error: '' })}
            onKeyDown={(e) => e.key === 'Escape' && setSaveAs(null)}
          />
          <span className="text-zinc-400">.json</span>
          {saveAs.name && slugify(saveAs.name) !== saveAs.name ? (
            <span className="text-xs text-zinc-500">saves as {slugify(saveAs.name)}</span>
          ) : null}
          <button type="submit" className="rounded-md bg-sky-600 px-3 py-1 text-white" disabled={saving}>
            Save
          </button>
          <button type="button" className={btn} onClick={() => setSaveAs(null)}>
            Cancel
          </button>
          {saveAs.error ? <span className="text-xs text-rose-400">{saveAs.error}</span> : null}
        </form>
      ) : null}
      {pending ? (
        <div className="flex items-center gap-2 border-b border-amber-800/60 bg-amber-950/60 px-4 py-2 text-sm text-amber-100">
          <span>You have unsaved changes. Discard them and {pending.label}?</span>
          <button
            className="rounded-md bg-amber-600 px-3 py-1 text-white"
            onClick={() => {
              pending.run();
              setPending(null);
            }}
          >
            Discard
          </button>
          <button className={btn} onClick={() => setPending(null)}>
            Cancel
          </button>
        </div>
      ) : null}
    </>
  );
};
