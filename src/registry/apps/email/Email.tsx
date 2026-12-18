import React from 'react';
import type { AppRenderProps } from '../../types';
import { toLocal } from '../layout';
import { TypedText } from '../TypedText';
import { textCss } from '../../../text/layout';
import type { EmailProps } from './schema';
import { BODY_TEXT, COMPOSE, FIELD_TEXT, LIST_W, SIDEBAR_W, TO_LABEL_W, composeState } from './layout';
import { PALETTES } from './styles';

const FOLDERS = [
  ['Inbox', 'M4 13h4l2 3h4l2-3h4 M4 13l2-8h12l2 8v6H4z'],
  ['Starred', 'M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z'],
  ['Sent', 'M4 12l16-8-6 16-2.5-6.5z'],
  ['Drafts', 'M5 19h4l10-10-4-4L5 15z'],
  ['Archive', 'M4 6h16v4H4z M6 10v9h12v-9 M10 14h4'],
] as const;

const initials = (s: string) =>
  s
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const Email: React.FC<AppRenderProps<EmailProps>> = ({ props, style, state, layout }) => {
  const p = PALETTES[style] ?? PALETTES.light;
  const t = layout.targets;
  const { open, sent } = composeState(props, state);
  const unread = props.inbox.filter((m) => m.unread).length;
  const msg = props.inbox[0];
  const panel = toLocal(layout, t.composeWindow);
  const focused = (n: string) => state.focused === n;
  const fieldLine = { position: 'absolute' as const, left: 16, right: 16, height: 1, background: p.border };

  return (
    <div style={{ position: 'absolute', inset: 0, background: p.bg, color: p.text }}>
      {/* Sidebar */}
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: SIDEBAR_W, background: p.sidebar, borderRight: `1px solid ${p.border}` }}>
        <div
          style={{
            ...toLocal(layout, t.composeButton),
            borderRadius: 12,
            background: p.accent,
            color: p.accentText,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            paddingLeft: 18,
            fontSize: 16,
            fontWeight: 600,
            filter: state.pressed === 'composeButton' ? 'brightness(0.85)' : undefined,
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
            <path d="M5 19h4l10-10-4-4L5 15z" fill="none" stroke={p.accentText} strokeWidth="2" strokeLinejoin="round" />
          </svg>
          Compose
        </div>
        <div style={{ position: 'absolute', top: 84, left: 10, right: 10 }}>
          {FOLDERS.map(([name, d], i) => (
            <div
              key={name}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '9px 12px',
                borderRadius: 8,
                fontSize: 15,
                fontWeight: i === 0 ? 600 : 400,
                background: i === 0 ? p.selected : undefined,
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
                <path d={d} fill="none" stroke={i === 0 ? p.accent : p.muted} strokeWidth="1.8" strokeLinejoin="round" />
              </svg>
              {name}
              {i === 0 && unread ? <span style={{ marginLeft: 'auto', fontSize: 13, color: p.muted }}>{unread}</span> : null}
            </div>
          ))}
        </div>
        <div style={{ position: 'absolute', bottom: 16, left: 22, fontSize: 13, color: p.muted }}>{props.account}</div>
      </div>

      {/* Message list */}
      <div style={{ position: 'absolute', left: SIDEBAR_W, top: 0, bottom: 0, width: LIST_W, background: p.list, borderRight: `1px solid ${p.border}`, overflow: 'hidden' }}>
        <div style={{ padding: '20px 20px 12px', fontSize: 20, fontWeight: 700 }}>Inbox</div>
        {props.inbox.map((m, i) => (
          <div key={i} style={{ padding: '12px 20px 12px 30px', borderTop: `1px solid ${p.border}`, background: i === 0 ? p.selected : undefined, position: 'relative' }}>
            {m.unread ? <div style={{ position: 'absolute', left: 12, top: 19, width: 8, height: 8, borderRadius: 4, background: p.unreadDot }} /> : null}
            <div style={{ display: 'flex', fontSize: 15, fontWeight: m.unread ? 700 : 600 }}>
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.from}</span>
              <span style={{ marginLeft: 'auto', paddingLeft: 10, fontSize: 13, fontWeight: 400, color: p.muted }}>{m.time}</span>
            </div>
            <div style={{ fontSize: 14, marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: m.unread ? 600 : 400 }}>{m.subject}</div>
            <div style={{ fontSize: 14, marginTop: 3, color: p.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.preview}</div>
          </div>
        ))}
      </div>

      {/* Reading pane */}
      {msg ? (
        <div style={{ ...toLocal(layout, t.readingPane), padding: '28px 36px', overflow: 'hidden' }}>
          <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3 }}>{msg.subject}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 20 }}>
            <div style={{ width: 42, height: 42, borderRadius: 21, background: p.avatar, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 15 }}>
              {initials(msg.from)}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{msg.from}</div>
              <div style={{ fontSize: 13, color: p.muted }}>{props.openAddress}</div>
            </div>
            <div style={{ marginLeft: 'auto', fontSize: 13, color: p.muted }}>{msg.time}</div>
          </div>
          <div style={{ marginTop: 26, fontSize: 16, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{props.openBody}</div>
        </div>
      ) : null}

      {/* Compose window */}
      {open ? (
        <div style={{ ...panel, borderRadius: '12px 12px 0 0', background: p.field, boxShadow: '0 12px 40px rgba(0,0,0,0.28), 0 0 0 1px rgba(0,0,0,0.12)', overflow: 'hidden' }}>
          <div style={{ height: COMPOSE.head, background: p.composeHead, color: p.composeHeadText, display: 'flex', alignItems: 'center', padding: '0 16px', fontSize: 15, fontWeight: 600 }}>
            New message
            <span style={{ marginLeft: 'auto', letterSpacing: 10, fontWeight: 400 }}>– ⤢ ×</span>
          </div>
          <div style={{ ...fieldLine, top: COMPOSE.head + COMPOSE.row - 1 }} />
          <div style={{ ...fieldLine, top: COMPOSE.head + COMPOSE.row * 2 - 1 }} />
          <div style={{ ...textCss(FIELD_TEXT), position: 'absolute', left: 16, top: COMPOSE.head + (COMPOSE.row - FIELD_TEXT.lineHeight) / 2, width: TO_LABEL_W, color: p.muted }}>To</div>
          <div
            style={{
              ...toLocal(layout, t.sendButton),
              left: (toLocal(layout, t.sendButton).left as number) - (panel.left as number),
              top: (toLocal(layout, t.sendButton).top as number) - (panel.top as number),
              borderRadius: 19,
              background: p.accent,
              color: p.accentText,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 15,
              fontWeight: 600,
              filter: state.pressed === 'sendButton' ? 'brightness(0.85)' : undefined,
            }}
          >
            Send
          </div>
        </div>
      ) : null}
      {open
        ? (['toField', 'subjectField', 'bodyField'] as const).map((n) => (
            <div key={n} style={{ ...toLocal(layout, t[n]), overflow: 'hidden' }}>
              <TypedText
                text={state.inputs[n] ?? ''}
                style={n === 'bodyField' ? BODY_TEXT : FIELD_TEXT}
                box={t[n]}
                colour={p.text}
                placeholder={n === 'subjectField' && !focused(n) ? 'Subject' : undefined}
                placeholderColour={p.muted}
              />
            </div>
          ))
        : null}

      {sent ? (
        <div
          style={{
            position: 'absolute',
            left: 24,
            bottom: 24,
            padding: '14px 20px',
            borderRadius: 10,
            background: p.toast,
            color: p.toastText,
            fontSize: 15,
            display: 'flex',
            gap: 22,
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
          }}
        >
          Message sent
          <span style={{ fontWeight: 600, color: p.accent }}>Undo</span>
          <span style={{ fontWeight: 600, color: p.accent }}>View message</span>
        </div>
      ) : null}
    </div>
  );
};
