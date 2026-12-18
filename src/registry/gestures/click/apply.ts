import { interpolate } from 'remotion';
import type { GestureContext, SceneState } from '../../types';
import type { ClickProps } from './schema';
import { caretFor } from '../../../text/caret';

export const applyClick = ({ progress, props, target, prev, frame, startFrame, durationFrames }: GestureContext<ClickProps>): SceneState => {
  const { pressAt, releaseAt } = props;
  const release = Math.max(pressAt + 0.01, releaseAt);
  // Press eases down over a short ramp, holds, then releases.
  const ramp = Math.min(0.12, (release - pressAt) / 2);
  const press =
    progress < pressAt
      ? 0
      : progress < pressAt + ramp
        ? interpolate(progress, [pressAt, pressAt + ramp], [0, 1])
        : progress < release
          ? 1
          : interpolate(progress, [release, Math.min(1, release + ramp)], [1, 0], { extrapolateRight: 'clamp' });
  const isDown = progress >= pressAt && progress < release;
  const clicked = progress >= pressAt;

  const app = { ...prev.app };
  if (target && props.pressTarget && target.kind === 'button') app.pressed = isDown ? target.name : undefined;
  if (target && clicked) app.clicked = [...(prev.app.clicked ?? []).filter((n) => n !== target.name), target.name];
  let caret = prev.caret;
  if (target && props.focusTarget && clicked && target.kind !== 'button') {
    app.focused = target.name;
    // Focusing a text input puts the caret at the end of its text.
    if (target.kind === 'text-input') {
      const since = startFrame + Math.round(pressAt * durationFrames);
      caret = caretFor(target, app.inputs[target.name] ?? '', Math.min(frame, since));
    }
  }

  const effects = [...prev.effects];
  if (props.ripple && clicked) {
    const rp = Math.min(1, (progress - pressAt) / Math.max(0.01, 1 - pressAt));
    if (rp < 1) effects.push({ kind: 'ripple', x: prev.cursor.x, y: prev.cursor.y, progress: rp });
  }

  return {
    ...prev,
    cursor: { ...prev.cursor, pressed: isDown, press: Math.max(0, Math.min(1, press)) },
    app,
    caret,
    effects,
  };
};
