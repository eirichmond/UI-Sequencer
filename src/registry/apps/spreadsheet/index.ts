import { defineApp } from '../../types';
import { spreadsheetSchema, type SpreadsheetProps } from './schema';
import { SHEET_TARGETS, cellName, spreadsheetLayout } from './layout';
import { Spreadsheet } from './Spreadsheet';
import { PALETTES } from './styles';

export default defineApp<SpreadsheetProps>({
  id: 'spreadsheet',
  label: 'Spreadsheet',
  modes: ['perfect'],
  styles: [
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
  ],
  schema: spreadsheetSchema,
  defaultProps: {
    appName: 'Tabulate',
    fileName: 'Channel stats.sheet',
    sheetName: 'Views',
    boldFirstRow: true,
    cells: [
      { cell: 'A1', value: 'Video' },
      { cell: 'B1', value: 'Views' },
      { cell: 'C1', value: 'Watch hours' },
      { cell: 'D1', value: 'Subscribers' },
      { cell: 'A2', value: 'Block themes in 10 minutes' },
      { cell: 'B2', value: '12480' },
      { cell: 'C2', value: '940' },
      { cell: 'D2', value: '312' },
      { cell: 'A3', value: 'Theme.json explained' },
      { cell: 'B3', value: '9120' },
      { cell: 'C3', value: '702' },
      { cell: 'D3', value: '188' },
      { cell: 'A4', value: 'Interactivity API' },
      { cell: 'B4', value: '7655' },
      { cell: 'C4', value: '611' },
      { cell: 'D4', value: '149' },
      { cell: 'A5', value: 'Total' },
    ],
  },
  targets: SHEET_TARGETS,
  layout: spreadsheetLayout,
  // Cells start with their values, so typing in "append" mode adds to them.
  initialState: (props) => ({ inputs: Object.fromEntries(props.cells.map((c) => [cellName(c.cell), c.value])) }),
  caretColour: (style) => PALETTES[style]?.text ?? PALETTES.light.text,
  Component: Spreadsheet,
});
