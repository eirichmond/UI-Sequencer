import React, { useMemo } from 'react';
import { z, type ZodType } from 'zod';
import { CheckboxField, FieldRow, NumberField, SelectField, TextField } from './fields';

/**
 * Builds form fields from a module's Zod schema (via JSON Schema), so a new
 * app or gesture gets its panel form without any editor code. Field labels
 * come from `.meta({ title })`; `.meta({ multiline: true })` gives a textarea.
 */
type JsonSchema = {
  type?: string | string[];
  title?: string;
  description?: string;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  multiline?: boolean;
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  anyOf?: JsonSchema[];
};

const labelOf = (key: string, s: JsonSchema) =>
  s.title ?? key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

const textareaCls =
  'w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm text-zinc-100 outline-none focus:border-sky-500';

const emptyFor = (s: JsonSchema): unknown => {
  if (s.enum) return s.enum[0];
  switch (s.type) {
    case 'string':
      return '';
    case 'number':
    case 'integer':
      return s.minimum ?? 0;
    case 'boolean':
      return false;
    case 'array':
      return [];
    case 'object':
      return Object.fromEntries(Object.entries(s.properties ?? {}).map(([k, v]) => [k, emptyFor(v)]));
    default:
      return null;
  }
};

const Field: React.FC<{
  name: string;
  schema: JsonSchema;
  value: unknown;
  path: string;
  errors: Record<string, string>;
  onChange: (v: unknown) => void;
}> = ({ name, schema, value, path, errors, onChange }) => {
  const label = labelOf(name, schema);
  const error = errors[path];
  const s = schema.anyOf?.find((x) => x.type !== 'null') ?? schema;

  if (s.enum) {
    return (
      <SelectField
        label={label}
        value={String(value ?? s.enum[0])}
        options={s.enum.map((v) => ({ value: v, label: v }))}
        onChange={onChange}
        error={error}
      />
    );
  }
  if (s.type === 'boolean') return <CheckboxField label={label} checked={Boolean(value)} onChange={onChange} />;
  if (s.type === 'number' || s.type === 'integer') {
    const range = s.minimum !== undefined && s.maximum !== undefined ? ` (${s.minimum} to ${s.maximum})` : '';
    return (
      <NumberField
        label={label + range}
        value={Number(value ?? 0)}
        step={s.maximum !== undefined && s.maximum <= 1 ? 0.05 : s.type === 'integer' ? 1 : 0.1}
        min={s.minimum}
        max={s.maximum}
        onChange={onChange}
        error={error}
      />
    );
  }
  if (s.type === 'string') {
    if (s.multiline) {
      return (
        <FieldRow label={label} error={error}>
          <textarea
            className={textareaCls}
            rows={4}
            value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value)}
          />
        </FieldRow>
      );
    }
    return <TextField label={label} value={String(value ?? '')} onChange={onChange} error={error} />;
  }
  if (s.type === 'array' && s.items) {
    const items = Array.isArray(value) ? value : [];
    const item = s.items;
    return (
      <FieldRow label={label} error={error}>
        <div className="space-y-2 rounded-md border border-zinc-800 p-2">
          {items.map((v, i) => (
            <div key={i} className="flex gap-2">
              <div className="min-w-0 flex-1 space-y-2">
                <Field
                  name={`${i + 1}`}
                  schema={{ ...item, title: item.type === 'object' ? `Item ${i + 1}` : `${i + 1}` }}
                  value={v}
                  path={`${path}.${i}`}
                  errors={errors}
                  onChange={(nv) => onChange(items.map((x, j) => (j === i ? nv : x)))}
                />
              </div>
              <button
                className="self-start rounded px-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                title="Remove"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                ×
              </button>
            </div>
          ))}
          <button className="text-xs text-sky-400 hover:underline" onClick={() => onChange([...items, emptyFor(item)])}>
            + Add
          </button>
        </div>
      </FieldRow>
    );
  }
  if (s.type === 'object' && s.properties) {
    const obj = (value ?? {}) as Record<string, unknown>;
    return (
      <div className="space-y-2">
        {s.title ? <div className="text-xs text-zinc-500">{s.title}</div> : null}
        {Object.entries(s.properties).map(([k, sub]) => (
          <Field
            key={k}
            name={k}
            schema={sub}
            value={obj[k]}
            path={path ? `${path}.${k}` : k}
            errors={errors}
            onChange={(nv) => onChange({ ...obj, [k]: nv })}
          />
        ))}
      </div>
    );
  }
  return <p className="text-xs text-zinc-500">{label}: not editable in the panel yet</p>;
};

export const AutoForm: React.FC<{
  schema: ZodType;
  value: Record<string, unknown>;
  onChange: (v: Record<string, unknown>) => void;
}> = ({ schema, value, onChange }) => {
  const json = useMemo(() => z.toJSONSchema(schema, { unrepresentable: 'any' }) as JsonSchema, [schema]);
  const errors = useMemo(() => {
    const r = schema.safeParse(value);
    const out: Record<string, string> = {};
    if (!r.success) for (const i of r.error.issues) out[i.path.join('.')] ??= i.message;
    return out;
  }, [schema, value]);
  return (
    <Field
      name=""
      schema={{ ...json, title: undefined }}
      value={value}
      path=""
      errors={errors}
      onChange={(v) => onChange(v as Record<string, unknown>)}
    />
  );
};
