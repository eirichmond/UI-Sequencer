import React, { useState } from 'react';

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

/** Number input that keeps what you type while it's not a valid number, and
 *  shows an inline error instead of pushing NaN into the project. */
export const NumberField: React.FC<{
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  error?: string;
}> = ({ label, value, onChange, step = 0.1, error }) => {
  const [text, setText] = useState(String(value));
  const [seen, setSeen] = useState(value);
  // Value changed from outside (undo, load): show it, unless it's what's typed.
  if (seen !== value) {
    setSeen(value);
    if (Number(text) !== value) setText(String(value));
  }
  const parsed = text.trim() === '' ? NaN : Number(text);
  return (
    <FieldRow label={label} error={Number.isNaN(parsed) ? 'Enter a number' : error}>
      <input
        className={inputCls}
        inputMode="decimal"
        type="number"
        step={step}
        value={text}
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
