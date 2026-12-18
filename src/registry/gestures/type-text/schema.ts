import { z } from 'zod';

export const typeTextSchema = z.object({
  text: z.string().meta({ title: 'Text to type', multiline: true }),
  cps: z.number().min(1).max(60).meta({ title: 'Characters per second' }),
  /** How uneven the typing rhythm is. 0 is a metronome. */
  jitter: z.number().min(0).max(1).meta({ title: 'Rhythm jitter' }),
  /** Extra pause after punctuation and new lines, as a multiple of a keystroke. */
  punctuationPause: z.number().min(1).max(6).meta({ title: 'Pause after punctuation (x keystroke)' }),
  typos: z.boolean().meta({ title: 'Occasional typo and backspace' }),
  typoChance: z.number().min(0).max(0.2).meta({ title: 'Typo chance per letter' }),
  mode: z.enum(['append', 'replace']).meta({ title: 'Existing text' }),
});
export type TypeTextProps = z.infer<typeof typeTextSchema>;
