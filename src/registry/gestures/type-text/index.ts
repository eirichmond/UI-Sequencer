import { defineGesture } from '../../types';
import { typeTextSchema, type TypeTextProps } from './schema';
import { applyTypeText, scheduleFor } from './apply';

export default defineGesture<TypeTextProps>({
  id: 'type-text',
  label: 'Type text',
  schema: typeTextSchema,
  defaultProps: {
    text: 'Hello',
    cps: 18,
    jitter: 0.35,
    punctuationPause: 2.5,
    typos: false,
    typoChance: 0.04,
    mode: 'append',
  },
  needsTarget: true,
  allowedTargetKinds: ['text-input'],
  // Exact: the same seeded schedule apply() uses, plus a beat after the last key.
  minDurationSec: (p, seed) => scheduleFor(p, seed).endSec + 0.15,
  apply: applyTypeText,
});
