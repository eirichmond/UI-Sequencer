import React, { useState } from 'react';
import { RESOLUTIONS, type Project } from '../schema/project';
import type { ExportEvent, ExportScope } from '../lib/export';
import { api } from './api';

type ClipStatus = { file: string; progress: number; done: boolean };

export const ExportDialog: React.FC<{ project: Project; selectedSequenceId: string | null; onClose: () => void }> = ({
  project,
  selectedSequenceId,
  onClose,
}) => {
  const [scope, setScope] = useState<ExportScope>('separate');
  const [res, setRes] = useState(`${project.width}x${project.height}`);
  const [fps, setFps] = useState<30 | 60>(project.fps);
  const [clips, setClips] = useState<Record<number, ClipStatus>>({});
  const [status, setStatus] = useState<'idle' | 'running' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [outDir, setOutDir] = useState('');

  const start = async () => {
    const [width, height] = res.split('x').map(Number);
    setStatus('running');
    setMessage('Starting…');
    setClips({});
    try {
      const { jobId } = await api.startExport({
        project: { ...project, width, height, fps },
        scope,
        sequenceId: selectedSequenceId ?? undefined,
      });
      api.watchExport(jobId, (e: ExportEvent) => {
        switch (e.type) {
          case 'queued':
            setClips(Object.fromEntries(e.clips.map((c) => [c.index, { file: c.file, progress: 0, done: false }])));
            setMessage('Queued');
            break;
          case 'bundling':
            setMessage('Bundling compositions…');
            break;
          case 'clip-start':
            setMessage(`Rendering ${e.file}`);
            break;
          case 'progress':
            setClips((c) => ({ ...c, [e.index]: { ...c[e.index], progress: e.progress } }));
            break;
          case 'clip-done':
            setClips((c) => ({ ...c, [e.index]: { ...c[e.index], progress: 1, done: true } }));
            break;
          case 'done':
            setStatus('done');
            setOutDir(e.outDir);
            setMessage('Export finished');
            break;
          case 'error':
            setStatus('error');
            setMessage(e.message);
            break;
        }
      });
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-[480px] rounded-xl border border-zinc-700 bg-zinc-900 p-5 text-sm text-zinc-200 shadow-2xl">
        <h2 className="mb-4 text-base font-semibold">Export</h2>
        <div className="space-y-3">
          <fieldset className="space-y-1">
            {(
              [
                ['separate', 'All sequences as separate clips'],
                ['selected', 'Selected sequence only'],
                ['combined', 'One combined file (hard cuts, for previewing)'],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2">
                <input type="radio" name="scope" checked={scope === value} onChange={() => setScope(value)} /> {label}
              </label>
            ))}
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <select
              className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1"
              value={res}
              onChange={(e) => setRes(e.target.value)}
            >
              {RESOLUTIONS.map((r) => (
                <option key={r.label} value={`${r.width}x${r.height}`}>
                  {r.label}
                </option>
              ))}
            </select>
            <select
              className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1"
              value={fps}
              onChange={(e) => setFps(Number(e.target.value) as 30 | 60)}
            >
              <option value={30}>30 fps</option>
              <option value={60}>60 fps</option>
            </select>
          </div>
          {Object.keys(clips).length > 0 ? (
            <ul className="space-y-2">
              {Object.entries(clips).map(([i, c]) => (
                <li key={i}>
                  <div className="flex justify-between text-xs text-zinc-400">
                    <span>{c.file}</span>
                    <span>{c.done ? 'Done' : `${Math.round(c.progress * 100)}%`}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded bg-zinc-800">
                    <div className="h-full bg-sky-500" style={{ width: `${c.progress * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          {message ? (
            <p className={`text-xs ${status === 'error' ? 'text-rose-400' : 'text-zinc-400'}`}>{message}</p>
          ) : null}
          {status === 'done' ? (
            <p className="text-xs text-zinc-400">
              Saved to <code className="text-zinc-200">{outDir}</code>{' '}
              <button className="text-sky-400 underline" onClick={() => api.reveal(outDir)}>
                Open folder
              </button>
            </p>
          ) : null}
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button className="rounded-md px-3 py-1.5 hover:bg-zinc-800" onClick={onClose}>
            Close
          </button>
          <button
            className="rounded-md bg-sky-600 px-3 py-1.5 font-medium text-white disabled:opacity-50"
            disabled={status === 'running'}
            onClick={start}
          >
            {status === 'running' ? 'Exporting…' : 'Export'}
          </button>
        </div>
      </div>
    </div>
  );
};
