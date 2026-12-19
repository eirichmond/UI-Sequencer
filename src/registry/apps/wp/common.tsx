import React from 'react';

/** Colours of the WordPress-style admin pages. They're web pages, so they stay
 *  light whatever the browser chrome's style is. */
export const WP = {
  bg: '#f0f0f1',
  white: '#ffffff',
  text: '#1d2327',
  muted: '#50575e',
  border: '#c3c4c7',
  borderLight: '#dcdcde',
  accent: '#3858e9',
  accentDark: '#2145e6',
  adminBar: '#1d2327',
  menu: '#1d2327',
  submenu: '#2c3338',
  menuText: '#f0f0f1',
  submenuText: '#c3c4c7',
  footer: '#f6f7f7',
  disabledText: '#a7aaad',
  star: '#dba617',
  success: '#008a20',
} as const;

/** A neutral stand-in for the site's logo mark (no real logos, see CLAUDE.md). */
export const SiteMark: React.FC<{ size: number; colour: string }> = ({ size, colour }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
    <circle cx="50" cy="50" r="46" fill="none" stroke={colour} strokeWidth="6" />
    <circle cx="50" cy="50" r="36" fill={colour} />
    <path d="M30 40h40 M30 52h40 M30 64h26" stroke="#ffffff" strokeWidth="6" strokeLinecap="round" fill="none" />
  </svg>
);

export const Checkbox: React.FC<{ checked: boolean; size?: number }> = ({ checked, size = 22 }) => (
  <div
    style={{
      width: size,
      height: size,
      boxSizing: 'border-box',
      border: `1.5px solid ${checked ? WP.accent : '#8c8f94'}`,
      borderRadius: 3,
      background: checked ? WP.accent : WP.white,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    {checked ? (
      <svg width={size - 6} height={size - 6} viewBox="0 0 24 24" aria-hidden>
        <path d="M5 12l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ) : null}
  </div>
);

/** Times a target has been clicked, for things that toggle. */
export const clickCount = (clicked: string[] | undefined, name: string) => (clicked ?? []).filter((c) => c === name).length;
