import React from 'react';
import { useCurrentFrame } from 'remotion';
import { Desktop } from '../scene/Desktop';
import { Window } from '../scene/Window';
import { DEFAULT_WINDOW_RECT } from '../scene/ui';
import type { SequenceRenderProps } from '../lib/resolve';
import { sequenceFrames } from '../lib/timing';

/**
 * Renders ONE sequence (one exported clip). Takes only its own data plus its
 * resolved starting state, so it renders identically on its own or inside
 * the All Sequences preview. Pure function of the current frame.
 */
export const SequenceComposition: React.FC<SequenceRenderProps> = ({ scene, sequence }) => {
  const frame = useCurrentFrame();
  const f = sequenceFrames(sequence, scene.fps);
  const dark = sequence.appStyle === 'dark';

  // Phase 1 placeholder app: a blank window with a frame readout, so preview
  // and export can be compared frame by frame. Replaced by the app registry in phase 2.
  const phase = frame < f.inFrames ? 'in-handle' : frame < f.inFrames + f.actionFrames ? 'action' : 'out-handle';
  const seconds = (frame / scene.fps).toFixed(2);

  return (
    <Desktop wallpaper={scene.wallpaper} clockTime={scene.clockTime} appLabel="Blank">
      <Window rect={DEFAULT_WINDOW_RECT} title={sequence.name} dark={dark}>
        <div
          style={{
            position: 'absolute',
            right: 24,
            bottom: 20,
            fontSize: 18,
            fontVariantNumeric: 'tabular-nums',
            color: dark ? '#71717a' : '#a1a1aa',
          }}
        >
          frame {frame} · {seconds}s · {phase}
        </div>
      </Window>
    </Desktop>
  );
};
