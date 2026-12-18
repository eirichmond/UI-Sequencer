import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { DESKTOP_HEIGHT, DESKTOP_WIDTH, type Project } from '../schema/project';
import { SequenceComposition } from '../remotion/SequenceComposition';
import { AllSequences } from '../remotion/AllSequences';
import { previewInput } from './previewInput';
import type { PreviewMode } from './store';

export type PreviewHandle = { run: () => void };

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

  // "Run": restart from frame 0 and play.
  useEffect(() => {
    if (runToken === 0) return;
    playerRef.current?.seekTo(0);
    playerRef.current?.play();
  }, [runToken]);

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
        <label className="ml-auto flex items-center gap-2">
          <input type="checkbox" checked={loop} onChange={(e) => setLoop(e.target.checked)} /> Loop
        </label>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="w-full" style={{ maxHeight: '100%', aspectRatio: '16 / 9', maxWidth: 'calc((100vh - 140px) * 16 / 9)' }}>
          {input.kind === 'all' ? (
            <Player
              ref={playerRef}
              component={AllSequences}
              inputProps={input.props}
              durationInFrames={input.durationInFrames}
              fps={project.fps}
              compositionWidth={DESKTOP_WIDTH}
              compositionHeight={DESKTOP_HEIGHT}
              style={{ width: '100%', aspectRatio: '16 / 9' }}
              controls
              loop={loop}
              acknowledgeRemotionLicense
            />
          ) : (
            <Player
              ref={playerRef}
              component={SequenceComposition}
              inputProps={input.props}
              durationInFrames={input.durationInFrames}
              fps={project.fps}
              compositionWidth={DESKTOP_WIDTH}
              compositionHeight={DESKTOP_HEIGHT}
              style={{ width: '100%', aspectRatio: '16 / 9' }}
              controls
              loop={loop}
              acknowledgeRemotionLicense
            />
          )}
        </div>
      </div>
    </div>
  );
};
