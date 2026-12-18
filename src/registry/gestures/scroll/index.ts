import { defineGesture } from '../../types';
import { scrollSchema, type ScrollProps } from './schema';
import { applyScroll } from './apply';

export default defineGesture<ScrollProps>({
  id: 'scroll',
  label: 'Scroll',
  schema: scrollSchema,
  defaultProps: { toPercent: 100, easing: 'ease-in-out' },
  needsTarget: true,
  allowedTargetKinds: ['scrollable'],
  minDurationSec: () => 0.3,
  apply: applyScroll,
});
