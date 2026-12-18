import React from 'react';
import type { CaretState, CursorState, Effect } from '../registry/types';

/** Cursor height in desktop px. SVG so it stays sharp at any zoom. */
export const CURSOR_SIZE = 36;

// Generic cursor shapes drawn for this project. Hotspot is (0,0) of each.
const Arrow: React.FC = () => (
  <svg width={CURSOR_SIZE * 0.72} height={CURSOR_SIZE} viewBox="0 0 18 25" style={{ overflow: 'visible' }} aria-hidden>
    <path
      d="M1 1v19.5l4.6-4.4 3.1 7.2 3.3-1.4-3.1-7.1h6.4z"
      fill="#111"
      stroke="#fff"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

const Pointer: React.FC = () => (
  <svg
    width={CURSOR_SIZE * 0.84}
    height={CURSOR_SIZE}
    viewBox="0 0 21 25"
    style={{ overflow: 'visible', transform: 'translate(-7px, -1px)' }}
    aria-hidden
  >
    <path
      d="M7.2 1.2c-1.1 0-2 .9-2 2v10.3l-1.5-1.6c-.8-.8-2.1-.9-2.9-.1-.8.7-.8 1.9-.2 2.8l4.6 6.5c1.3 1.9 3.5 3 5.8 3h2.5c3.9 0 7-3.1 7-7v-5.6c0-1.1-.9-2-2-2-.4 0-.8.1-1.1.3-.2-.9-1-1.6-2-1.6-.5 0-1 .2-1.3.5-.3-.8-1.1-1.4-1.9-1.4-.4 0-.8.1-1.1.3V3.2c0-1.1-.9-2-2-2z"
      fill="#fff"
      stroke="#111"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

const IBeam: React.FC = () => (
  <svg
    width={CURSOR_SIZE * 0.4}
    height={CURSOR_SIZE * 0.85}
    viewBox="0 0 10 22"
    style={{ overflow: 'visible', transform: 'translate(-50%, -50%)' }}
    aria-hidden
  >
    <path d="M2 1.5h2l1 1 1-1h2M5 2.5v17M2 20.5h2l1-1 1 1h2" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M2 1.5h2l1 1 1-1h2M5 2.5v17M2 20.5h2l1-1 1 1h2" fill="none" stroke="#111" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const Cursor: React.FC<{ cursor: CursorState }> = ({ cursor }) => {
  if (!cursor.visible) return null;
  const scale = 1 - 0.12 * cursor.press;
  return (
    <div
      style={{
        position: 'absolute',
        left: cursor.x,
        top: cursor.y,
        width: 0,
        height: 0,
        transform: `scale(${scale})`,
        filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.35))',
        pointerEvents: 'none',
      }}
    >
      <div style={{ position: 'absolute', left: 0, top: 0 }}>
        {cursor.kind === 'pointer' ? <Pointer /> : cursor.kind === 'text' ? <IBeam /> : <Arrow />}
      </div>
    </div>
  );
};

export const Effects: React.FC<{ effects: Effect[] }> = ({ effects }) => (
  <>
    {effects.map((e, i) => {
      if (e.kind !== 'ripple') return null;
      const r = 8 + 26 * e.progress;
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: e.x - r,
            top: e.y - r,
            width: r * 2,
            height: r * 2,
            borderRadius: '50%',
            background: 'rgba(120, 130, 255, 0.18)',
            border: '2px solid rgba(120, 130, 255, 0.55)',
            opacity: 1 - e.progress,
          }}
        />
      );
    })}
  </>
);

/** Text caret blink: on for half a cycle, off for half. */
export const CARET_BLINK_SEC = 1.06;

/**
 * Whether the caret shows on this frame. Solid while typing (just after a
 * change), blinking otherwise. In handles it's solid and still unless the
 * project turns blinking on there.
 */
export const caretVisible = (opts: {
  frame: number;
  since: number;
  fps: number;
  inHandle: boolean;
  blinkInHandles: boolean;
}): boolean => {
  if (opts.inHandle && !opts.blinkInHandles) return true;
  const t = (opts.frame - opts.since) / opts.fps;
  return t < 0 || t % CARET_BLINK_SEC < CARET_BLINK_SEC / 2;
};

export const Caret: React.FC<{ caret: CaretState; colour: string; visible: boolean }> = ({ caret, colour, visible }) =>
  visible ? (
    <div
      style={{
        position: 'absolute',
        left: caret.x - 1,
        top: caret.y,
        width: 2,
        height: caret.height,
        borderRadius: 1,
        background: colour,
      }}
    />
  ) : null;
