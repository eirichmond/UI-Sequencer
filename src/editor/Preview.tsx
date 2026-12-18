import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { DESKTOP_HEIGHT, DESKTOP_WIDTH, type Project } from '../schema/project';
import { SequenceComposition } from '../remotion/SequenceComposition';
import { AllSequences } from '../remotion/AllSequences';
import { buildTimeline } from '../engine/timeline';
import { cameraPath, sceneContext } from '../engine/state';
import { frameRect } from '../camera/camera';
import { previewInput } from './previewInput';
import { useEditor, type PreviewMode } from './store';
import type { ScreenshotLibrary } from '../registry/apps/screenshot/schema';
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

/** Which clip "All sequences" is showing at a frame, e.g. "02 Scroll the list". */
const playing = (project: Project, frame: number) => {
  let start = 0;
  for (const [i, seq] of project.sequences.entries()) {
    const total = buildTimeline(seq, project.fps).total;
    if (frame < start + total || i === project.sequences.length - 1) return `${String(i + 1).padStart(2, '0')} ${seq.name}`;
    start += total;
  }
  return '';
};

/**
 * Where the camera will be framed at the end of the selected action, as % of
 * the canvas. Mapped through the camera at the frame being shown, so it lines
 * up whether or not the preview is currently zoomed.
 */
const endFraming = (project: Project, index: number, actionId: string | null, frame: number, library: ScreenshotLibrary) => {
  if (!actionId) return null;
  const seq = project.sequences[index];
  const action = seq?.actions.find((a) => a.id === actionId);
  if (!action?.camera || action.camera.mode === 'hold') return null;
  const input = previewInput(project, 'selected', index, library);
  if (input.kind !== 'selected') return null;
  const ctx = sceneContext(seq, project.fps, input.props.screenshotApp);
  const timed = ctx.timeline.actions.find((a) => a.action.id === actionId);
  if (!timed) return null;
  const path = cameraPath(ctx, input.props.start);
  const r = frameRect(path[Math.min(path.length - 1, timed.start + timed.frames - 1)]);
  const view = frameRect(path[Math.min(path.length - 1, Math.max(0, frame))]);
  const sx = (x: number) => ((x - view.x) / view.w) * 100;
  const sy = (y: number) => ((y - view.y) / view.h) * 100;
  return {
    left: `${sx(r.x)}%`,
    top: `${sy(r.y)}%`,
    width: `${sx(r.x + r.w) - sx(r.x)}%`,
    height: `${sy(r.y + r.h) - sy(r.y)}%`,
    zoom: Math.round(path[timed.start + timed.frames - 1].zoom * 100),
  };
};

export const Preview: React.FC<{
  project: Project;
  mode: PreviewMode;
  sequenceIndex: number;
  selectedActionId: string | null;
  onModeChange: (m: PreviewMode) => void;
  runToken: number;
}> = ({ project, mode, sequenceIndex, selectedActionId, onModeChange, runToken }) => {
  const playerRef = useRef<PlayerRef>(null);
  const library = useEditor((s) => s.library);
  const [loop, setLoop] = useState(true);
  const input = useMemo(() => previewInput(project, mode, sequenceIndex, library), [project, mode, sequenceIndex, library]);
  const { segments, ticks } = useMemo(() => markers(project, mode, sequenceIndex), [project, mode, sequenceIndex]);
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    const on = (e: { detail: { frame: number } }) => setFrame(e.detail.frame);
    p.addEventListener('frameupdate', on);
    p.addEventListener('seeked', on);
    return () => {
      p.removeEventListener('frameupdate', on);
      p.removeEventListener('seeked', on);
    };
  }, [mode]);
  const framing = useMemo(
    () => (mode === 'selected' ? endFraming(project, sequenceIndex, selectedActionId, frame, library) : null),
    [project, mode, sequenceIndex, selectedActionId, frame, library],
  );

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
        {mode === 'all' ? <span className="text-xs text-zinc-400">{playing(project, frame)}</span> : null}
        <span className="ml-auto text-xs text-zinc-500">Grey = handles (held still), blue = action</span>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="relative w-full overflow-hidden" style={{ aspectRatio: '16 / 9', maxWidth: 'calc((100vh - 190px) * 16 / 9)' }}>
          {input.kind === 'all' ? (
            <Player key="all" ref={playerRef} component={AllSequences} inputProps={input.props} {...common} />
          ) : (
            <Player key="selected" ref={playerRef} component={SequenceComposition} inputProps={input.props} {...common} />
          )}
          {framing ? (
            // Faint rectangle: what the camera will frame at the end of the selected action.
            <div
              className="pointer-events-none absolute rounded-sm border-2 border-dashed border-amber-300/80 bg-amber-200/5"
              style={{ left: framing.left, top: framing.top, width: framing.width, height: framing.height }}
            >
              <span className="absolute left-1 top-1 rounded bg-amber-300/90 px-1 text-[10px] font-semibold text-zinc-900">
                {framing.zoom}%
              </span>
            </div>
          ) : null}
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
