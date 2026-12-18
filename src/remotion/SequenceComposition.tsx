import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Desktop } from '../scene/Desktop';
import { Window } from '../scene/Window';
import { Caret, caretVisible, Cursor, Effects } from '../scene/Cursor';
import { DEFAULT_WINDOW_RECT } from '../scene/ui';
import type { SequenceRenderProps } from '../lib/resolve';
import { sceneContext, stateAtFrame } from '../engine/state';
import { cameraTransform } from '../camera/camera';
import { DESKTOP_HEIGHT, DESKTOP_WIDTH } from '../schema/project';

/**
 * Renders ONE sequence (one exported clip). Takes only its own data plus its
 * resolved starting state, so it renders identically on its own or inside
 * the All Sequences preview. Pure function of the current frame.
 */
export const SequenceComposition: React.FC<SequenceRenderProps> = ({ scene, sequence, start, screenshotApp }) => {
  const frame = useCurrentFrame();
  const ctx = useMemo(() => sceneContext(sequence, scene.fps, screenshotApp), [sequence, scene.fps, screenshotApp]);
  const state = stateAtFrame(ctx, start, frame);
  const { app, layout } = ctx;
  const dark = sequence.appStyle === 'dark';
  const t = ctx.timeline;
  const inHandle = frame < t.inFrames || frame >= t.inFrames + t.actionFrames;
  const caret =
    state.caret && state.app.focused === state.caret.target && !app?.caretHidden?.(ctx.appProps, state.app, state.caret.target)
      ? state.caret
      : undefined;

  const desktop = (
    <Desktop
      wallpaper={scene.wallpaper}
      clockTime={scene.clockTime}
      appLabel={app && layout ? (layout.appName ?? layout.title) : 'Finder'}
      overlay={
        <>
          {caret ? (
            <Caret
              caret={caret}
              colour={app?.caretColour?.(sequence.appStyle, caret.target) ?? '#3b82f6'}
              visible={caretVisible({
                frame,
                since: caret.since,
                fps: scene.fps,
                inHandle,
                blinkInHandles: scene.blinkCaretInHandles,
              })}
            />
          ) : null}
          <Effects effects={state.effects} />
          <Cursor cursor={state.cursor} />
        </>
      }
    >
      {app && layout ? (
        <Window rect={layout.window} title={layout.title} dark={dark} frameless={layout.frameless}>
          <app.Component props={ctx.appProps} style={sequence.appStyle} state={state.app} layout={layout} />
        </Window>
      ) : (
        <Window rect={DEFAULT_WINDOW_RECT} title={sequence.name} dark={dark}>
          <div style={{ padding: 40, fontSize: 20, color: '#b91c1c' }}>Unknown app “{sequence.appId}”</div>
        </Window>
      )}
    </Desktop>
  );

  return (
    // Camera layer: wallpaper, menu bar, dock, window and cursor all scale
    // together. A plain 2D transform with no will-change, so Chrome rasters
    // text at the zoomed size and it stays sharp.
    <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: DESKTOP_WIDTH,
          height: DESKTOP_HEIGHT,
          transformOrigin: '0 0',
          transform: cameraTransform(state.camera),
        }}
      >
        {desktop}
      </div>
    </AbsoluteFill>
  );
};
