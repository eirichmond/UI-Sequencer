import { defineGesture } from '../../types';
import { clickSchema, type ClickProps } from './schema';
import { applyClick } from './apply';

export default defineGesture<ClickProps>({
  id: 'click',
  label: 'Click',
  schema: clickSchema,
  defaultProps: { ripple: true, pressTarget: true, focusTarget: true, pressAt: 0.15, releaseAt: 0.45 },
  needsTarget: false,
  minDurationSec: () => 0.25,
  apply: applyClick,
});
