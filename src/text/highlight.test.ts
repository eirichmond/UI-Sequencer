import { describe, expect, it } from 'vitest';
import { highlightLines } from './highlight';

describe('render-time highlighting', () => {
  it('tokenises each line and keeps every character', () => {
    const code = "<?php\nadd_action( 'init', 'my_setup' );\n";
    const lines = highlightLines(code, 'php', false);
    expect(lines.map((l) => l.map((t) => t.content).join(''))).toEqual(code.split('\n'));
    const fn = lines[1].find((t) => t.content === 'add_action');
    expect(fn?.color).toMatch(/^#/);
    expect(lines[1].find((t) => t.content.includes("'init'"))?.color).not.toBe(fn?.color);
  });
  it('is cached and the same every time', () => {
    expect(highlightLines('const a = 1;', 'javascript', true)).toBe(highlightLines('const a = 1;', 'javascript', true));
  });
});
