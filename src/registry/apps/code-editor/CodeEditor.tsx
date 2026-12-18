import React from 'react';
import type { AppRenderProps } from '../../types';
import { toLocal } from '../layout';
import { TypedText } from '../TypedText';
import { textBoxView, textCss } from '../../../text/layout';
import { highlightLines } from '../../../text/highlight';
import type { CodeEditorProps } from './schema';
import { ACTIVITY_W, CODE_TEXT, GUTTER_W, STATUS_H, TABS_H, TERMINAL_H, TERMINAL_HEAD, TERM_PAD, TERM_TEXT, TREE_W } from './layout';
import { PALETTES } from './styles';

const Icon: React.FC<{ d: string; colour: string }> = ({ d, colour }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
    <path d={d} fill="none" stroke={colour} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Folders first, then files, indented by depth. */
const treeRows = (files: string[]) => {
  const rows: { name: string; depth: number; folder: boolean; path: string }[] = [];
  const seen = new Set<string>();
  [...files].sort().forEach((f) => {
    const parts = f.split('/');
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join('/');
      if (seen.has(path)) return;
      seen.add(path);
      rows.push({ name: part, depth: i, folder: i < parts.length - 1, path });
    });
  });
  return rows;
};

export const CodeEditor: React.FC<AppRenderProps<CodeEditorProps>> = ({ props, style, state, layout }) => {
  const dark = style === 'dark';
  const p = PALETTES[style] ?? PALETTES.light;
  const t = layout.targets;
  const c = { w: layout.window.w, h: layout.window.h - 52 };
  const code = state.inputs.editor ?? props.code;
  const view = textBoxView(code, CODE_TEXT, t.editor);
  const tokens = highlightLines(code, props.language, dark);
  const editing = state.focused === 'editor';
  const firstLine = Math.floor(view.scrollY / CODE_TEXT.lineHeight);
  const visibleLines = Math.ceil(t.editor.h / CODE_TEXT.lineHeight) + 1;
  const caretLine = Math.round((view.caret.y + view.scrollY - (CODE_TEXT.lineHeight - view.caret.height) / 2) / CODE_TEXT.lineHeight);
  const editor = toLocal(layout, t.editor);
  const mainLeft = ACTIVITY_W + TREE_W;
  const termTop = c.h - STATUS_H - TERMINAL_H;

  // Terminal lines: history, then each command and its output, then the prompt line.
  const termLines: { text: string; prompt?: boolean }[] = props.terminalHistory ? props.terminalHistory.split('\n').map((text) => ({ text })) : [];
  for (const m of state.messages) {
    if (m.role === 'user') termLines.push({ text: m.text, prompt: true });
    else if (!m.thinking) (m.visibleChars === undefined ? m.text : m.text.slice(0, m.visibleChars)).split('\n').forEach((text) => termLines.push({ text }));
  }
  const term = toLocal(layout, t.terminal);

  return (
    <div style={{ position: 'absolute', inset: 0, background: p.bg, color: p.text }}>
      {/* Activity bar */}
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: STATUS_H, width: ACTIVITY_W, background: p.activity, borderRight: `1px solid ${p.border}` }}>
        {['M5 4h9l5 5v11H5z M14 4v5h5', 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z M15.5 15.5 20 20', 'M7 4v11 M7 15a3 3 0 1 0 0 .1 M17 9a3 3 0 1 0 0-.1 M17 9c0 4-10 2-10 6', 'M4 7h16 M4 12h16 M4 17h10'].map((d, i) => (
          <div key={i} style={{ height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: i === 0 ? 1 : 0.55 }}>
            <Icon d={d} colour={i === 0 ? p.text : p.muted} />
          </div>
        ))}
      </div>

      {/* File tree */}
      <div style={{ position: 'absolute', left: ACTIVITY_W, top: 0, bottom: STATUS_H, width: TREE_W, background: p.sidebar, borderRight: `1px solid ${p.border}`, padding: '12px 0' }}>
        <div style={{ padding: '0 16px 10px', fontSize: 12, fontWeight: 600, letterSpacing: '0.06em', color: p.muted }}>EXPLORER</div>
        <div style={{ padding: '4px 16px', fontSize: 14, fontWeight: 600 }}>{props.projectName}</div>
        {treeRows(props.files).map((r) => (
          <div
            key={r.path}
            style={{
              padding: `4px 16px 4px ${24 + r.depth * 16}px`,
              fontSize: 14,
              whiteSpace: 'nowrap',
              background: r.path === props.activeFile ? p.activeRow : undefined,
              color: r.folder ? p.text : p.text,
              display: 'flex',
              gap: 7,
              alignItems: 'center',
            }}
          >
            <span style={{ color: p.muted, fontSize: 11, width: 10 }}>{r.folder ? '▾' : ''}</span>
            {r.name}
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ position: 'absolute', left: mainLeft, right: 0, top: 0, height: TABS_H, background: p.tabBar, borderBottom: `1px solid ${p.border}`, display: 'flex' }}>
        {props.openFiles.map((f) => {
          const active = f === props.activeFile;
          return (
            <div
              key={f}
              style={{
                padding: '0 18px',
                display: 'flex',
                alignItems: 'center',
                fontSize: 14,
                background: active ? p.tabActive : p.tab,
                color: active ? p.text : p.muted,
                borderRight: `1px solid ${p.border}`,
                borderBottom: active ? `1px solid ${p.tabActive}` : undefined,
                marginBottom: -1,
              }}
            >
              {f.split('/').pop()}
            </div>
          );
        })}
      </div>

      {/* Editor: gutter, current line, highlighted code */}
      <div style={{ position: 'absolute', left: mainLeft, right: 0, top: TABS_H, height: termTop - TABS_H, overflow: 'hidden', background: p.bg }}>
        {editing ? (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: (editor.top as number) - TABS_H + caretLine * CODE_TEXT.lineHeight - view.scrollY,
              height: CODE_TEXT.lineHeight,
              background: p.currentLine,
            }}
          />
        ) : null}
      </div>
      <div style={{ position: 'absolute', left: mainLeft, width: GUTTER_W, top: editor.top as number, height: editor.height as number, overflow: 'hidden' }}>
        {Array.from({ length: visibleLines }, (_, k) => firstLine + k)
          .filter((i) => i < view.lines.length)
          .map((i) => (
            <div
              key={i}
              style={{
                ...textCss(CODE_TEXT),
                position: 'absolute',
                right: 14,
                top: i * CODE_TEXT.lineHeight - view.scrollY,
                color: editing && i === caretLine ? p.lineNoActive : p.lineNo,
              }}
            >
              {i + 1}
            </div>
          ))}
      </div>
      <div style={{ ...editor, overflow: 'hidden' }}>
        {Array.from({ length: visibleLines }, (_, k) => firstLine + k)
          .filter((i) => i < tokens.length)
          .map((i) => (
            <div key={i} style={{ ...textCss(CODE_TEXT), position: 'absolute', left: 0, top: i * CODE_TEXT.lineHeight - view.scrollY }}>
              {tokens[i].map((tk, j) => (
                <span key={j} style={{ color: tk.color }}>
                  {tk.content}
                </span>
              ))}
            </div>
          ))}
      </div>

      {/* Terminal */}
      <div style={{ position: 'absolute', left: mainLeft, right: 0, top: termTop, height: TERMINAL_H, background: p.terminal, borderTop: `1px solid ${p.border}`, overflow: 'hidden' }}>
        <div style={{ height: TERMINAL_HEAD, display: 'flex', alignItems: 'center', gap: 22, padding: '0 16px', fontSize: 12, fontWeight: 600, letterSpacing: '0.05em', color: p.muted }}>
          <span>PROBLEMS</span>
          <span>OUTPUT</span>
          <span style={{ color: p.text, borderBottom: `1px solid ${p.text}`, paddingBottom: 2 }}>TERMINAL</span>
        </div>
      </div>
      <div style={{ position: 'absolute', left: mainLeft, right: 0, top: termTop + TERMINAL_HEAD, height: TERMINAL_H - TERMINAL_HEAD, overflow: 'hidden' }}>
        {termLines.map((l, i) => (
          <div
            key={i}
            style={{
              ...textCss(TERM_TEXT),
              position: 'absolute',
              left: TERM_PAD.left,
              top: (term.top as number) - (termTop + TERMINAL_HEAD) - (termLines.length - i) * TERM_TEXT.lineHeight,
              color: p.terminalText,
            }}
          >
            {l.prompt ? <span style={{ color: p.promptColour }}>{props.terminalPrompt} </span> : null}
            {l.text}
          </div>
        ))}
        <div style={{ ...textCss(TERM_TEXT), position: 'absolute', left: TERM_PAD.left, top: (term.top as number) - (termTop + TERMINAL_HEAD), color: p.promptColour }}>
          {props.terminalPrompt}
        </div>
      </div>
      <div style={{ ...term, overflow: 'hidden' }}>
        <TypedText text={state.inputs.terminal ?? ''} style={TERM_TEXT} box={t.terminal} colour={p.terminalText} />
      </div>

      {/* Status bar */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: STATUS_H,
          background: p.status,
          color: p.statusText,
          fontSize: 13,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          padding: '0 14px',
        }}
      >
        <span>⎇ {props.branch}</span>
        <span style={{ marginLeft: 'auto' }}>
          Ln {caretLine + 1}, Col {code.length - code.lastIndexOf('\n')}
        </span>
        <span>Spaces: 4</span>
        <span>UTF-8</span>
        <span style={{ textTransform: 'uppercase' }}>{props.language}</span>
      </div>
    </div>
  );
};
