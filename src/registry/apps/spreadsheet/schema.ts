import { z } from 'zod';

export const spreadsheetSchema = z.object({
  appName: z.string().meta({ title: 'App name' }),
  fileName: z.string().meta({ title: 'File name' }),
  sheetName: z.string().meta({ title: 'Sheet tab name' }),
  boldFirstRow: z.boolean().meta({ title: 'Bold first row (headers)' }),
  cells: z
    .array(
      z.object({
        cell: z.string().regex(/^[A-K]([1-9]|1\d|20)$/, 'A cell from A1 to K20').meta({ title: 'Cell (e.g. B3)' }),
        value: z.string().meta({ title: 'Value or formula (e.g. =SUM(B2:B4))' }),
      }),
    )
    .meta({ title: 'Cells already filled in' }),
});
export type SpreadsheetProps = z.infer<typeof spreadsheetSchema>;
