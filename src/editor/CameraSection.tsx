import React, { useState } from 'react';
import { DEFAULT_CAMERA_MOVES, type CameraMove } from '../schema/project';
import { CheckboxField, NumberField, SelectField } from './fields';

const easingOptions = [
  { value: 'ease-in-out', label: 'Ease in and out' },
  { value: 'ease-out', label: 'Ease out' },
  { value: 'spring', label: 'Spring' },
] as const;
const timingOptions = [
  { value: 'start', label: 'At the start of the action' },
  { value: 'spread', label: 'Across the whole action' },
  { value: 'end', label: 'At the end of the action' },
] as const;

/** Collapsible Camera settings for one action (hold / zoom to / follow / reset). */
export const CameraSection: React.FC<{ move: CameraMove | undefined; onChange: (m: CameraMove) => void }> = ({
  move,
  onChange,
}) => {
  const m = move ?? DEFAULT_CAMERA_MOVES.hold;
  const [open, setOpen] = useState(m.mode !== 'hold');
  const set = (patch: Partial<CameraMove>) => onChange({ ...m, ...patch } as CameraMove);

  return (
    <div className="rounded-md border border-zinc-800">
      <button className="flex w-full items-center justify-between px-2 py-1.5 text-left text-xs" onClick={() => setOpen(!open)}>
        <span className="font-semibold uppercase tracking-wide text-zinc-500">Camera</span>
        <span className="text-zinc-400">
          {m.mode === 'hold' ? 'Hold' : m.mode === 'zoom-to' ? `Zoom to ${m.zoomPercent}%` : m.mode === 'follow' ? `Follow ${m.follow}` : 'Reset'}{' '}
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open ? (
        <div className="space-y-3 border-t border-zinc-800 p-2">
          <SelectField
            label="Move"
            value={m.mode}
            options={[
              { value: 'hold', label: 'Hold (stay as you are)' },
              { value: 'zoom-to', label: 'Zoom to' },
              { value: 'follow', label: 'Follow' },
              { value: 'reset', label: 'Reset to full desktop' },
            ]}
            onChange={(mode) => onChange(DEFAULT_CAMERA_MOVES[mode])}
          />
          {m.mode === 'zoom-to' ? (
            <>
              <NumberField
                label="Zoom % (100 to 400)"
                value={m.zoomPercent}
                step={10}
                min={100}
                max={400}
                onChange={(zoomPercent) => set({ zoomPercent })}
                error={m.zoomPercent < 100 || m.zoomPercent > 400 ? 'Zoom must be 100 to 400%' : undefined}
              />
              <SelectField
                label="Frame"
                value={m.anchor}
                options={[
                  { value: 'target', label: "The action's target" },
                  { value: 'cursor', label: 'Where the cursor ends up' },
                  { value: 'point', label: 'A point' },
                ]}
                onChange={(anchor) => set({ anchor, point: anchor === 'point' ? (m.point ?? { x: 960, y: 540 }) : m.point })}
              />
              {m.anchor === 'point' ? (
                <div className="grid grid-cols-2 gap-2">
                  <NumberField label="X" step={10} value={m.point?.x ?? 960} onChange={(x) => set({ point: { x, y: m.point?.y ?? 540 } })} />
                  <NumberField label="Y" step={10} value={m.point?.y ?? 540} onChange={(y) => set({ point: { x: m.point?.x ?? 960, y } })} />
                </div>
              ) : null}
              <SelectField
                label="Place it"
                value={m.align}
                options={[
                  { value: 'centre', label: 'Centred' },
                  { value: 'top', label: 'Top on the upper third' },
                  { value: 'left', label: 'Left edge' },
                  { value: 'top-left', label: 'Top-left' },
                ]}
                onChange={(align) => set({ align })}
              />
              <NumberField label="Padding (px)" step={5} min={0} value={m.paddingPx} onChange={(paddingPx) => set({ paddingPx })} />
              <SelectField label="Easing" value={m.easing} options={[...easingOptions]} onChange={(easing) => set({ easing })} />
              <SelectField label="Timing" value={m.timing} options={[...timingOptions]} onChange={(timing) => set({ timing })} />
            </>
          ) : null}
          {m.mode === 'follow' ? (
            <>
              <SelectField
                label="Follow"
                value={m.follow}
                options={[
                  { value: 'caret', label: 'The text caret' },
                  { value: 'cursor', label: 'The mouse cursor' },
                ]}
                onChange={(follow) => set({ follow })}
              />
              <CheckboxField
                label="Change zoom while following"
                checked={m.zoomPercent !== undefined}
                onChange={(on) => set({ zoomPercent: on ? 200 : undefined })}
              />
              {m.zoomPercent !== undefined ? (
                <NumberField label="Zoom % (100 to 400)" step={10} min={100} max={400} value={m.zoomPercent} onChange={(zoomPercent) => set({ zoomPercent })} />
              ) : null}
              <NumberField
                label="Dead zone (share of the frame it can move in, 0 to 1)"
                step={0.05}
                min={0}
                max={1}
                value={m.deadZone}
                onChange={(deadZone) => set({ deadZone })}
              />
              <NumberField
                label="Smoothing (0 locked on, 1 lazy)"
                step={0.05}
                min={0}
                max={1}
                value={m.smoothing}
                onChange={(smoothing) => set({ smoothing })}
              />
              <CheckboxField label="Look ahead in the typing direction" checked={m.lookAhead} onChange={(lookAhead) => set({ lookAhead })} />
            </>
          ) : null}
          {m.mode === 'reset' ? (
            <>
              <SelectField label="Easing" value={m.easing} options={[...easingOptions]} onChange={(easing) => set({ easing })} />
              <SelectField label="Timing" value={m.timing} options={[...timingOptions]} onChange={(timing) => set({ timing })} />
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
