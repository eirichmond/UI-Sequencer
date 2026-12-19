import { describe, expect, it } from 'vitest';
import { caretInLines, layoutText, textBoxView, textWidth, type TextStyle } from './layout';

const style: TextStyle = { fontSize: 18, fontWeight: 400, lineHeight: 28 };

describe('text measurement', () => {
  it('measures from Inter advance widths, scaling with size', () => {
    const w = textWidth('Hello', style);
    expect(w).toBeGreaterThan(30);
    expect(w).toBeLessThan(60);
    expect(textWidth('Hello', { ...style, fontSize: 36 })).toBeCloseTo(w * 2, 6);
    expect(textWidth('Hello', { ...style, fontWeight: 700 })).toBeGreaterThan(w);
  });
});

describe('layoutText', () => {
  it('keeps short text on one line', () => {
    const lines = layoutText('Hello world', style, 500);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ text: 'Hello world', start: 0, end: 11 });
  });
  it('wraps at word boundaries and covers every character exactly once', () => {
    const text = 'The quick brown fox jumps over the lazy dog again and again';
    const lines = layoutText(text, style, 200);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.map((l) => l.text).join('')).toBe(text);
    for (const l of lines) expect(l.width).toBeLessThanOrEqual(200);
    for (const l of lines.slice(1)) expect(text[l.start - 1]).toBe(' ');
  });
  it('honours hard line breaks', () => {
    const lines = layoutText('one\ntwo\n', style, 500);
    expect(lines.map((l) => l.text)).toEqual(['one', 'two', '']);
  });
  it('breaks a word longer than the line between characters', () => {
    const lines = layoutText('a'.repeat(100), style, 200);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(l.width).toBeLessThanOrEqual(200 + 0.001);
  });
});

describe('caret', () => {
  it('sits at the end of the text', () => {
    const lines = layoutText('Hello', style, 500);
    expect(caretInLines(lines, 5, style)).toEqual({ line: 0, x: textWidth('Hello', style) });
  });
  it('moves to the start of the next line at a soft wrap', () => {
    const text = 'aaaa bbbb cccc dddd';
    const lines = layoutText(text, style, textWidth('aaaa bbbb', style) + 1);
    expect(lines.length).toBe(2);
    expect(caretInLines(lines, lines[1].start, style)).toEqual({ line: 1, x: 0 });
  });
  it('follows typed text onto a second line, and the box scrolls past its visible lines', () => {
    const box = { w: 200, h: 56 }; // two lines visible
    const one = textBoxView('short', style, box);
    expect(one.caret.y).toBeCloseTo((28 - 23) / 2, 5);
    const two = textBoxView('this text is long enough to wrap', style, box);
    expect(two.lines.length).toBe(2);
    expect(two.caret.y).toBeGreaterThan(28);
    expect(two.scrollY).toBe(0);
    const three = textBoxView('this text is long enough to wrap onto a third line too', style, box);
    expect(three.lines.length).toBeGreaterThanOrEqual(3);
    expect(three.scrollY).toBe((three.lines.length - 2) * 28);
    // Caret stays inside the box.
    expect(three.caret.y + three.caret.height).toBeLessThanOrEqual(56);
  });
});

describe('masked text', () => {
  const masked: TextStyle = { ...style, mask: true, wrap: false };
  it('draws one dot per character and puts the caret after the dots', () => {
    const view = textBoxView('hunter2', masked, { w: 400, h: 28 });
    expect(view.lines[0].text).toBe('\u2022'.repeat(7));
    expect(view.caret.x).toBeCloseTo(textWidth('\u2022'.repeat(7), style), 6);
    expect(view.caret.x).not.toBeCloseTo(textWidth('hunter2', style), 1);
  });
  it('maps a caret index inside the text', () => {
    expect(textBoxView('abcd', masked, { w: 400, h: 28 }, 2).caret.x).toBeCloseTo(textWidth('\u2022\u2022', style), 6);
  });
});
