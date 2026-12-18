import type { GestureContext, SceneState } from '../../types';
import { ease } from '../../../lib/easing';
import type { ScrollProps } from './schema';

/** Scrolls a scrollable target from where it is to a position. Absolute, so
 *  scrolling back up is just another scroll to 0%. */
export const applyScroll = ({ progress, props, target, prev }: GestureContext<ScrollProps>): SceneState => {
  if (!target || target.kind !== 'scrollable' || !target.scrollMax) return prev;
  const from = prev.app.scroll[target.name] ?? 0;
  const to = (target.scrollMax * props.toPercent) / 100;
  const at = from + (to - from) * ease(props.easing, progress);
  return { ...prev, app: { ...prev.app, scroll: { ...prev.app.scroll, [target.name]: at } } };
};
