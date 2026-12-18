import React, { useState } from 'react';
import type { Project } from '../schema/project';
import { sequenceFrames } from '../lib/timing';
import { appChoices, resolveApp } from '../registry/apps';
import { newId, useEditor } from './store';
import { blankSequence } from './sequences';
import { useReorder } from './useReorder';

const btn = 'rounded px-1.5 py-0.5 text-xs text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 disabled:opacity-30';

/** Numbered list of sequences (the export order): select, reorder, duplicate, delete, add. */
export const SequenceList: React.FC<{ project: Project }> = ({ project }) => {
  const { selectedSequenceId, selectSequence, addSequence, duplicateSequence, removeSequence, moveSequence, library } =
    useEditor();
  const [confirming, setConfirming] = useState<string | null>(null);
  const n = project.sequences.length;
  const reorder = useReorder(moveSequence);

  const add = () => {
    // A new sequence uses the same app as the selected one, as it's usually a continuation.
    const sel = project.sequences.find((s) => s.id === selectedSequenceId);
    const first = appChoices(library)[0];
    const appId = sel?.appId ?? first.id;
    const mode = sel?.renderMode ?? first.modes[0];
    const style = sel?.appStyle ?? resolveApp(appId, mode, library[appId])?.styles[0]?.id ?? 'light';
    addSequence(blankSequence(project, { id: appId, mode, style }, newId('seq')));
  };

  return (
    <div className="space-y-1">
      <ul className="space-y-1">
        {project.sequences.map((s, i) => {
          const selected = s.id === selectedSequenceId;
          const secs = sequenceFrames(s, project.fps).total / project.fps;
          return (
            <li
              key={s.id}
              {...reorder.item(s.id, i)}
              className={`group flex items-center gap-1 rounded-md pl-1 pr-1 ${selected ? 'bg-sky-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'} ${reorder.lineClass(i, s.id)}`}
            >
              <span
                {...reorder.grip(s.id)}
                className={`${reorder.grip(s.id).className} ${selected ? 'text-sky-200' : ''}`}
              >
                ⋮⋮
              </span>
              <button
                className="min-w-0 flex-1 truncate py-1.5 pr-2 text-left text-sm"
                onClick={() => selectSequence(s.id)}
              >
                <span className="opacity-60">{String(i + 1).padStart(2, '0')}</span> {s.name}
                <span className="ml-1.5 text-xs opacity-50">{secs.toFixed(1)}s</span>
              </button>
              {confirming === s.id ? (
                <>
                  <span className="text-xs">Delete?</span>
                  <button
                    className={`${btn} text-rose-300`}
                    onClick={() => {
                      removeSequence(s.id);
                      setConfirming(null);
                    }}
                  >
                    Yes
                  </button>
                  <button className={btn} onClick={() => setConfirming(null)}>
                    No
                  </button>
                </>
              ) : (
                <div className={`items-center gap-1 ${selected ? 'flex' : 'hidden group-hover:flex'}`}>
                  <button className={btn} title="Move up" disabled={i === 0} onClick={() => moveSequence(s.id, i - 1)}>
                    ↑
                  </button>
                  <button
                    className={btn}
                    title="Move down"
                    disabled={i === n - 1}
                    onClick={() => moveSequence(s.id, i + 1)}
                  >
                    ↓
                  </button>
                  <button className={btn} title="Duplicate" onClick={() => duplicateSequence(s.id)}>
                    ⧉
                  </button>
                  <button className={btn} title="Delete" disabled={n === 1} onClick={() => setConfirming(s.id)}>
                    ×
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <button
        className="w-full rounded-md border border-dashed border-zinc-700 px-2 py-1.5 text-left text-sm text-zinc-300 hover:bg-zinc-800"
        onClick={add}
      >
        + Add sequence
      </button>
      <p className="text-xs text-zinc-500">
        Drag ⋮⋮ to reorder. The numbers are the export order: 01-name.mp4, 02-name.mp4…
      </p>
    </div>
  );
};
