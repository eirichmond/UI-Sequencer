import { describe, expect, it } from 'vitest';
import { evaluateSheet, formatValue } from './formula';

describe('spreadsheet formulas', () => {
  const sheet = evaluateSheet({
    A1: 'Month',
    B1: 'Views',
    B2: '1200',
    B3: '1,800',
    B4: '2400',
    B5: '=SUM(B2:B4)',
    B6: '=AVERAGE(B2:B4)',
    C2: '=B2*2+(B3-B2)/2',
    C3: '=ROUND(B6/7, 1)',
    D1: '=D2',
    D2: '=D1',
    E1: '=B2/0',
    E2: '=SUM(',
    E3: '=MAX(B2:B4)-MIN(B2:B4)',
    E4: '=COUNT(A1:B4)',
  });
  it('calculates', () => {
    expect(sheet.B5).toBe(5400);
    expect(sheet.B6).toBe(1800);
    expect(sheet.C2).toBe(2700);
    expect(sheet.C3).toBe(257.1);
    expect(sheet.E3).toBe(1200);
    expect(sheet.E4).toBe(3);
    expect(sheet.A1).toBe('Month');
  });
  it('shows errors instead of throwing', () => {
    expect(sheet.D1).toBe('#REF');
    expect(sheet.E1).toBe('#DIV/0');
    expect(sheet.E2).toBe('#ERR');
  });
  it('formats numbers', () => {
    expect(formatValue(5400)).toBe('5,400');
    expect(formatValue(1234.5)).toBe('1,234.50');
    expect(formatValue('Total')).toBe('Total');
  });
});
