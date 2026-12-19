import React from 'react';
import type { AppLayout, AppState } from '../../types';
import { TypedText } from '../TypedText';
import {
  ADDRESS_H,
  ADDRESS_TEXT,
  CHROME_H,
  TAB_STRIP_H,
  TAB_W,
  TABS_X,
  TOOLBAR_H,
  addressPill,
  chromePalette,
  windowLocal,
  type BrowserChromeProps,
} from './chrome';

const Light: React.FC<{ colour: string }> = ({ colour }) => (
  <div style={{ width: 16, height: 16, borderRadius: 8, background: colour, boxShadow: 'inset 0 0 0 0.5px rgba(0,0,0,0.2)' }} />
);

const Icon: React.FC<{ d: string; colour: string; size?: number; pressed?: boolean }> = ({ d, colour, size = 22, pressed }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ opacity: pressed ? 0.5 : 1 }}>
    <path d={d} fill="none" stroke={colour} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ICONS = {
  back: 'M19 12H5 M11 6l-6 6 6 6',
  forward: 'M5 12h14 M13 6l6 6-6 6',
  reload: 'M20 12a8 8 0 1 1-2.3-5.6 M20 4v5h-5',
  shield: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z',
  star: 'M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  download: 'M12 4v11 M7 10l5 5 5-5 M5 20h14',
  plus: 'M12 5v14 M5 12h14',
  close: 'M7 7l10 10 M17 7L7 17',
};

/**
 * Browser chrome around a page. Draws from props and state only: the address
 * bar shows state.inputs.addressBar, so typing a new address (with "replace")
 * works like any other text input. The page content is the children.
 */
export const BrowserFrame: React.FC<{
  chrome: BrowserChromeProps;
  tabTitle: string;
  favicon?: React.ReactNode;
  pageBackground: string;
  style: string;
  state: AppState;
  layout: AppLayout;
  children?: React.ReactNode;
}> = ({ chrome, tabTitle, favicon, pageBackground, style, state, layout, children }) => {
  const p = chromePalette(style);
  const w = layout.window;
  const pill = addressPill(w);
  const address = state.inputs.addressBar ?? chrome.url;
  const focused = state.focused === 'addressBar';
  const tabs = [tabTitle, ...chrome.otherTabs];
  const tabText: React.CSSProperties = { fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 };
  const t = layout.targets;
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      {/* Tab strip with the traffic lights */}
      <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: TAB_STRIP_H, background: p.strip }}>
        <div style={{ position: 'absolute', left: 20, top: 15, display: 'flex', gap: 9 }}>
          <Light colour="#ff5f57" />
          <Light colour="#febc2e" />
          <Light colour="#28c840" />
        </div>
        {tabs.map((title, i) => {
          const active = i === 0;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: TABS_X + i * (TAB_W + 4),
                top: 8,
                width: TAB_W,
                height: TAB_STRIP_H - 8,
                borderRadius: '10px 10px 0 0',
                background: active ? p.tab : 'transparent',
                color: active ? p.text : p.muted,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '0 12px 0 14px',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ width: 16, height: 16, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {active && favicon ? favicon : <div style={{ width: 14, height: 14, borderRadius: 7, background: p.muted, opacity: 0.5 }} />}
              </div>
              <div style={tabText}>{title}</div>
              <Icon d={ICONS.close} colour={p.muted} size={14} />
            </div>
          );
        })}
        <div style={{ position: 'absolute', left: TABS_X + tabs.length * (TAB_W + 4) + 6, top: 14 }}>
          <Icon d={ICONS.plus} colour={p.muted} size={18} />
        </div>
      </div>

      {/* Toolbar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: TAB_STRIP_H,
          height: TOOLBAR_H,
          background: p.toolbar,
          borderBottom: `1px solid ${p.border}`,
          boxSizing: 'border-box',
        }}
      />
      <div style={{ ...windowLocal(t.backButton, w), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon d={ICONS.back} colour={p.text} pressed={state.pressed === 'backButton'} />
      </div>
      <div style={{ ...windowLocal({ ...t.backButton, x: t.backButton.x + 40 }, w), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon d={ICONS.forward} colour={p.muted} />
      </div>
      <div style={{ ...windowLocal(t.reloadButton, w), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon d={ICONS.reload} colour={p.text} pressed={state.pressed === 'reloadButton'} />
      </div>
      <div
        style={{
          ...windowLocal(pill, w),
          borderRadius: ADDRESS_H / 2,
          background: focused ? p.toolbar : p.pill,
          boxShadow: focused ? `0 0 0 2px ${p.caret}` : undefined,
        }}
      >
        <div style={{ position: 'absolute', left: 13, top: 7 }}>
          <Icon d={ICONS.shield} colour={p.muted} size={20} />
        </div>
        <div style={{ position: 'absolute', right: 13, top: 7 }}>
          <Icon d={ICONS.star} colour={p.muted} size={20} />
        </div>
      </div>
      <div style={{ ...windowLocal(t.addressBar, w), overflow: 'hidden' }}>
        <TypedText text={address} style={ADDRESS_TEXT} box={t.addressBar} colour={p.text} placeholder="Search or enter address" placeholderColour={p.muted} />
      </div>
      <div style={{ position: 'absolute', right: 70, top: TAB_STRIP_H + 15 }}>
        <Icon d={ICONS.download} colour={p.text} />
      </div>
      <div style={{ position: 'absolute', right: 26, top: TAB_STRIP_H + 15 }}>
        <Icon d={ICONS.menu} colour={p.text} />
      </div>

      {/* Page */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: CHROME_H, bottom: 0, overflow: 'hidden', background: pageBackground }}>
        {children}
      </div>
    </div>
  );
};
