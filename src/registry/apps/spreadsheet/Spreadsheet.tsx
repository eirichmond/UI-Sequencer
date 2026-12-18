import React from 'react';
import type { AppRenderProps } from '../../types';
import { toLocal } from '../layout';
import { TypedText } from '../TypedText';
import { textCss } from '../../../text/layout';
import { colIndex, colName, evaluateSheet, formatValue, parseRef } from './formula';
import type { SpreadsheetProps } from './schema';
import {
  CELL_PAD,
  CELL_TEXT,
  COL_HEAD_H,
  COL_W,
  COLS,
  FORMULA_H,
  FORMULA_TEXT,
  NAME_BOX_W,
  ROW_H,
  ROW_HEAD_W,
  ROWS,
  TABS_H,
  TOOLBAR_H,
  cellName,
  colX,
  rawCells,
  selectedCell,
} from './layout';
import { PALETTES } from './styles';

const TOOLS = ['↶', '↷', '|', '£', '%', '.0', '|', 'Inter', '11', '|', 'B', 'I', 'S', 'A', '|', '⊞', '≡'];

export const Spreadsheet: React.FC<AppRenderProps<SpreadsheetProps>> = ({ props, style, state, layout }) => {
  const p = PALETTES[style] ?? PALETTES.light;
  const raw = rawCells(state);
  const values = evaluateSheet(raw);
  const sel = selectedCell(state);
  const selPos = parseRef(sel)!;
  const editing = state.focused?.startsWith('cell:') ? state.focused.slice(5) : null;
  const gridTop = TOOLBAR_H + FORMULA_H;
  const gridW = colX(COLS);
  const barFocused = state.focused === 'formulaBar';
  const barText = barFocused ? (state.inputs.formulaBar ?? '') : (raw[sel] ?? '');

  return (
    <div style={{ position: 'absolute', inset: 0, background: p.bg, color: p.text }}>
      {/* Toolbar */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: TOOLBAR_H, background: p.chrome, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', gap: 6, padding: '0 14px' }}>
        {TOOLS.map((tl, i) =>
          tl === '|' ? (
            <div key={i} style={{ width: 1, height: 22, background: p.border, margin: '0 6px' }} />
          ) : (
            <div key={i} style={{ minWidth: 28, height: 28, padding: '0 6px', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: tl === 'B' ? 700 : 500, color: p.headerText, fontStyle: tl === 'I' ? 'italic' : undefined }}>
              {tl}
            </div>
          ),
        )}
      </div>

      {/* Formula bar */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: TOOLBAR_H, height: FORMULA_H, borderBottom: `1px solid ${p.border}`, display: 'flex', alignItems: 'center' }}>
        <div style={{ width: NAME_BOX_W, height: '100%', borderRight: `1px solid ${p.border}`, display: 'flex', alignItems: 'center', paddingLeft: 14, fontSize: 14, fontWeight: 500 }}>{sel}</div>
        <div style={{ width: 52, textAlign: 'center', fontSize: 15, fontStyle: 'italic', color: p.muted }}>fx</div>
      </div>
      <div style={{ ...toLocal(layout, layout.targets.formulaBar), overflow: 'hidden' }}>
        <TypedText text={barText} style={FORMULA_TEXT} box={layout.targets.formulaBar} colour={p.text} />
      </div>

      {/* Column headers */}
      <div style={{ position: 'absolute', left: 0, top: gridTop, width: ROW_HEAD_W, height: COL_HEAD_H, background: p.header, borderRight: `1px solid ${p.border}`, borderBottom: `1px solid ${p.border}` }} />
      {Array.from({ length: COLS }, (_, c) => (
        <div
          key={c}
          style={{
            position: 'absolute',
            left: colX(c),
            top: gridTop,
            width: COL_W(c),
            height: COL_HEAD_H,
            background: c === selPos.col ? p.headerActive : p.header,
            borderRight: `1px solid ${p.border}`,
            borderBottom: `1px solid ${p.border}`,
            fontSize: 13,
            color: p.headerText,
            fontWeight: c === selPos.col ? 600 : 400,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {colName(c)}
        </div>
      ))}

      {/* Rows */}
      {Array.from({ length: ROWS }, (_, r) => {
        const y = gridTop + COL_HEAD_H + r * ROW_H;
        const active = r + 1 === selPos.row;
        return (
          <React.Fragment key={r}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: y,
                width: ROW_HEAD_W,
                height: ROW_H,
                background: active ? p.headerActive : p.header,
                borderRight: `1px solid ${p.border}`,
                borderBottom: `1px solid ${p.grid}`,
                fontSize: 13,
                fontWeight: active ? 600 : 400,
                color: p.headerText,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {r + 1}
            </div>
            <div style={{ position: 'absolute', left: ROW_HEAD_W, top: y + ROW_H - 1, width: gridW - ROW_HEAD_W, height: 1, background: p.grid }} />
          </React.Fragment>
        );
      })}
      {Array.from({ length: COLS }, (_, c) => (
        <div key={c} style={{ position: 'absolute', left: colX(c + 1) - 1, top: gridTop + COL_HEAD_H, width: 1, height: ROWS * ROW_H, background: p.grid }} />
      ))}

      {/* Cell contents */}
      {Object.entries(values).map(([ref, v]) => {
        if (ref === editing || v === '') return null;
        const pos = parseRef(ref);
        if (!pos || pos.col >= COLS || pos.row > ROWS) return null;
        const text = formatValue(v);
        const numeric = typeof v === 'number';
        const bold = props.boldFirstRow && pos.row === 1;
        return (
          <div
            key={ref}
            style={{
              ...textCss({ ...CELL_TEXT, fontWeight: bold ? 600 : 400 }),
              position: 'absolute',
              left: colX(pos.col) + CELL_PAD,
              width: COL_W(pos.col) - CELL_PAD * 2,
              top: gridTop + COL_HEAD_H + (pos.row - 1) * ROW_H + (ROW_H - CELL_TEXT.lineHeight) / 2,
              textAlign: numeric ? 'right' : 'left',
              overflow: 'hidden',
              color: String(v).startsWith('#') ? '#d93025' : p.text,
            }}
          >
            {text}
          </div>
        );
      })}
      {editing ? (
        <div style={{ ...toLocal(layout, layout.targets[cellName(editing)]), overflow: 'hidden' }}>
          <TypedText text={raw[editing] ?? ''} style={CELL_TEXT} box={layout.targets[cellName(editing)]} colour={p.text} />
        </div>
      ) : null}

      {/* Selection */}
      <div
        style={{
          position: 'absolute',
          left: colX(colIndex(sel[0])) - 1,
          top: gridTop + COL_HEAD_H + (selPos.row - 1) * ROW_H - 1,
          width: COL_W(selPos.col) + 1,
          height: ROW_H + 1,
          border: `2px solid ${p.accent}`,
          background: editing ? undefined : p.selectFill,
          boxShadow: editing ? '0 2px 8px rgba(0,0,0,0.15)' : undefined,
        }}
      >
        {editing ? null : <div style={{ position: 'absolute', right: -4, bottom: -4, width: 7, height: 7, background: p.accent, border: `1px solid ${p.bg}` }} />}
      </div>

      {/* Sheet tabs */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: TABS_H, background: p.chrome, borderTop: `1px solid ${p.border}`, display: 'flex', alignItems: 'stretch', paddingLeft: ROW_HEAD_W }}>
        <div style={{ padding: '0 18px', display: 'flex', alignItems: 'center', fontSize: 13, fontWeight: 600, background: p.tab, color: p.accent, borderLeft: `1px solid ${p.border}`, borderRight: `1px solid ${p.border}` }}>{props.sheetName}</div>
        <div style={{ padding: '0 14px', display: 'flex', alignItems: 'center', fontSize: 18, color: p.muted }}>+</div>
      </div>
    </div>
  );
};
