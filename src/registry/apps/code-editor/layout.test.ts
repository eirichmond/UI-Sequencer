import { describe, expect, it } from 'vitest';
import editor from './index';
import { codeEditorLayout } from './layout';
import type { CodeEditorProps } from './schema';

describe('code editor layout', () => {
  const layout = codeEditorLayout(editor.defaultProps as CodeEditorProps);
  it('places the terminal below the editor inside the window', () => {
    const { editor: ed, terminal } = layout.targets;
    expect(terminal.y).toBeGreaterThan(ed.y + ed.h - 1);
    expect(terminal.y + terminal.h).toBeLessThanOrEqual(layout.window.y + layout.window.h);
  });
  it('names the app in the menu bar and the file in the title', () => {
    expect(layout.appName).toBe('Lathe');
    expect(layout.title).toContain('social-scheduler.php');
  });
});
