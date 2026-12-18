import React, { useEffect, useRef, useState } from 'react';
import type { Hotspot, ShotRect } from '../../registry/apps/screenshot/schema';
import { chatView } from '../../registry/apps/screenshot/chat';
import { textAreaOf, textStyleFor } from '../../registry/apps/screenshot/layout';
import { layoutText, textCss } from '../../text/layout';
import { HANDLES, moveRect, rectFromPoints, resizeRect, toHex, type Handle } from './geometry';

/** What a click on the image does right now. */
export type Tool =
  | { kind: 'select' }
  | { kind: 'pick-colour'; apply: (hex: string) => void }
  | { kind: 'draw-placeholder' };

const KIND_COLOUR: Record<Hotspot['kind'], string> = {
  'text-input': '#38bdf8',
  button: '#f59e0b',
  region: '#a78bfa',
  scrollable: '#34d399',
};

const HANDLE_CURSOR: Record<Handle, string> = {
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  nw: 'nwse-resize',
  se: 'nwse-resize',
};

type Drag =
  | { kind: 'draw'; from: { x: number; y: number }; to: { x: number; y: number } }
  | { kind: 'move'; index: number; from: { x: number; y: number }; start: ShotRect }
  | { kind: 'resize'; index: number; handle: Handle; from: { x: number; y: number }; start: ShotRect }
  | { kind: 'placeholder'; from: { x: number; y: number }; to: { x: number; y: number } };

const SAMPLE_CHAT = [
  { id: 'u', role: 'user' as const, text: 'Can you summarise this?' },
  { id: 'a', role: 'assistant' as const, text: 'Sure. Here is a short summary of the main points.' },
];

/** Samples pixels from the screenshot for the eyedropper. */
const useSampler = (src: string) => {
  const ref = useRef<{ src: string; ctx: CanvasRenderingContext2D | null } | null>(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx?.drawImage(img, 0, 0);
      ref.current = { src, ctx };
    };
    img.src = src;
  }, [src]);
  return (x: number, y: number): string | null => {
    const s = ref.current;
    if (!s?.ctx || s.src !== src) return null;
    const d = s.ctx.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
    return toHex(d[0], d[1], d[2]);
  };
};

export const HotspotCanvas: React.FC<{
  src: string;
  width: number;
  height: number;
  visibleHeight: number;
  hotspots: Hotspot[];
  selected: number | null;
  onSelect: (i: number | null) => void;
  onCreate: (rect: ShotRect) => void;
  onChangeRect: (i: number, rect: ShotRect) => void;
  onPlaceholder: (rect: ShotRect, fill: string) => void;
  tool: Tool;
  onToolDone: () => void;
  sampleText: string;
  zoom: 'fit' | 'actual';
}> = (p) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [wrapW, setWrapW] = useState(1000);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWrapW(el.clientWidth - 48));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const v = p.zoom === 'actual' ? 1 : Math.min(1, wrapW / p.width);
  const sample = useSampler(p.src);
  const [drag, setDrag] = useState<Drag | null>(null);
  const bounds = { w: p.width, h: p.height };

  const toShot = (e: React.PointerEvent | PointerEvent, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return { x: (e.clientX - r.left) / v, y: (e.clientY - r.top) / v };
  };
  const surfaceRef = useRef<HTMLDivElement>(null);

  // Drags follow the pointer across the whole window.
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const el = surfaceRef.current;
      if (!el) return;
      const pt = toShot(e, el);
      if (drag.kind === 'draw' || drag.kind === 'placeholder') setDrag({ ...drag, to: pt });
      else if (drag.kind === 'move') p.onChangeRect(drag.index, moveRect(drag.start, pt.x - drag.from.x, pt.y - drag.from.y, bounds));
      else p.onChangeRect(drag.index, resizeRect(drag.start, drag.handle, pt.x - drag.from.x, pt.y - drag.from.y, bounds));
    };
    const up = (e: PointerEvent) => {
      // Use where the pointer was released, not the last move we rendered.
      const end = surfaceRef.current ? toShot(e, surfaceRef.current) : null;
      if (drag.kind === 'draw') {
        const r = rectFromPoints(drag.from, end ?? drag.to, bounds);
        if (r.w >= 4 && r.h >= 4) p.onCreate(r);
      } else if (drag.kind === 'placeholder') {
        const r = rectFromPoints(drag.from, end ?? drag.to, bounds);
        if (r.w >= 2 && r.h >= 2) p.onPlaceholder(r, sample(Math.max(0, r.x - 2), r.y + r.h / 2) ?? '#ffffff');
        p.onToolDone();
      }
      setDrag(null);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  });

  const onSurfaceDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const pt = toShot(e, e.currentTarget);
    if (p.tool.kind === 'pick-colour') {
      const hex = sample(pt.x, pt.y);
      if (hex) p.tool.apply(hex);
      p.onToolDone();
      return;
    }
    if (p.tool.kind === 'draw-placeholder') {
      setDrag({ kind: 'placeholder', from: pt, to: pt });
      return;
    }
    p.onSelect(null);
    setDrag({ kind: 'draw', from: pt, to: pt });
  };

  const box = (r: ShotRect): React.CSSProperties => ({
    position: 'absolute',
    left: r.x * v,
    top: r.y * v,
    width: r.w * v,
    height: r.h * v,
  });

  const live = drag && (drag.kind === 'draw' || drag.kind === 'placeholder') ? rectFromPoints(drag.from, drag.to, bounds) : null;
  const sel = p.selected !== null ? p.hotspots[p.selected] : undefined;
  const picking = p.tool.kind !== 'select';

  return (
    <div ref={wrapRef} className="h-full overflow-auto p-6">
      <div
        ref={surfaceRef}
        data-testid="hotspot-surface"
        className="relative select-none shadow-2xl"
        style={{ width: p.width * v, height: p.height * v, cursor: picking ? 'crosshair' : 'crosshair' }}
        onPointerDown={onSurfaceDown}
      >
        <img src={p.src} alt="" draggable={false} style={{ width: p.width * v, height: p.height * v, display: 'block' }} />
        {p.visibleHeight < p.height ? (
          <div
            className="pointer-events-none absolute left-0 right-0 border-t-2 border-dashed border-rose-400"
            style={{ top: p.visibleHeight * v }}
          >
            <span className="absolute right-1 top-1 rounded bg-rose-500 px-1 text-[10px] text-white">window bottom (scrolls below)</span>
          </div>
        ) : null}

        {/* Live preview of typed text / chat bubbles in the selected hotspot. */}
        {sel?.kind === 'text-input' && sel.textStyle
          ? (() => {
              const area = textAreaOf(sel);
              const ts = textStyleFor(sel.textStyle, v);
              const lines = layoutText(p.sampleText, ts, area.w * v);
              const ph = sel.textStyle.placeholderToHide;
              return (
                <>
                  {ph ? <div className="pointer-events-none" style={{ ...box(ph), background: ph.fill }} /> : null}
                  <div className="pointer-events-none overflow-hidden" style={box(area)}>
                    {lines.map((l, i) => (
                      <div key={i} style={{ ...textCss(ts), position: 'absolute', left: 0, top: i * ts.lineHeight, color: sel.textStyle!.color }}>
                        {l.text}
                      </div>
                    ))}
                  </div>
                </>
              );
            })()
          : null}
        {sel?.kind === 'region' && sel.chatStyle
          ? (() => {
              const c = sel.chatStyle;
              const r = { w: sel.rect.w * v, h: sel.rect.h * v };
              const cv = chatView(SAMPLE_CHAT, c, r, v);
              return (
                <div className="pointer-events-none overflow-hidden" style={{ ...box(sel.rect), background: c.background || undefined }}>
                  {cv.bubbles.map((b) => (
                    <div
                      key={b.id}
                      style={{
                        position: 'absolute',
                        left: b.x,
                        top: b.y,
                        width: b.w,
                        height: b.h,
                        borderRadius: cv.radius,
                        background: b.role === 'user' ? c.userBubble : c.assistantBubble,
                      }}
                    >
                      {b.lines.map((l, i) => (
                        <div
                          key={i}
                          style={{
                            ...textCss(cv.text),
                            position: 'absolute',
                            left: cv.pad,
                            top: cv.pad + i * cv.text.lineHeight,
                            color: b.role === 'user' ? c.userText : c.assistantText,
                          }}
                        >
                          {l.text}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              );
            })()
          : null}

        {p.hotspots.map((h, i) => {
          const selected = i === p.selected;
          const colour = KIND_COLOUR[h.kind];
          return (
            <div
              key={i}
              data-hotspot={h.name}
              style={{
                ...box(h.rect),
                border: `2px solid ${colour}`,
                background: selected ? `${colour}22` : `${colour}11`,
                cursor: picking ? 'crosshair' : 'move',
                borderRadius: h.kind === 'button' ? (h.radiusPx ?? 0) * v : 0,
              }}
              onPointerDown={(e) => {
                if (picking || e.button !== 0) return;
                e.stopPropagation();
                e.preventDefault();
                p.onSelect(i);
                setDrag({ kind: 'move', index: i, from: toShot(e, surfaceRef.current!), start: h.rect });
              }}
            >
              <span
                className="pointer-events-none absolute -top-5 left-0 whitespace-nowrap rounded px-1 text-[11px] font-medium text-zinc-950"
                style={{ background: colour }}
              >
                {h.name}
              </span>
              {selected && !picking
                ? HANDLES.map((hd) => (
                    <div
                      key={hd}
                      data-handle={hd}
                      onPointerDown={(e) => {
                        if (e.button !== 0) return;
                        e.stopPropagation();
                        e.preventDefault();
                        setDrag({ kind: 'resize', index: i, handle: hd, from: toShot(e, surfaceRef.current!), start: h.rect });
                      }}
                      style={{
                        position: 'absolute',
                        width: 10,
                        height: 10,
                        background: '#fff',
                        border: `2px solid ${colour}`,
                        borderRadius: 2,
                        cursor: HANDLE_CURSOR[hd],
                        left: hd.includes('w') ? -6 : hd.includes('e') ? 'calc(100% - 4px)' : 'calc(50% - 5px)',
                        top: hd.includes('n') ? -6 : hd.includes('s') ? 'calc(100% - 4px)' : 'calc(50% - 5px)',
                      }}
                    />
                  ))
                : null}
            </div>
          );
        })}
        {live ? (
          <div
            className="pointer-events-none border-2 border-dashed"
            style={{ ...box(live), borderColor: drag?.kind === 'placeholder' ? '#f43f5e' : '#e4e4e7' }}
          />
        ) : null}
      </div>
    </div>
  );
};
