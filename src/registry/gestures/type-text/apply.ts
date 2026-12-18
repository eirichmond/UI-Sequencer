import type { GestureContext, SceneState } from '../../types';
import { caretFor } from '../../../text/caret';
import type { TypeTextProps } from './schema';
import { buildSchedule, keystrokeAt } from './schedule';

// The schedule only depends on props and seed, so cache it between frames.
const cache = new Map<string, ReturnType<typeof buildSchedule>>();
export const scheduleFor = (props: TypeTextProps, seed: string) => {
  const key = `${seed}\u0000${JSON.stringify(props)}`;
  let s = cache.get(key);
  if (!s) {
    s = buildSchedule(props, seed);
    if (cache.size > 200) cache.clear();
    cache.set(key, s);
  }
  return s;
};

export const applyTypeText = (ctx: GestureContext<TypeTextProps>): SceneState => {
  const { progress, props, target, prev, fps, durationFrames, startFrame, seed } = ctx;
  if (!target) return prev;
  const { keys } = scheduleFor(props, seed);
  // Seconds since this action started. Typing runs at its own speed; if the
  // action is longer, the text is complete early and the caret blinks.
  const elapsed = progress >= 1 ? Infinity : (progress * durationFrames) / fps;
  const k = keystrokeAt(keys, elapsed);
  const typed = k < 0 ? '' : keys[k].text;
  const base = props.mode === 'replace' ? '' : (prev.app.inputs[target.name] ?? '');
  const text = base + typed;
  const since = k < 0 ? startFrame : startFrame + Math.round(keys[k].t * fps);

  return {
    ...prev,
    app: { ...prev.app, focused: target.name, inputs: { ...prev.app.inputs, [target.name]: text } },
    caret: caretFor(target, text, since) ?? prev.caret,
  };
};
