import { DEFAULT_WINDOW_RECT } from '../../../scene/ui';
import type { AppLayout, AppState, Rect, TargetDef } from '../../types';
import type { TextStyle } from '../../../text/layout';
import { contentRect } from '../layout';
import { colName } from './formula';
import type { SpreadsheetProps } from './schema';

export const COLS = 11; // A to K
export const ROWS = 20;
export const TOOLBAR_H = 46;
export const FORMULA_H = 40;
export const COL_HEAD_H = 28;
export const ROW_HEAD_W = 48;
export const ROW_H = 30;
export const TABS_H = 34;
export const NAME_BOX_W = 92;
export const COL_W = (c: number) => (c === 0 ? 180 : 120);
export const CELL_PAD = 8;
export const CELL_TEXT: TextStyle = { fontSize: 15, fontWeight: 400, lineHeight: 20, wrap: false };
export const FORMULA_TEXT: TextStyle = { fontSize: 15, fontWeight: 400, lineHeight: 22, wrap: false };

export const cellName = (ref: string) => `cell:${ref}`;
export const CELL_REFS = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, c) => `${colName(c)}${r + 1}`)).flat();

/** Every cell is a target, addressed like "cell:B3", plus the formula bar. */
export const SHEET_TARGETS: TargetDef[] = [
  { name: 'formulaBar', kind: 'text-input', label: 'Formula bar' },
  ...CELL_REFS.map((ref) => ({ name: cellName(ref), kind: 'text-input' as const, label: ref })),
];

export const colX = (c: number) => ROW_HEAD_W + Array.from({ length: c }, (_, i) => COL_W(i)).reduce((a, b) => a + b, 0);

export const spreadsheetLayout = (props: SpreadsheetProps): AppLayout => {
  const window = DEFAULT_WINDOW_RECT;
  const c = contentRect(window);
  const gridTop = c.y + TOOLBAR_H + FORMULA_H + COL_HEAD_H;
  const targets: Record<string, Rect> = {
    formulaBar: { x: c.x + NAME_BOX_W + 52, y: c.y + TOOLBAR_H + (FORMULA_H - FORMULA_TEXT.lineHeight) / 2, w: c.w - NAME_BOX_W - 68, h: FORMULA_TEXT.lineHeight },
  };
  const textStyles: Record<string, TextStyle> = { formulaBar: FORMULA_TEXT };
  for (let r = 0; r < ROWS; r++) {
    for (let col = 0; col < COLS; col++) {
      const name = cellName(`${colName(col)}${r + 1}`);
      // The cell's text area: inside the padding, vertically centred.
      targets[name] = {
        x: c.x + colX(col) + CELL_PAD,
        y: gridTop + r * ROW_H + (ROW_H - CELL_TEXT.lineHeight) / 2,
        w: COL_W(col) - CELL_PAD * 2,
        h: CELL_TEXT.lineHeight,
      };
      textStyles[name] = CELL_TEXT;
    }
  }
  return { window, title: `${props.fileName} - ${props.appName}`, appName: props.appName, targets, textStyles };
};

/** The selected cell: the one being edited, else the last clicked, else A1. */
export const selectedCell = (state: AppState): string => {
  if (state.focused?.startsWith('cell:')) return state.focused.slice(5);
  const last = [...(state.clicked ?? [])].reverse().find((n) => n.startsWith('cell:'));
  return last ? last.slice(5) : 'A1';
};

/** What's in every cell right now: typed values over the starting ones. */
export const rawCells = (state: AppState): Record<string, string> => {
  const raw: Record<string, string> = {};
  for (const [k, v] of Object.entries(state.inputs)) if (k.startsWith('cell:')) raw[k.slice(5)] = v;
  if (state.focused === 'formulaBar' && state.inputs.formulaBar) raw[selectedCell(state)] = state.inputs.formulaBar;
  return raw;
};
