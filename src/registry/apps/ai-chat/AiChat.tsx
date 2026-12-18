import React from 'react';
import type { AppRenderProps, ChatMessage } from '../../types';
import { toLocal } from '../layout';
import type { AiChatProps } from './schema';
import { HEADER_H, PROMPT_TEXT, SIDEBAR_W } from './layout';
import { textBoxView, textCss } from '../../../text/layout';
import { PALETTES } from './styles';

const Spark: React.FC<{ colour: string; size?: number }> = ({ colour, size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden>
    <path d="M14 2c1 6 6 11 12 12-6 1-11 6-12 12-1-6-6-11-12-12 6-1 11-6 12-12z" fill={colour} />
  </svg>
);

const Bubble: React.FC<{ m: ChatMessage; p: (typeof PALETTES)['light'] }> = ({ m, p }) => {
  const text = m.visibleChars === undefined ? m.text : m.text.slice(0, m.visibleChars);
  if (m.thinking) {
    const phase = m.thinkingPhase ?? 0;
    return (
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', height: 28 }}>
        <Spark colour={p.accent} size={24} />
        <div style={{ display: 'flex', gap: 6 }}>
          {[0, 1, 2].map((i) => {
            // Each dot pulses in turn; the phase comes from the gesture.
            const d = (phase - i / 3 + 1) % 1;
            const lift = Math.max(0, Math.sin(d * Math.PI * 2));
            return (
              <div
                key={i}
                style={{ width: 8, height: 8, borderRadius: 4, background: p.muted, opacity: 0.35 + 0.65 * lift }}
              />
            );
          })}
        </div>
      </div>
    );
  }
  if (m.role === 'user') {
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <div
          style={{
            maxWidth: '78%',
            background: p.userBubble,
            color: p.userText,
            borderRadius: 20,
            padding: '12px 18px',
            fontSize: 17,
            lineHeight: 1.5,
            whiteSpace: 'pre-wrap',
          }}
        >
          {text}
        </div>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <div style={{ flexShrink: 0, marginTop: 2 }}>
        <Spark colour={p.accent} size={24} />
      </div>
      <div style={{ color: p.text, fontSize: 17, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{text}</div>
    </div>
  );
};

export const AiChat: React.FC<AppRenderProps<AiChatProps>> = ({ props, style, state, layout }) => {
  const p = PALETTES[style] ?? PALETTES.light;
  const t = layout.targets;
  const typed = state.inputs.promptInput ?? '';
  const promptView = textBoxView(typed, PROMPT_TEXT, t.promptInput);
  const focused = state.focused === 'promptInput';
  const sendPressed = state.pressed === 'sendButton';
  const messages: ChatMessage[] = [
    ...props.messages.map((m, i) => ({ id: `prop-${i}`, role: m.role, text: m.text })),
    ...state.messages,
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, background: p.bg, color: p.text }}>
      {/* Sidebar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: SIDEBAR_W,
          background: p.sidebar,
          borderRight: `1px solid ${p.border}`,
          padding: '18px 14px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 12px',
            borderRadius: 10,
            border: `1px solid ${p.border}`,
            background: p.bg,
            color: p.sidebarText,
            fontSize: 16,
            fontWeight: 500,
          }}
        >
          <span style={{ fontSize: 20, lineHeight: 1 }}>+</span> New chat
        </div>
        <div style={{ marginTop: 22, padding: '0 12px', fontSize: 13, fontWeight: 600, color: p.sidebarMuted }}>
          Recent
        </div>
        <div style={{ marginTop: 8 }}>
          {props.conversations.map((c, i) => (
            <div
              key={i}
              style={{
                padding: '9px 12px',
                borderRadius: 8,
                fontSize: 15,
                color: p.sidebarText,
                background: i === 0 ? p.sidebarActive : 'transparent',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {c}
            </div>
          ))}
        </div>
      </div>

      {/* Header */}
      <div
        style={{
          position: 'absolute',
          left: SIDEBAR_W,
          right: 0,
          top: 0,
          height: HEADER_H,
          display: 'flex',
          alignItems: 'center',
          padding: '0 24px',
          gap: 8,
          fontSize: 17,
          fontWeight: 600,
          color: p.text,
        }}
      >
        {props.modelLabel}
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
          <path d="M3 5l4 4 4-4" fill="none" stroke={p.muted} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>

      {/* Messages, anchored to the bottom like a real chat */}
      <div
        style={{
          ...toLocal(layout, t.messageList),
          display: 'flex',
          flexDirection: 'column',
          justifyContent: messages.length ? 'flex-end' : 'center',
          gap: 26,
          overflow: 'hidden',
        }}
      >
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <Spark colour={p.accent} size={40} />
            <div style={{ fontSize: 30, fontWeight: 600, color: p.text }}>{props.welcome}</div>
          </div>
        ) : (
          messages.map((m) => <Bubble key={m.id} m={m} p={p} />)
        )}
      </div>

      {/* Prompt box */}
      <div
        style={{
          ...toLocal(layout, t.promptBox),
          borderRadius: 24,
          background: p.inputBg,
          border: `1px solid ${focused ? p.accent : p.inputBorder}`,
          boxShadow: focused ? `0 0 0 4px ${p.focusRing}` : '0 2px 10px rgba(0,0,0,0.05)',
        }}
      />
      <div style={{ ...toLocal(layout, t.promptInput), overflow: 'hidden' }}>
        {typed ? (
          // Lines come from the same layout the caret uses, so they always agree.
          promptView.lines.map((line, i) => (
            <div
              key={i}
              style={{
                ...textCss(PROMPT_TEXT),
                position: 'absolute',
                left: 0,
                top: i * PROMPT_TEXT.lineHeight - promptView.scrollY,
                color: p.text,
              }}
            >
              {line.text}
            </div>
          ))
        ) : (
          <div style={{ ...textCss(PROMPT_TEXT), color: p.muted }}>{props.placeholder}</div>
        )}
      </div>
      {/* Toolbar row inside the prompt box */}
      <div
        style={{
          position: 'absolute',
          left: toLocal(layout, t.promptBox).left as number,
          top: (toLocal(layout, t.sendButton).top as number) + 2,
          display: 'flex',
          gap: 8,
          paddingLeft: 16,
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: `1px solid ${p.inputBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: p.muted,
            fontSize: 22,
          }}
        >
          +
        </div>
        <div
          style={{
            height: 36,
            borderRadius: 18,
            padding: '0 14px',
            display: 'flex',
            alignItems: 'center',
            background: p.chip,
            color: p.muted,
            fontSize: 14,
            fontWeight: 500,
          }}
        >
          Tools
        </div>
      </div>
      <div
        style={{
          ...toLocal(layout, t.sendButton),
          borderRadius: 20,
          background: typed ? p.accent : p.sendDisabled,
          filter: sendPressed ? 'brightness(0.82)' : undefined,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
          <path
            d="M10 16V4M4.5 9.5L10 4l5.5 5.5"
            fill="none"
            stroke={typed ? p.accentText : p.bg}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
};
