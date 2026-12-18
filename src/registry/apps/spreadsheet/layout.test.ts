import { describe, expect, it } from 'vitest';
import { rawCells, selectedCell, spreadsheetLayout, SHEET_TARGETS } from './layout';
import sheet from './index';
import { emptyAppState } from '../../types';
import type { SpreadsheetProps } from './schema';

describe('spreadsheet selection', () => {
  it('defaults to A1, then follows clicks and focus', () => {
    expect(selectedCell(emptyAppState())).toBe('A1');
    expect(selectedCell({ ...emptyAppState(), clicked: ['cell:B2', 'formulaBar', 'cell:C4'] })).toBe('C4');
    expect(selectedCell({ ...emptyAppState(), clicked: ['cell:B2'], focused: 'cell:D9' })).toBe('D9');
  });

  it('applies formula bar typing to the selected cell', () => {
    const state = { ...emptyAppState(), inputs: { 'cell:B2': '5', formulaBar: '=B2*2' }, clicked: ['cell:B3', 'formulaBar'], focused: 'formulaBar' };
    expect(rawCells(state)).toEqual({ B2: '5', B3: '=B2*2' });
  });

  it('has a rect for every target', () => {
    const layout = spreadsheetLayout(sheet.defaultProps as SpreadsheetProps);
    for (const t of SHEET_TARGETS) expect(layout.targets[t.name], t.name).toBeDefined();
    expect(layout.appName).toBe('Tabulate');
  });
});
