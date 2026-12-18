import React, { useRef, useState } from 'react';
import { PX_PER_STEP, scrubValue } from './scrub';

const inputCls =
  'w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm text-zinc-100 outline-none focus:border-sky-500';

export const FieldRow: React.FC<{ label: string; error?: string; children: React.ReactNode }> = ({ label, error, children }) => (
  <label className="block">
    <span className="mb-1 block text-xs text-zinc-400">{label}</span>
    {children}
    {error ? <span className="mt-1 block text-xs text-rose-400">{error}</span> : null}
  </label>
);

export const TextField: React.FC<{ label: string; value: string; onChange: (v: string) => void; error?: string }> = ({
  label,
  value,
  onChange,
  error,
}) => (
  <FieldRow label={label} error={error}>
    <input className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} />
  </FieldRow>
);

/**
 * Number input that keeps what you type while it's not a valid number, and
 * shows an inline error instead of pushing NaN into the project.
 *
 * Drag left or right on the number to scrub it (Shift for 10x). A click
 * without dragging puts the cursor in to type, and the arrows still step.
 */
export const NumberField: React.FC<{
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  error?: string;
}> = ({ label, value, onChange, step = 0.1, min, max, error }) => {
  const [text, setText] = useState(String(value));
  const [seen, setSeen] = useState(value);
  const [scrubbing, setScrubbing] = useState(false);
  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null);
  // Value changed from outside (undo, load): show it, unless it's what's typed.
  if (seen !== value) {
    setSeen(value);
    if (Number(text) !== value) setText(String(value));
  }
  const parsed = text.trim() === '' ? NaN : Number(text);
  const commit = (n: number) => {
    setText(String(n));
    onChange(n);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    // Already typing, or on the step arrows at the right: behave normally.
    const onArrows = e.clientX > el.getBoundingClientRect().right - 24;
    if (e.button !== 0 || document.activeElement === el || onArrows) return;
    e.preventDefault(); // don't focus yet: this may be a drag
    drag.current = { x: e.clientX, start: Number.isNaN(parsed) ? value : parsed, moved: false };
    el.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLInputElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < PX_PER_STEP) return;
    if (!d.moved) {
      d.moved = true;
      setScrubbing(true);
    }
    const n = scrubValue(d.start, dx, { step, fast: e.shiftKey, min, max });
    if (n !== parsed) commit(n);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLInputElement>) => {
    const d = drag.current;
    drag.current = null;
    setScrubbing(false);
    if (!d) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    // A plain click: start typing, with the number selected.
    if (!d.moved) {
      e.currentTarget.focus();
      e.currentTarget.select();
    }
  };

  return (
    <FieldRow label={label} error={Number.isNaN(parsed) ? 'Enter a number' : error}>
      <input
        className={`${inputCls} cursor-ew-resize focus:cursor-text ${scrubbing ? 'select-none border-sky-500' : ''}`}
        inputMode="decimal"
        type="number"
        step={step}
        min={min}
        max={max}
        value={text}
        title="Drag left or right to change (Shift for bigger steps), or click to type"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          drag.current = null;
          setScrubbing(false);
        }}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() !== '' && !Number.isNaN(n)) onChange(n);
        }}
      />
    </FieldRow>
  );
};

export const SelectField = <T extends string>({
  label,
  value,
  options,
  onChange,
  error,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; disabled?: boolean }[];
  onChange: (v: T) => void;
  error?: string;
}) => (
  <FieldRow label={label} error={error}>
    <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
    </select>
  </FieldRow>
);

export const CheckboxField: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void }> = ({
  label,
  checked,
  onChange,
}) => (
  <label className="flex items-center gap-2 text-sm text-zinc-300">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);

export const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="border-b border-zinc-800 px-4 py-4">
    <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">{title}</h2>
    <div className="space-y-3">{children}</div>
  </section>
);
