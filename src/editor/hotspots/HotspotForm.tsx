import React from 'react';
import {
  DEFAULT_CHAT_STYLE,
  DEFAULT_TEXT_STYLE,
  type ChatStyle,
  type Hotspot,
  type HotspotTextStyle,
} from '../../registry/apps/screenshot/schema';
import { CheckboxField, FieldRow, NumberField, SelectField, TextField } from '../fields';
import type { Tool } from './HotspotCanvas';

const WEIGHTS = [400, 500, 600, 700] as const;
const weightOptions = WEIGHTS.map((w) => ({ value: String(w), label: { 400: 'Regular', 500: 'Medium', 600: 'Semibold', 700: 'Bold' }[w] }));

const small = 'rounded border border-zinc-700 px-2 py-1 text-xs hover:bg-zinc-800';

/** Hex colour with a swatch and an eyedropper that samples the screenshot. */
export const ColourField: React.FC<{
  label: string;
  value: string;
  onChange: (v: string) => void;
  setTool: (t: Tool) => void;
  optional?: boolean;
}> = ({ label, value, onChange, setTool, optional }) => (
  <FieldRow label={label}>
    <div className="flex items-center gap-2">
      <span className="h-6 w-6 shrink-0 rounded border border-zinc-600" style={{ background: value || 'transparent' }} />
      <input
        className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 font-mono text-sm"
        value={value}
        placeholder={optional ? 'none' : undefined}
        onChange={(e) => onChange(e.target.value.trim())}
      />
      <button
        type="button"
        className={small}
        title="Pick a colour from the screenshot"
        onClick={() => setTool({ kind: 'pick-colour', apply: onChange })}
      >
        Pick
      </button>
    </div>
  </FieldRow>
);

export const HotspotForm: React.FC<{
  hotspot: Hotspot;
  onChange: (h: Hotspot) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  setTool: (t: Tool) => void;
  sampleText: string;
  onSampleText: (s: string) => void;
  canScroll: boolean;
}> = ({ hotspot: h, onChange, onDelete, onDuplicate, setTool, sampleText, onSampleText, canScroll }) => {
  const ts = h.textStyle;
  const setText = (patch: Partial<HotspotTextStyle>) => onChange({ ...h, textStyle: { ...(ts ?? DEFAULT_TEXT_STYLE), ...patch } });
  const cs = h.chatStyle;
  const setChat = (patch: Partial<ChatStyle>) => onChange({ ...h, chatStyle: { ...(cs ?? DEFAULT_CHAT_STYLE), ...patch } });

  return (
    <div className="space-y-3">
      <TextField label="Name (used as the target name)" value={h.name} onChange={(name) => onChange({ ...h, name })} />
      <SelectField
        label="Kind"
        value={h.kind}
        options={[
          { value: 'text-input', label: 'Text input' },
          { value: 'button', label: 'Button' },
          { value: 'region', label: 'Region' },
          { value: 'scrollable', label: 'Scrollable' },
        ]}
        onChange={(kind) =>
          onChange({
            ...h,
            kind,
            textStyle: kind === 'text-input' ? (h.textStyle ?? DEFAULT_TEXT_STYLE) : undefined,
            pressedStyle: kind === 'button' ? (h.pressedStyle ?? 'darken') : undefined,
            radiusPx: kind === 'button' ? h.radiusPx : undefined,
            chatStyle: kind === 'region' ? h.chatStyle : undefined,
          })
        }
      />
      <div className="grid grid-cols-4 gap-2">
        {(['x', 'y', 'w', 'h'] as const).map((k) => (
          <NumberField key={k} label={k} step={1} value={h.rect[k]} onChange={(n) => onChange({ ...h, rect: { ...h.rect, [k]: Math.max(k === 'w' || k === 'h' ? 1 : 0, Math.round(n)) } })} />
        ))}
      </div>

      {h.kind === 'button' ? (
        <div className="grid grid-cols-2 gap-2">
          <SelectField
            label="When pressed"
            value={h.pressedStyle ?? 'darken'}
            options={[
              { value: 'darken', label: 'Darken' },
              { value: 'lighten', label: 'Lighten' },
              { value: 'none', label: 'No change' },
            ]}
            onChange={(pressedStyle) => onChange({ ...h, pressedStyle })}
          />
          <NumberField label="Corner radius (px)" step={1} value={h.radiusPx ?? 0} onChange={(radiusPx) => onChange({ ...h, radiusPx: Math.max(0, radiusPx) })} />
        </div>
      ) : null}

      {h.kind === 'text-input' && ts ? (
        <div className="space-y-3 rounded-md bg-zinc-950/60 p-2">
          <FieldRow label="Font">
            <select className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-sm" value="Inter" disabled>
              <option>Inter</option>
            </select>
          </FieldRow>
          <div className="grid grid-cols-3 gap-2">
            <NumberField label="Size (px)" step={1} value={ts.fontSizePx} onChange={(fontSizePx) => fontSizePx > 0 && setText({ fontSizePx })} />
            <SelectField label="Weight" value={String(ts.fontWeight)} options={weightOptions} onChange={(w) => setText({ fontWeight: Number(w) as HotspotTextStyle['fontWeight'] })} />
            <NumberField label="Line height" step={0.05} value={ts.lineHeight} onChange={(lineHeight) => lineHeight >= 0.8 && lineHeight <= 3 && setText({ lineHeight })} />
          </div>
          <ColourField label="Text colour" value={ts.color} onChange={(color) => setText({ color })} setTool={setTool} />
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="Padding top (px)" step={1} value={ts.paddingPx.top} onChange={(top) => setText({ paddingPx: { ...ts.paddingPx, top: Math.max(0, top) } })} />
            <NumberField label="Padding left/right (px)" step={1} value={ts.paddingPx.left} onChange={(left) => setText({ paddingPx: { ...ts.paddingPx, left: Math.max(0, left) } })} />
          </div>
          <FieldRow label="Placeholder to hide when typing starts">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={small} onClick={() => setTool({ kind: 'draw-placeholder' })}>
                {ts.placeholderToHide ? 'Redraw' : 'Draw'} placeholder area
              </button>
              {ts.placeholderToHide ? (
                <button type="button" className={small} onClick={() => setText({ placeholderToHide: undefined })}>
                  Remove
                </button>
              ) : null}
            </div>
          </FieldRow>
          {ts.placeholderToHide ? (
            <ColourField
              label="Placeholder cover colour"
              value={ts.placeholderToHide.fill}
              onChange={(fill) => setText({ placeholderToHide: { ...ts.placeholderToHide!, fill } })}
              setTool={setTool}
            />
          ) : null}
          <TextField label="Sample text (preview only)" value={sampleText} onChange={onSampleText} />
        </div>
      ) : null}

      {h.kind === 'region' ? (
        <div className="space-y-3 rounded-md bg-zinc-950/60 p-2">
          <CheckboxField
            label="Show chat messages here"
            checked={!!cs}
            onChange={(on) => onChange({ ...h, chatStyle: on ? DEFAULT_CHAT_STYLE : undefined })}
          />
          {cs ? (
            <>
              <ColourField label="Background (covers the region once a message appears)" value={cs.background ?? ''} optional onChange={(background) => setChat({ background: background || undefined })} setTool={setTool} />
              <div className="grid grid-cols-2 gap-2">
                <ColourField label="Your bubble" value={cs.userBubble} onChange={(userBubble) => setChat({ userBubble })} setTool={setTool} />
                <ColourField label="Your text" value={cs.userText} onChange={(userText) => setChat({ userText })} setTool={setTool} />
                <ColourField label="Reply bubble" value={cs.assistantBubble} onChange={(assistantBubble) => setChat({ assistantBubble })} setTool={setTool} />
                <ColourField label="Reply text" value={cs.assistantText} onChange={(assistantText) => setChat({ assistantText })} setTool={setTool} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <NumberField label="Font size (px)" step={1} value={cs.fontSizePx} onChange={(fontSizePx) => fontSizePx > 0 && setChat({ fontSizePx })} />
                <SelectField label="Weight" value={String(cs.fontWeight)} options={weightOptions} onChange={(w) => setChat({ fontWeight: Number(w) as ChatStyle['fontWeight'] })} />
                <NumberField label="Line height" step={0.05} value={cs.lineHeight} onChange={(lineHeight) => lineHeight >= 0.8 && lineHeight <= 3 && setChat({ lineHeight })} />
                <NumberField label="Radius (px)" step={1} value={cs.radiusPx} onChange={(radiusPx) => setChat({ radiusPx: Math.max(0, radiusPx) })} />
                <NumberField label="Padding (px)" step={1} value={cs.paddingPx} onChange={(paddingPx) => setChat({ paddingPx: Math.max(0, paddingPx) })} />
                <NumberField label="Gap (px)" step={1} value={cs.gapPx} onChange={(gapPx) => setChat({ gapPx: Math.max(0, gapPx) })} />
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      {h.kind === 'scrollable' && !canScroll ? (
        <p className="rounded-md border border-zinc-700 p-2 text-xs text-zinc-400">
          The screenshot isn't taller than the window, so the Scroll gesture will be greyed out for this hotspot. To scroll,
          use a tall (full-length) capture and set the window's visible height above.
        </p>
      ) : null}

      <div className="flex gap-2">
        <button type="button" className={small} onClick={onDuplicate}>
          Duplicate
        </button>
        <button type="button" className={`${small} text-rose-300`} onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
};
