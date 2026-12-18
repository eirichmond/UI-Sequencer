import { z } from 'zod';

export const scrollSchema = z.object({
  toPercent: z
    .number()
    .min(0)
    .max(100)
    .meta({ title: 'Scroll to (% of the way down)' }),
  easing: z.enum(['ease-in-out', 'ease-out', 'linear']).meta({ title: 'Easing' }),
});
export type ScrollProps = z.infer<typeof scrollSchema>;
