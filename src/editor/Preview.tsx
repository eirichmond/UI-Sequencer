import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { DESKTOP_HEIGHT, DESKTOP_WIDTH, type Project } from '../schema/project';
import { SequenceComposition } from '../remotion/SequenceComposition';
import { AllSequences } from '../remotion/AllSequences';
import { buildTimeline } from '../engine/timeline';
import { previewInput } from './previewInput';
import type { PreviewMode } from './store';
import { ScrubBar, type Segment, type Tick } from './ScrubBar';

/** Handle / action segments and action boundaries for the scrub bar. */
const markers = (project: Project, mode: PreviewMode, index: number) => {
  const segments: Segment[] = [];
  const ticks: Tick[] = [];
  const seqs = mode === 'all' ? project.sequences : [project.sequences[index]];
  let offset = 0;
  seqs.forEach((seq, i) => {
    const t = buildTimeline(seq, project.fps);
    if (i > 0) ticks.push({ frame: offset, kind: 'cut' });
    segments.push({ start: offset, frames: t.inFrames, kind: 'handle' });
    segments.push({ start: offset + t.inFrames, frames: t.actionFrames, kind: 'action' });
    segments.push({ start: offset + t.inFrames + t.actionFrames, frames: t.outFrames, kind: 'handle' });
    t.actions.slice(1).forEach((a) => ticks.push({ frame: offset + a.start, kind: 'action' }));
    offset += t.total;
  });
  return { segments, ticks };
};

export const Preview: React.FC<{
  project: Project;
  mode: PreviewMode;
  sequenceIndex: number;
  onModeChange: (m: PreviewMode) => void;
  runToken: number;
}> = ({ project, mode, sequenceIndex, onModeChange, runToken }) => {
  const playerRef = useRef<PlayerRef>(null);
  const [loop, setLoop] = useState(true);
  const input = useMemo(() => previewInput(project, mode, sequenceIndex), [project, mode, sequenceIndex]);
  const { segments, ticks } = useMemo(() => markers(project, mode, sequenceIndex), [project, mode, sequenceIndex]);

  // "Run": restart from frame 0 and play.
  useEffect(() => {
    if (runToken === 0) return;
    playerRef.current?.seekTo(0);
    playerRef.current?.play();
  }, [runToken]);

  const common = {
    durationInFrames: input.durationInFrames,
    fps: project.fps,
    compositionWidth: DESKTOP_WIDTH,
    compositionHeight: DESKTOP_HEIGHT,
    style: { width: '100%', aspectRatio: '16 / 9' },
    loop,
    clickToPlay: true,
    acknowledgeRemotionLicense: true,
  } as const;

  return (
    <div className="flex h-full flex-col gap-3 p-4">
      <div className="flex items-center gap-2 text-sm text-zinc-300">
        <div className="flex overflow-hidden rounded-md border border-zinc-700">
          {(['selected', 'all'] as const).map((m) => (
            <button
              key={m}
              onClick={() => onModeChange(m)}
              className={`px-3 py-1 ${mode === m ? 'bg-zinc-200 text-zinc-900' : 'hover:bg-zinc-800'}`}
            >
              {m === 'selected' ? 'Selected sequence' : 'All sequences'}
            </button>
          ))}
        </div>
        <span className="ml-auto text-xs text-zinc-500">Grey = handles (held still), blue = action</span>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="w-full" style={{ aspectRatio: '16 / 9', maxWidth: 'calc((100vh - 190px) * 16 / 9)' }}>
          {input.kind === 'all' ? (
            <Player ref={playerRef} component={AllSequences} inputProps={input.props} {...common} />
          ) : (
            <Player ref={playerRef} component={SequenceComposition} inputProps={input.props} {...common} />
          )}
        </div>
      </div>
      <ScrubBar
        key={mode}
        playerRef={playerRef}
        durationInFrames={input.durationInFrames}
        fps={project.fps}
        segments={segments}
        ticks={ticks}
        loop={loop}
        onLoopChange={setLoop}
      />
    </div>
  );
};
