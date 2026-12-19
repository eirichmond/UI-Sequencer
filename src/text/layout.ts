import metrics from './inter-metrics.json';
import type React from 'react';

/**
 * Pure text layout from Inter's glyph advance widths (see
 * scripts/generate-font-metrics.ts). The same numbers are used to draw typed
 * text and to place the caret, in the browser, the renderer and Node, so the
 * caret can never drift from the text. Kerning and ligatures are switched off
 * where this text is drawn (see textCss), so the browser's advances match.
 */
export type FontWeight = 400 | 500 | 600 | 700;

export type TextStyle = {
  fontSize: number;
  fontWeight: FontWeight;
  /** Line height in px. */
  lineHeight: number;
  /** 'mono' is the code font (JetBrains Mono, regular only). Default Inter. */
  font?: 'inter' | 'mono';
  /** false: lines only break at newlines (code, terminals). Default true. */
  wrap?: boolean;
  /** Draw every character as a dot (password fields). The caret follows the dots. */
  mask?: boolean;
};

export const MASK_CHAR = '\u2022';

/** The text as drawn: masked fields show one dot per character. */
export const shownText = (text: string, style: TextStyle) =>
  style.mask ? Array.from(text, (ch) => (ch === '\n' ? ch : MASK_CHAR)).join('') : text;

export const MONO_FONT = 'JetBrains Mono';

export type TextLine = {
  text: string;
  /** Index in the source string where this line starts / ends (exclusive). */
  start: number;
  end: number;
  /** Width of the line without trailing spaces, in px. */
  width: number;
};

const UPM = metrics.unitsPerEm;
const TABLES = metrics.weights as Record<string, Record<string, number>>;
const FALLBACK_EM = 0.58;

export const charWidth = (ch: string, style: TextStyle): number => {
  if (style.font === 'mono') return (metrics.mono.advance / metrics.mono.unitsPerEm) * style.fontSize;
  const units = TABLES[String(style.fontWeight)]?.[ch] ?? TABLES['400'][ch];
  return ((units ?? FALLBACK_EM * UPM) / UPM) * style.fontSize;
};

export const textWidth = (s: string, style: TextStyle): number => {
  let w = 0;
  for (const ch of s) w += charWidth(ch, style);
  return w;
};

/** CSS that makes the browser lay text out exactly as these metrics say. */
export const textCss = (style: TextStyle): React.CSSProperties => ({
  fontFamily: style.font === 'mono' ? `'${MONO_FONT}'` : 'Inter',
  fontSize: style.fontSize,
  fontWeight: style.font === 'mono' ? 400 : style.fontWeight,
  lineHeight: `${style.lineHeight}px`,
  fontKerning: 'none',
  fontVariantLigatures: 'none',
  fontFeatureSettings: '"kern" 0, "liga" 0, "calt" 0',
  letterSpacing: 0,
  whiteSpace: 'pre',
});

/**
 * Greedy word wrap, like CSS `white-space: pre-wrap`: hard breaks on \n,
 * spaces hang at the end of a line, and a word longer than the line is
 * broken between characters.
 */
export const layoutText = (text: string, style: TextStyle, maxWidth: number): TextLine[] => {
  if (style.wrap === false) maxWidth = Infinity;
  const lines: TextLine[] = [];
  const push = (start: number, end: number) => {
    const t = text.slice(start, end);
    lines.push({ text: t, start, end, width: textWidth(t.replace(/\s+$/, ''), style) });
  };

  let paraStart = 0;
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    // Tokens: a word plus the spaces after it.
    const tokens = para.match(/[^ ]+ *| +/g) ?? [];
    let lineStart = paraStart;
    let pos = paraStart;
    let width = 0;
    for (const tok of tokens) {
      const word = tok.replace(/ +$/, '');
      const wordW = textWidth(word, style);
      const fullW = textWidth(tok, style);
      if (width > 0 && width + wordW > maxWidth) {
        push(lineStart, pos);
        lineStart = pos;
        width = 0;
      }
      if (width === 0 && wordW > maxWidth) {
        // Break a long word by characters.
        let i = 0;
        let w = 0;
        for (const ch of tok) {
          const cw = charWidth(ch, style);
          if (w > 0 && w + cw > maxWidth && ch !== ' ') {
            push(lineStart, pos + i);
            lineStart = pos + i;
            w = 0;
          }
          w += cw;
          i += ch.length;
        }
        width = w;
      } else {
        width += fullW;
      }
      pos += tok.length;
    }
    push(lineStart, paraStart + para.length);
    paraStart += para.length + 1;
  }
  return lines;
};

/** Which line an index sits on, and its x offset within that line. */
export const caretInLines = (lines: TextLine[], index: number, style: TextStyle) => {
  let li = lines.length - 1;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    const next = lines[i + 1];
    // At a soft wrap the caret belongs to the start of the next line.
    if (index < l.end || (index === l.end && (!next || next.start !== l.end))) {
      li = i;
      break;
    }
  }
  const line = lines[li];
  return { line: li, x: textWidth(line.text.slice(0, Math.max(0, index - line.start)), style) };
};

/** A text box: wrapped lines, how far it's scrolled to keep the caret in view, and the caret. */
export type TextBoxView = {
  lines: TextLine[];
  /** Pixels the content is scrolled up by. */
  scrollY: number;
  /** Caret relative to the box's top-left, in px. */
  caret: { x: number; y: number; height: number };
};

export const textBoxView = (
  text: string,
  style: TextStyle,
  box: { w: number; h: number },
  caretIndex = text.length,
): TextBoxView => {
  if (style.mask) {
    caretIndex = shownText(text.slice(0, caretIndex), style).length;
    text = shownText(text, style);
  }
  const lines = layoutText(text, style, box.w);
  const { line, x } = caretInLines(lines, caretIndex, style);
  const visible = Math.max(1, Math.floor(box.h / style.lineHeight));
  const scrollY = Math.max(0, (line + 1 - visible) * style.lineHeight);
  const height = Math.round(style.fontSize * 1.25);
  return {
    lines,
    scrollY,
    caret: { x, y: line * style.lineHeight - scrollY + (style.lineHeight - height) / 2, height },
  };
};
