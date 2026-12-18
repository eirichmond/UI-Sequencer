import React, { useMemo } from 'react';
import type { Project, Sequence } from '../schema/project';
import { resolveStarts } from '../lib/resolve';
import { NumberField, SelectField } from './fields';
import { useEditor } from './store';

/** Cursor start and camera start for a sequence, with where they resolve to. */
export const StartSettings: React.FC<{ project: Project; index: number }> = ({ project, index }) => {
  const { updateSequence, library } = useEditor();
  const seq = project.sequences[index];
  const start = useMemo(() => resolveStarts(project, library)[index], [project, library, index]);
  if (!seq || !start) return null;
  const set = (patch: Partial<Sequence>) => updateSequence(seq.id, patch);
  const cs = seq.cursorStart;
  const cam = seq.cameraStart;
  const r = (n: number) => Math.round(n);

  return (
    <div className="space-y-3">
      <SelectField
        label="Cursor start"
        value={cs.mode}
        options={[
          { value: 'match-previous', label: 'Match previous sequence' },
          { value: 'position', label: 'At a position' },
          { value: 'hidden', label: 'Hidden' },
        ]}
        onChange={(mode) =>
          set({
            cursorStart:
              mode === 'position' ? { mode, x: r(start.cursor.x), y: r(start.cursor.y) } : { mode },
          })
        }
      />
      {cs.mode === 'position' ? (
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="X (0 to 1920)" step={1} min={0} max={1920} value={cs.x} onChange={(x) => set({ cursorStart: { ...cs, x } })} />
          <NumberField label="Y (0 to 1080)" step={1} min={0} max={1080} value={cs.y} onChange={(y) => set({ cursorStart: { ...cs, y } })} />
        </div>
      ) : cs.mode === 'match-previous' ? (
        <p className="text-xs text-zinc-500">
          Starts at {start.cursor.visible ? `${r(start.cursor.x)}, ${r(start.cursor.y)}` : 'hidden'}.
        </p>
      ) : null}

      <SelectField
        label="Camera start"
        value={cam.mode}
        options={[
          { value: 'full', label: 'Full desktop' },
          { value: 'match-previous', label: 'Match previous sequence' },
          { value: 'custom', label: 'Custom zoom and centre' },
        ]}
        onChange={(mode) =>
          set({
            cameraStart:
              mode === 'custom'
                ? { mode, zoom: Number(start.camera.zoom.toFixed(2)), centreX: r(start.camera.centreX), centreY: r(start.camera.centreY) }
                : { mode },
          })
        }
      />
      {cam.mode === 'custom' ? (
        <div className="grid grid-cols-3 gap-2">
          <NumberField
            label="Zoom %"
            step={5}
            min={100}
            max={400}
            value={Math.round(cam.zoom * 100)}
            onChange={(z) => set({ cameraStart: { ...cam, zoom: Math.min(4, Math.max(1, z / 100)) } })}
          />
          <NumberField label="Centre X" step={1} min={0} max={1920} value={cam.centreX} onChange={(centreX) => set({ cameraStart: { ...cam, centreX } })} />
          <NumberField label="Centre Y" step={1} min={0} max={1080} value={cam.centreY} onChange={(centreY) => set({ cameraStart: { ...cam, centreY } })} />
        </div>
      ) : cam.mode === 'match-previous' ? (
        <p className="text-xs text-zinc-500">
          Starts at {Math.round(start.camera.zoom * 100)}% centred on {r(start.camera.centreX)}, {r(start.camera.centreY)}.
        </p>
      ) : null}

      {start.notices.map((n) => (
        <p key={n} className="rounded-md border border-amber-700/60 bg-amber-950/50 p-2 text-xs text-amber-200">
          {n}
        </p>
      ))}
    </div>
  );
};
