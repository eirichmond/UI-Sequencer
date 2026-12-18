import React from 'react';
import { MENU_BAR_HEIGHT } from './ui';
import { UI_FONT_STACK } from './fonts';

const itemStyle: React.CSSProperties = { padding: '0 12px', whiteSpace: 'pre' };

const WifiIcon: React.FC = () => (
  <svg width="20" height="16" viewBox="0 0 20 16" aria-hidden>
    <path d="M10 14.5l2.6-2.9a3.6 3.6 0 0 0-5.2 0z" fill="currentColor" />
    <path d="M4.6 8.4a7.7 7.7 0 0 1 10.8 0l-1.6 1.8a5.3 5.3 0 0 0-7.6 0z" fill="currentColor" />
    <path d="M1.6 5.2a12 12 0 0 1 16.8 0l-1.6 1.8a9.6 9.6 0 0 0-13.6 0z" fill="currentColor" />
  </svg>
);

const BatteryIcon: React.FC = () => (
  <svg width="30" height="14" viewBox="0 0 30 14" aria-hidden>
    <rect x="0.75" y="0.75" width="25" height="12.5" rx="3.5" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.5" />
    <rect x="3" y="3" width="17" height="8" rx="1.8" fill="currentColor" />
    <path d="M27.5 4.8v4.4c.9-.3 1.5-1.2 1.5-2.2s-.6-1.9-1.5-2.2z" fill="currentColor" fillOpacity="0.55" />
  </svg>
);

/** A generic logo mark, deliberately not any real company's. */
const LogoMark: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
    <path d="M9 1.5l7.5 7.5L9 16.5 1.5 9z" fill="currentColor" />
    <path d="M9 5.5l3.5 3.5L9 12.5 5.5 9z" fill="rgba(0,0,0,0.35)" />
  </svg>
);

export const MenuBar: React.FC<{ appLabel: string; clockTime: string }> = ({ appLabel, clockTime }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      right: 0,
      height: MENU_BAR_HEIGHT,
      display: 'flex',
      alignItems: 'center',
      padding: '0 14px',
      fontFamily: UI_FONT_STACK,
      fontSize: 17,
      fontWeight: 500,
      color: 'white',
      background: 'rgba(20, 22, 40, 0.28)',
      backdropFilter: 'blur(30px) saturate(160%)',
      textShadow: '0 1px 2px rgba(0,0,0,0.15)',
    }}
  >
    <div style={{ ...itemStyle, display: 'flex' }}>
      <LogoMark />
    </div>
    <div style={{ ...itemStyle, fontWeight: 700 }}>{appLabel}</div>
    {['File', 'Edit', 'View', 'Window', 'Help'].map((m) => (
      <div key={m} style={itemStyle}>
        {m}
      </div>
    ))}
    <div style={{ flex: 1 }} />
    <div style={{ ...itemStyle, display: 'flex' }}>
      <BatteryIcon />
    </div>
    <div style={{ ...itemStyle, display: 'flex' }}>
      <WifiIcon />
    </div>
    <div style={{ ...itemStyle, fontVariantNumeric: 'tabular-nums' }}>{clockTime}</div>
  </div>
);
