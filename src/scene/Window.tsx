import React from 'react';
import { WINDOW_RADIUS, WINDOW_TITLE_BAR } from './ui';
import { UI_FONT_STACK } from './fonts';

export type Rect = { x: number; y: number; w: number; h: number };

const Light: React.FC<{ colour: string }> = ({ colour }) => (
  <div style={{ width: 16, height: 16, borderRadius: 8, background: colour, boxShadow: 'inset 0 0 0 0.5px rgba(0,0,0,0.2)' }} />
);

/** A macOS-style window: traffic lights, title, soft shadow. Content is the app. */
export const Window: React.FC<{
  rect: Rect;
  title: string;
  dark?: boolean;
  /** No title bar: for screenshots that already include the app's own chrome. */
  frameless?: boolean;
  children?: React.ReactNode;
}> = ({ rect, title, dark = false, frameless = false, children }) => (
  <div
    style={{
      position: 'absolute',
      left: rect.x,
      top: rect.y,
      width: rect.w,
      height: rect.h,
      borderRadius: WINDOW_RADIUS,
      overflow: 'hidden',
      background: dark ? '#1e1f24' : '#ffffff',
      boxShadow: '0 30px 80px rgba(0,0,0,0.35), 0 8px 24px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.12)',
      fontFamily: UI_FONT_STACK,
      display: 'flex',
      flexDirection: 'column',
    }}
  >
    {frameless ? null : <div
      style={{
        height: WINDOW_TITLE_BAR,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        position: 'relative',
        background: dark ? '#2a2b31' : '#f3f3f5',
        borderBottom: dark ? '1px solid #111' : '1px solid #e2e2e6',
      }}
    >
      <div style={{ display: 'flex', gap: 9, paddingLeft: 20 }}>
        <Light colour="#ff5f57" />
        <Light colour="#febc2e" />
        <Light colour="#28c840" />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          textAlign: 'center',
          fontSize: 17,
          fontWeight: 600,
          color: dark ? '#d4d4d8' : '#3f3f46',
          pointerEvents: 'none',
        }}
      >
        {title}
      </div>
    </div>}
    <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>{children}</div>
  </div>
);
