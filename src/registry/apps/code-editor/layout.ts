import { DEFAULT_WINDOW_RECT } from '../../../scene/ui';
import type { AppLayout } from '../../types';
import { textWidth, type TextStyle } from '../../../text/layout';
import { contentRect } from '../layout';
import type { CodeEditorProps } from './schema';

/** Static layout, desktop coordinates. The component draws from these numbers. */
export const ACTIVITY_W = 56;
export const TREE_W = 250;
export const TABS_H = 42;
export const GUTTER_W = 64;
export const TERMINAL_H = 230;
export const TERMINAL_HEAD = 36;
export const STATUS_H = 28;
export const CODE_PAD = { top: 12, left: 14 };
export const TERM_PAD = { left: 16, bottom: 12 };

export const CODE_TEXT: TextStyle = { fontSize: 17, fontWeight: 400, lineHeight: 27, font: 'mono', wrap: false };
export const TERM_TEXT: TextStyle = { fontSize: 15, fontWeight: 400, lineHeight: 23, font: 'mono', wrap: false };

export const codeEditorLayout = (props: CodeEditorProps): AppLayout => {
  const window = DEFAULT_WINDOW_RECT;
  const c = contentRect(window);
  const mainX = c.x + ACTIVITY_W + TREE_W;
  const mainW = c.w - ACTIVITY_W - TREE_W;
  const editorTop = c.y + TABS_H;
  const termTop = c.y + c.h - STATUS_H - TERMINAL_H;
  const promptW = textWidth(`${props.terminalPrompt} `, TERM_TEXT);
  // The terminal's input line is pinned to the bottom; history scrolls up above it.
  const termLineY = termTop + TERMINAL_H - TERM_PAD.bottom - TERM_TEXT.lineHeight;
  return {
    window,
    title: `${props.activeFile.split('/').pop()} - ${props.projectName}`,
    appName: props.appName,
    targets: {
      editor: {
        x: mainX + GUTTER_W + CODE_PAD.left,
        y: editorTop + CODE_PAD.top,
        w: mainW - GUTTER_W - CODE_PAD.left * 2,
        h: termTop - editorTop - CODE_PAD.top,
      },
      terminal: {
        x: mainX + TERM_PAD.left + promptW,
        y: termLineY,
        w: mainW - TERM_PAD.left * 2 - promptW,
        h: TERM_TEXT.lineHeight,
      },
      terminalPanel: { x: mainX, y: termTop, w: mainW, h: TERMINAL_H },
      fileTree: { x: c.x + ACTIVITY_W, y: c.y, w: TREE_W, h: c.h - STATUS_H },
    },
    textStyles: { editor: CODE_TEXT, terminal: TERM_TEXT },
  };
};
