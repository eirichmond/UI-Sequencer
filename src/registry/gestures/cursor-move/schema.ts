import { z } from 'zod';

export const cursorMoveSchema = z.object({
  /** Used when the action has no target. */
  x: z.number().meta({ title: 'X (when no target)' }),
  y: z.number().meta({ title: 'Y (when no target)' }),
  /** Where inside the target to land, 0..1 of its width and height. */
  anchorX: z.number().min(0).max(1).meta({ title: 'Land at, across the target' }),
  anchorY: z.number().min(0).max(1).meta({ title: 'Land at, down the target' }),
  easing: z.enum(['ease-in-out', 'ease-out', 'linear']).meta({ title: 'Easing' }),
  /** How much the path bows, as a share of the distance. 0 is a straight line. */
  arc: z.number().min(0).max(0.4).meta({ title: 'Arc' }),
  cursorOnArrive: z.enum(['auto', 'arrow', 'pointer', 'text']).meta({ title: 'Cursor on arrival' }),
});
export type CursorMoveProps = z.infer<typeof cursorMoveSchema>;
