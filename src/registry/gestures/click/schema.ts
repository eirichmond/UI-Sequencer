import { z } from 'zod';

export const clickSchema = z.object({
  ripple: z.boolean().meta({ title: 'Show ripple' }),
  /** Show the target's pressed state (buttons). */
  pressTarget: z.boolean().meta({ title: 'Press the target button' }),
  /** Focus the target (text inputs get a focus ring and, later, a caret). */
  focusTarget: z.boolean().meta({ title: 'Focus the target' }),
  /** When the button goes down and comes up, as shares of the action. */
  pressAt: z.number().min(0).max(1).meta({ title: 'Press at (share of the action)' }),
  releaseAt: z.number().min(0).max(1).meta({ title: 'Release at (share of the action)' }),
});
export type ClickProps = z.infer<typeof clickSchema>;
