import type { GestureContext, SceneState, TargetRect } from '../types';

/** Helpers for gesture unit tests. */
export const blankState = (over: Partial<SceneState> = {}): SceneState => ({
  cursor: { x: 0, y: 0, visible: true, pressed: false, press: 0, kind: 'arrow' },
  camera: { zoom: 1, centreX: 960, centreY: 540 },
  app: { inputs: {}, messages: [], scroll: {} },
  effects: [],
  ...over,
});

export const gestureCtx = <P>(
  props: P,
  over: Partial<GestureContext<P>> & { targets?: TargetRect[] } = {},
): GestureContext<P> => {
  const { targets = [], ...rest } = over;
  return {
    progress: 0,
    frame: 0,
    fps: 30,
    durationFrames: 30,
    props,
    prev: blankState(),
    seed: 'test',
    targetByName: (name) => targets.find((t) => t.name === name),
    startFrame: 0,
    ...rest,
  };
};
