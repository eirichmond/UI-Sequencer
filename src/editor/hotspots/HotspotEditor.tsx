import React, { useEffect, useMemo, useState } from 'react';
import { codedApp, resolveApp } from '../../registry/apps';
import { DEFAULT_TEXT_STYLE, type Hotspot } from '../../registry/apps/screenshot/schema';
import { screenshotLayout, visibleHeightOf } from '../../registry/apps/screenshot/layout';
import { maxCleanZoom } from '../../lib/resolution';
import { api } from '../api';
import { useEditor } from '../store';
import { CheckboxField, FieldRow, NumberField, Section, SelectField, TextField } from '../fields';
import { HotspotCanvas, type Tool } from './HotspotCanvas';
import { HotspotForm } from './HotspotForm';
import { freeName } from './geometry';
import { guessPixelRatio } from './png';
import { defFromDraft, draftFromDef, emptyDraft, readImageFile, slug, validateDraft, type Draft } from './draft';

const btn = 'rounded-md border border-zinc-700 px-3 py-1 text-sm hover:bg-zinc-800 disabled:opacity-40';
const pct = (z: number) => `${Math.round(z * 100)}%`;

const Drop: React.FC<{ label: string; onFile: (f: File) => void }> = ({ label, onFile }) => (
  <label
    className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-600 p-4 text-center text-sm text-zinc-400 hover:border-sky-500"
    onDragOver={(e) => e.preventDefault()}
    onDrop={(e) => {
      e.preventDefault();
      const f = e.dataTransfer.files[0];
      if (f) onFile(f);
    }}
  >
    {label}
    <input
      type="file"
      accept="image/png,image/jpeg,image/webp"
      className="hidden"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) onFile(f);
        e.target.value = '';
      }}
    />
  </label>
);

/**
 * Builds a Simple app from screenshots with no code: drop a screenshot per
 * style, draw hotspots, name them, pick their kind, style text inputs, save.
 */
export const HotspotEditor: React.FC = () => {
  const { hotspotEditor, library, closeHotspotEditor, setLibrary, project, selectedSequenceId, updateSequence } = useEditor();
  const editing = hotspotEditor?.appId ? library[hotspotEditor.appId] : undefined;
  const base = hotspotEditor?.baseId ? codedApp(hotspotEditor.baseId) : undefined;
  const [draft, setDraft] = useState<Draft>(() =>
    editing ? draftFromDef(editing) : base ? emptyDraft(base.id, base.label) : emptyDraft(),
  );
  const [activeStyle, setActiveStyle] = useState(draft.images[0]?.style ?? 'light');
  const [selected, setSelected] = useState<number | null>(null);
  const [tool, setTool] = useState<Tool>({ kind: 'select' });
  const [sampleText, setSampleText] = useState('Write a short intro for my next video');
  const [zoom, setZoom] = useState<'fit' | 'actual'>('fit');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [newStyle, setNewStyle] = useState('dark');

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setHotspot = (i: number, h: Hotspot) => setDraft((d) => ({ ...d, hotspots: d.hotspots.map((x, j) => (j === i ? h : x)) }));
  const image = draft.images.find((i) => i.style === activeStyle) ?? draft.images[0];
  const issues = useMemo(() => validateDraft(draft), [draft]);
  const idTaken = !editing && draft.id !== '' && !!library[draft.id];
  const sameAsCoded = codedApp(draft.id);
  const missingTargets = sameAsCoded
    ? sameAsCoded.targets.filter((t) => !draft.hotspots.some((h) => h.name === t.name && h.kind === t.kind))
    : [];

  const addImage = async (file: File, style: string) => {
    setError('');
    try {
      const img = await readImageFile(file);
      if (draft.images.length > 0 && !(draft.images.length === 1 && draft.images[0].style === style)) {
        if (img.w !== draft.width || img.h !== draft.height) {
          setError(`That screenshot is ${img.w}x${img.h}; this app's are ${draft.width}x${draft.height}. Every style needs the same size.`);
          return;
        }
      }
      const guess = guessPixelRatio(img.bytes, img.w);
      setDraft((d) => {
        const first = d.images.length === 0 || (d.images.length === 1 && d.images[0].style === style);
        const name = file.name.replace(/\.[a-z]+$/i, '').replace(/^Screenshot.*$/i, '');
        return {
          ...d,
          images: [...d.images.filter((i) => i.style !== style), { style, src: img.dataUrl, dataUrl: img.dataUrl }],
          ...(first
            ? {
                width: img.w,
                height: img.h,
                pixelRatio: guess.ratio,
                ratioNote:
                  guess.source === 'png-dpi'
                    ? `Detected ${guess.ratio}x from the screenshot's density.`
                    : `Guessed ${guess.ratio}x from the width. Check it.`,
                label: d.label || name || 'My app',
                id: d.id || slug(name || 'my-app'),
              }
            : {}),
        };
      });
      setActiveStyle(style);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const createHotspot = (rect: Hotspot['rect']) => {
    const taken = draft.hotspots.map((h) => h.name);
    // A short wide box is most likely a text field; anything else starts as a button.
    const kind: Hotspot['kind'] = rect.w > rect.h * 4 ? 'text-input' : 'button';
    const h: Hotspot =
      kind === 'text-input'
        ? {
            name: freeName('input', taken),
            kind,
            rect,
            textStyle: {
              ...DEFAULT_TEXT_STYLE,
              fontSizePx: Math.round(Math.min(rect.h * 0.45, 15 * draft.pixelRatio)),
              paddingPx: { top: Math.round(Math.max(0, rect.h - Math.min(rect.h * 0.45, 15 * draft.pixelRatio) * 1.4) / 2), left: 8 * draft.pixelRatio },
            },
          }
        : { name: freeName('button', taken), kind, rect, pressedStyle: 'darken', radiusPx: 0 };
    setDraft((d) => ({ ...d, hotspots: [...d.hotspots, h] }));
    setSelected(draft.hotspots.length);
  };

  const duplicate = (i: number) => {
    const h = draft.hotspots[i];
    const copy: Hotspot = {
      ...structuredClone(h),
      name: freeName(h.name.replace(/\d+$/, ''), draft.hotspots.map((x) => x.name)),
      rect: { ...h.rect, x: Math.min(draft.width - h.rect.w, h.rect.x + 20), y: Math.min(draft.height - h.rect.h, h.rect.y + 20) },
    };
    setDraft((d) => ({ ...d, hotspots: [...d.hotspots, copy] }));
    setSelected(draft.hotspots.length);
  };
  const remove = (i: number) => {
    setDraft((d) => ({ ...d, hotspots: d.hotspots.filter((_, j) => j !== i) }));
    setSelected(null);
  };

  // Keyboard: Delete removes, Cmd/Ctrl+D duplicates, arrows nudge, Escape cancels a pick.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setTool({ kind: 'select' });
      const t = e.target as HTMLElement;
      if (selected === null || t.closest('input, select, textarea')) return;
      const h = draft.hotspots[selected];
      if (!h) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        remove(selected);
      } else if (e.key === 'd' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        duplicate(selected);
      } else if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        setHotspot(selected, {
          ...h,
          rect: {
            ...h.rect,
            x: Math.max(0, Math.min(draft.width - h.rect.w, h.rect.x + dx)),
            y: Math.max(0, Math.min(draft.height - h.rect.h, h.rect.y + dy)),
          },
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const density = draft.width ? 1 / screenshotLayout(defFromDraft(draft)).scale : 0;
  const canScroll = draft.width > 0 && visibleHeightOf(defFromDraft(draft)) < draft.height;

  const save = async () => {
    if (issues.length || idTaken) return;
    setSaving(true);
    setError('');
    try {
      const images = Object.fromEntries(draft.images.filter((i) => i.dataUrl).map((i) => [i.style, i.dataUrl!]));
      const saved = await api.saveScreenshotApp(defFromDraft(draft), images);
      const lib = await api.loadLibrary();
      setLibrary(lib);
      // A new app goes straight into the selected sequence, in Simple mode.
      const seq = project?.sequences.find((s) => s.id === selectedSequenceId);
      if (seq && (!editing || seq.appId === saved.id)) {
        const mod = resolveApp(saved.id, 'simple', lib[saved.id]);
        const styles = mod?.styles.map((s) => s.id) ?? [];
        updateSequence(seq.id, {
          appId: saved.id,
          renderMode: 'simple',
          appStyle: styles.includes(seq.appStyle) ? seq.appStyle : (styles[0] ?? 'light'),
          ...(seq.appId === saved.id ? {} : { appProps: {} }),
        });
      }
      closeHotspotEditor();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-zinc-950 text-zinc-100">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-zinc-800 bg-zinc-900 px-4 text-sm">
        <span className="font-semibold">{editing ? `Edit hotspots: ${editing.label}` : 'New Simple app'}</span>
        <span className="text-xs text-zinc-500">
          {tool.kind === 'pick-colour'
            ? 'Click the screenshot to pick a colour (Esc to cancel)'
            : tool.kind === 'draw-placeholder'
              ? 'Drag over the placeholder text to cover (Esc to cancel)'
              : 'Drag on the screenshot to draw a hotspot. Drag to move, handles to resize, Delete to remove.'}
        </span>
        <div className="ml-auto flex items-center gap-2">
          {draft.images.length ? (
            <select className="rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1" value={zoom} onChange={(e) => setZoom(e.target.value as 'fit' | 'actual')}>
              <option value="fit">Fit</option>
              <option value="actual">Actual pixels</option>
            </select>
          ) : null}
          <button className={btn} onClick={closeHotspotEditor}>
            Cancel
          </button>
          <button
            className="rounded-md bg-sky-600 px-3 py-1 font-medium text-white disabled:opacity-40"
            disabled={issues.length > 0 || idTaken || saving}
            onClick={save}
          >
            {saving ? 'Saving…' : 'Save app'}
          </button>
        </div>
      </header>
      {error ? <div className="bg-rose-950 px-4 py-2 text-sm text-rose-200">{error}</div> : null}
      <main className="flex min-h-0 flex-1">
        <div className="min-w-0 flex-1">
          {image ? (
            <HotspotCanvas
              src={image.src}
              width={draft.width}
              height={draft.height}
              visibleHeight={visibleHeightOf(defFromDraft(draft))}
              hotspots={draft.hotspots}
              selected={selected}
              onSelect={setSelected}
              onCreate={createHotspot}
              onChangeRect={(i, rect) => setHotspot(i, { ...draft.hotspots[i], rect })}
              onPlaceholder={(rect, fill) => {
                if (selected === null) return;
                const h = draft.hotspots[selected];
                if (h.textStyle) setHotspot(selected, { ...h, textStyle: { ...h.textStyle, placeholderToHide: { ...rect, fill } } });
              }}
              tool={tool}
              onToolDone={() => setTool({ kind: 'select' })}
              sampleText={sampleText}
              zoom={zoom}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-10">
              <div className="w-[480px] space-y-3">
                <Drop label="Drop a screenshot here, or click to choose one (PNG, JPEG or WebP)" onFile={(f) => void addImage(f, 'light')} />
                <p className="text-xs text-zinc-500">
                  Tip: on a Mac, Cmd+Shift+4 then Space captures a window. Hold Option as you click to leave out the shadow.
                </p>
              </div>
            </div>
          )}
        </div>

        <aside className="w-[380px] shrink-0 overflow-y-auto border-l border-zinc-800 bg-zinc-900/60">
          <Section title="App">
            <TextField label="Name" value={draft.label} onChange={(label) => set({ label })} />
            <TextField
              label="Id (folder name)"
              value={draft.id}
              onChange={(id) => set({ id: slug(id) })}
            />
            {idTaken ? <p className="text-xs text-rose-400">There's already a Simple app called “{draft.id}”.</p> : null}
            {sameAsCoded ? (
              <p className="text-xs text-zinc-400">
                Same id as the coded app {sameAsCoded.label}, so a sequence can switch between Perfect and Simple and keep
                its actions.{' '}
                {missingTargets.length
                  ? `Name hotspots to match its targets: ${missingTargets.map((t) => `${t.name} (${t.kind})`).join(', ')}.`
                  : 'Every target has a matching hotspot.'}
              </p>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <SelectField
                label="Pixel ratio"
                value={String(draft.pixelRatio)}
                options={[
                  { value: '1', label: '1x' },
                  { value: '2', label: '2x (Retina)' },
                  { value: '3', label: '3x' },
                ]}
                onChange={(v) => set({ pixelRatio: Number(v) as 1 | 2 | 3, ratioNote: '' })}
              />
              <NumberField
                label="Visible height (px)"
                step={1}
                value={draft.visibleHeight ?? draft.height}
                onChange={(n) => set({ visibleHeight: n > 0 && n < draft.height ? Math.round(n) : undefined })}
              />
            </div>
            {draft.ratioNote ? <p className="text-xs text-zinc-500">{draft.ratioNote}</p> : null}
            <CheckboxField
              label="Draw a window frame around it (leave off if the screenshot has its own)"
              checked={draft.showWindowFrame}
              onChange={(showWindowFrame) => set({ showWindowFrame })}
            />
          </Section>

          <Section title="Screenshots">
            {draft.images.map((im) => (
              <div key={im.style} className="flex items-center gap-2 text-sm">
                <button
                  className={`rounded px-2 py-0.5 ${im.style === activeStyle ? 'bg-zinc-200 text-zinc-900' : 'hover:bg-zinc-800'}`}
                  onClick={() => setActiveStyle(im.style)}
                >
                  {im.style}
                </button>
                <span className="min-w-0 flex-1 truncate text-xs text-zinc-500">{im.dataUrl ? 'new' : im.file}</span>
                {draft.images.length > 1 ? (
                  <button
                    className="text-xs text-rose-300"
                    onClick={() => {
                      set({ images: draft.images.filter((x) => x.style !== im.style) });
                      setActiveStyle(draft.images.find((x) => x.style !== im.style)!.style);
                    }}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            ))}
            {draft.images.length ? (
              <>
                <p className="text-xs text-zinc-500">
                  {draft.width}x{draft.height}px. Each style (light, dark…) is its own screenshot of the same size; hotspots are shared.
                </p>
                <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                  <TextField label="Add a style" value={newStyle} onChange={(s) => setNewStyle(slug(s))} />
                  <span />
                </div>
                {newStyle ? <Drop label={`Drop the “${newStyle}” screenshot, or click`} onFile={(f) => void addImage(f, newStyle)} /> : null}
              </>
            ) : null}
          </Section>

          {draft.width ? (
            <Section title="Resolution check">
              <p className="text-sm text-zinc-300">
                Largest clean zoom: <strong>{pct(maxCleanZoom(density, 1))}</strong> at 1080p,{' '}
                <strong>{pct(maxCleanZoom(density, 2))}</strong> at 4K.
              </p>
              <p className="text-xs text-zinc-500">
                Beyond that the screenshot is upscaled and looks soft.
                {maxCleanZoom(density, 2) < 1 ? ' At 4K it is soft even at full view: a larger or Retina capture fixes that.' : ''}
              </p>
            </Section>
          ) : null}

          {draft.width ? (
            <Section title={`Hotspots (${draft.hotspots.length})`}>
              {draft.hotspots.length === 0 ? <p className="text-xs text-zinc-500">Drag on the screenshot to add one.</p> : null}
              <ul className="space-y-1">
                {draft.hotspots.map((h, i) => (
                  <li key={i}>
                    <button
                      className={`w-full rounded px-2 py-1 text-left text-sm ${i === selected ? 'bg-sky-600 text-white' : 'hover:bg-zinc-800'}`}
                      onClick={() => setSelected(i)}
                    >
                      {h.name} <span className="text-xs opacity-60">{h.kind}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {selected !== null && draft.hotspots[selected] ? (
                <FieldRow label="Selected hotspot">
                  <HotspotForm
                    hotspot={draft.hotspots[selected]}
                    onChange={(h) => setHotspot(selected, h)}
                    onDelete={() => remove(selected)}
                    onDuplicate={() => duplicate(selected)}
                    setTool={setTool}
                    sampleText={sampleText}
                    onSampleText={setSampleText}
                    canScroll={canScroll}
                  />
                </FieldRow>
              ) : null}
            </Section>
          ) : null}

          {issues.length && draft.images.length ? (
            <Section title="To fix before saving">
              <ul className="list-disc space-y-1 pl-4 text-xs text-rose-300">
                {issues.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </Section>
          ) : null}
        </aside>
      </main>
    </div>
  );
};
