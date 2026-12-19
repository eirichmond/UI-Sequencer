import React from 'react';
import type { AppRenderProps } from '../../types';
import { TypedText } from '../TypedText';
import { BrowserFrame } from '../browser/BrowserFrame';
import { pageLocal } from '../browser/chrome';
import { Checkbox, SiteMark, WP } from '../wp/common';
import { FIELD_TEXT, PASSWORD_TEXT, rememberTicked, wpLoginRects } from './layout';
import type { WpLoginProps } from './schema';

const label: React.CSSProperties = { fontSize: 17, lineHeight: '22px', color: WP.text };
const link: React.CSSProperties = { fontSize: 17, lineHeight: '26px', color: WP.muted, textDecoration: 'underline', textUnderlineOffset: 4 };

/** A rough WordPress-style log-in screen inside the browser. */
export const WpLogin: React.FC<AppRenderProps<WpLoginProps>> = ({ props, style, state, layout }) => {
  const r = wpLoginRects();
  const t = layout.targets;
  const at = (rect: typeof r.form) => pageLocal(rect, r.window);
  const input = (rect: typeof r.form, name: string): React.CSSProperties => {
    const focused = state.focused === name;
    return {
      ...at(rect),
      boxSizing: 'border-box',
      background: WP.white,
      border: `${focused ? 2 : 1}px solid ${focused ? WP.accent : '#8c8f94'}`,
      borderRadius: 4,
      boxShadow: focused ? `0 0 0 1px ${WP.accent}` : undefined,
    };
  };
  const pressed = state.pressed === 'loginButton';
  return (
    <BrowserFrame
      chrome={props}
      tabTitle={layout.title}
      favicon={<SiteMark size={16} colour={WP.text} />}
      pageBackground={WP.bg}
      style={style}
      state={state}
      layout={layout}
    >
      <div style={at(r.logo)}>
        <SiteMark size={r.logo.w} colour="#3c434a" />
      </div>
      <div style={{ ...at(r.form), boxSizing: 'border-box', background: WP.white, border: `1px solid ${WP.border}` }} />
      <div style={{ ...at(r.usernameLabel), ...label }}>Username or Email Address</div>
      <div style={input(r.usernameInput, 'usernameField')} />
      <div style={{ ...at(t.usernameField), overflow: 'hidden' }}>
        <TypedText text={state.inputs.usernameField ?? ''} style={FIELD_TEXT} box={t.usernameField} colour={WP.text} />
      </div>
      <div style={{ ...at(r.passwordLabel), ...label }}>Password</div>
      <div style={input(r.passwordInput, 'passwordField')}>
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          aria-hidden
          style={{ position: 'absolute', right: 12, top: (r.passwordInput.h - 26) / 2 - 1 }}
        >
          <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z" fill="none" stroke={WP.accent} strokeWidth="2" />
          <circle cx="12" cy="12" r="3" fill={WP.accent} />
        </svg>
      </div>
      <div style={{ ...at(t.passwordField), overflow: 'hidden' }}>
        <TypedText text={state.inputs.passwordField ?? ''} style={PASSWORD_TEXT} box={t.passwordField} colour={WP.text} />
      </div>
      <div style={{ ...at(r.rememberMe), display: 'flex', alignItems: 'center', gap: 12 }}>
        <Checkbox checked={rememberTicked(props, state)} />
        <span style={label}>Remember Me</span>
      </div>
      <div
        style={{
          ...at(r.loginButton),
          borderRadius: 3,
          background: pressed ? WP.accentDark : WP.accent,
          color: WP.white,
          fontSize: 17,
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        Log In
      </div>
      <div style={{ ...at(r.lostPassword), ...link }}>Lost your password?</div>
      <div style={{ ...at(r.backLink), ...link }}>← Go to {props.siteName}</div>
      {props.showLanguage ? (
        <div style={{ ...at(r.language), display: 'flex', gap: 12 }}>
          <div
            style={{
              width: 240,
              boxSizing: 'border-box',
              border: '1px solid #8c8f94',
              borderRadius: 4,
              background: WP.white,
              fontSize: 18,
              color: WP.text,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 14px',
            }}
          >
            English (UK)
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
              <path d="M6 9l6 6 6-6" fill="none" stroke={WP.text} strokeWidth="2.5" />
            </svg>
          </div>
          <div
            style={{
              boxSizing: 'border-box',
              border: `1px solid ${WP.accent}`,
              borderRadius: 3,
              color: WP.accent,
              fontSize: 18,
              display: 'flex',
              alignItems: 'center',
              padding: '0 20px',
            }}
          >
            Change
          </div>
        </div>
      ) : null}
    </BrowserFrame>
  );
};
