import React from 'react';
import { DOCK_BOTTOM, DOCK_ICON, DOCK_PADDING } from './ui';

/** Invented app icons: gradient squircles with simple glyphs. No real brands. */
const ICONS: { from: string; to: string; glyph: React.ReactNode }[] = [
  { from: '#5ac8fa', to: '#1e6bff', glyph: <circle cx="36" cy="36" r="16" fill="none" stroke="white" strokeWidth="5" /> },
  { from: '#a78bfa', to: '#6d28d9', glyph: <path d="M22 26h28v20H34l-8 6v-6h-4z" fill="white" /> },
  { from: '#fbbf24', to: '#f97316', glyph: <path d="M20 24h32v24H20z M20 26l16 12 16-12" fill="none" stroke="white" strokeWidth="4" strokeLinejoin="round" /> },
  { from: '#34d399', to: '#059669', glyph: <path d="M22 22h28v28H22z M22 31h28 M22 41h28 M31 22v28 M41 22v28" fill="none" stroke="white" strokeWidth="3" /> },
  { from: '#334155', to: '#0f172a', glyph: <path d="M24 28l8 8-8 8 M36 46h12" fill="none" stroke="#7dd3fc" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /> },
  { from: '#fb7185', to: '#e11d48', glyph: <path d="M36 50s-14-8.5-14-18a7.5 7.5 0 0 1 14-3.8A7.5 7.5 0 0 1 50 32c0 9.5-14 18-14 18z" fill="white" /> },
  { from: '#e5e7eb', to: '#9ca3af', glyph: <g fill="none" stroke="#374151" strokeWidth="4"><circle cx="36" cy="36" r="9" /><path d="M36 20v6 M36 46v6 M20 36h6 M46 36h6" strokeLinecap="round" /></g> },
];

const Icon: React.FC<{ from: string; to: string; children: React.ReactNode }> = ({ from, to, children }) => (
  <div
    style={{
      width: DOCK_ICON,
      height: DOCK_ICON,
      borderRadius: DOCK_ICON * 0.225,
      background: `linear-gradient(160deg, ${from}, ${to})`,
      boxShadow: '0 2px 6px rgba(0,0,0,0.25), inset 0 0 0 1px rgba(255,255,255,0.18)',
      display: 'flex',
    }}
  >
    <svg width={DOCK_ICON} height={DOCK_ICON} viewBox="0 0 72 72" aria-hidden>
      {children}
    </svg>
  </div>
);

export const Dock: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      left: '50%',
      bottom: DOCK_BOTTOM,
      transform: 'translateX(-50%)',
      display: 'flex',
      gap: 10,
      padding: DOCK_PADDING,
      borderRadius: 26,
      background: 'rgba(255,255,255,0.22)',
      backdropFilter: 'blur(30px) saturate(160%)',
      boxShadow: '0 10px 40px rgba(0,0,0,0.25), inset 0 0 0 1px rgba(255,255,255,0.3)',
    }}
  >
    {ICONS.map((icon, i) => (
      <Icon key={i} from={icon.from} to={icon.to}>
        {icon.glyph}
      </Icon>
    ))}
  </div>
);
