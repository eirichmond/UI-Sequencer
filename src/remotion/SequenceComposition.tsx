import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { Desktop } from '../scene/Desktop';
import { Window } from '../scene/Window';
import { Cursor, Effects } from '../scene/Cursor';
import { DEFAULT_WINDOW_RECT } from '../scene/ui';
import type { SequenceRenderProps } from '../lib/resolve';
import { sceneContext, stateAtFrame } from '../engine/state';

/**
 * Renders ONE sequence (one exported clip). Takes only its own data plus its
 * resolved starting state, so it renders identically on its own or inside
 * the All Sequences preview. Pure function of the current frame.
 */
export const SequenceComposition: React.FC<SequenceRenderProps> = ({ scene, sequence, start }) => {
  const frame = useCurrentFrame();
  const ctx = useMemo(() => sceneContext(sequence, scene.fps), [sequence, scene.fps]);
  const state = stateAtFrame(ctx, start, frame);
  const { app, layout } = ctx;
  const dark = sequence.appStyle === 'dark';

  return (
    <Desktop
      wallpaper={scene.wallpaper}
      clockTime={scene.clockTime}
      appLabel={app && layout ? layout.title : 'Finder'}
      overlay={
        <>
          <Effects effects={state.effects} />
          <Cursor cursor={state.cursor} />
        </>
      }
    >
      {app && layout ? (
        <Window rect={layout.window} title={layout.title} dark={dark}>
          <app.Component props={ctx.appProps} style={sequence.appStyle} state={state.app} layout={layout} />
        </Window>
      ) : (
        <Window rect={DEFAULT_WINDOW_RECT} title={sequence.name} dark={dark}>
          <div style={{ padding: 40, fontSize: 20, color: '#b91c1c' }}>Unknown app “{sequence.appId}”</div>
        </Window>
      )}
    </Desktop>
  );
};
