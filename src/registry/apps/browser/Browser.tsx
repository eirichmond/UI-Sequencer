import React from 'react';
import type { AppRenderProps } from '../../types';
import { BrowserFrame } from './BrowserFrame';
import { pageLocal } from './chrome';
import type { BrowserProps } from './schema';

const PAGE = {
  light: { bg: '#ffffff', text: '#1f2024', muted: '#4b4c55' },
  dark: { bg: '#1d1e22', text: '#ececf0', muted: '#b4b5bd' },
} as const;

/** A plain web page in the browser chrome. */
export const Browser: React.FC<AppRenderProps<BrowserProps>> = ({ props, style, state, layout }) => {
  const p = PAGE[style as keyof typeof PAGE] ?? PAGE.light;
  const t = layout.targets;
  return (
    <BrowserFrame chrome={props} tabTitle={props.tabTitle} pageBackground={p.bg} style={style} state={state} layout={layout}>
      <div style={{ ...pageLocal(t.heading, layout.window), fontSize: 42, fontWeight: 700, lineHeight: '56px', color: p.text }}>
        {props.heading}
      </div>
      <div style={{ ...pageLocal(t.article, layout.window), fontSize: 20, lineHeight: '32px', color: p.muted, whiteSpace: 'pre-wrap', overflow: 'hidden' }}>
        {props.body}
      </div>
    </BrowserFrame>
  );
};
