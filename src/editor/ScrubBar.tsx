import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { PlayerRef } from '@remotion/player';

export type Segment = { start: number; frames: number; kind: 'handle' | 'action' };
export type Tick = { frame: number; kind: 'action' | 'cut' };

const fmt = (frame: number, fps: number) => {
  const s = frame / fps;
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(2).padStart(5, '0')}`;
};

/**
 * Play/pause, time and a scrub bar. Handles are shaded differently from the
 * action part so you can see where the action starts and ends.
 */
export const ScrubBar: React.FC<{
  playerRef: React.RefObject<PlayerRef | null>;
  durationInFrames: number;
  fps: number;
  segments: Segment[];
  ticks: Tick[];
  loop: boolean;
  onLoopChange: (v: boolean) => void;
}> = ({ playerRef, durationInFrames, fps, segments, ticks, loop, onLoopChange }) => {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    const onFrame = (e: { detail: { frame: number } }) => setFrame(e.detail.frame);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    p.addEventListener('frameupdate', onFrame);
    p.addEventListener('seeked', onFrame);
    p.addEventListener('play', onPlay);
    p.addEventListener('pause', onPause);
    p.addEventListener('ended', onPause);
    return () => {
      p.removeEventListener('frameupdate', onFrame);
      p.removeEventListener('seeked', onFrame);
      p.removeEventListener('play', onPlay);
      p.removeEventListener('pause', onPause);
      p.removeEventListener('ended', onPause);
    };
  }, [playerRef, durationInFrames]);

  const seekTo = useCallback(
    (clientX: number) => {
      const bar = barRef.current;
      if (!bar) return;
      const r = bar.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
      const f = Math.round(t * (durationInFrames - 1));
      playerRef.current?.seekTo(f);
      setFrame(f);
    },
    [durationInFrames, playerRef],
  );

  const pct = (f: number) => `${(f / durationInFrames) * 100}%`;

  return (
    <div className="flex items-center gap-3 text-xs text-zinc-300">
      <button
        className="w-16 rounded-md border border-zinc-700 py-1 hover:bg-zinc-800"
        onClick={() => playerRef.current?.toggle()}
      >
        {playing ? 'Pause' : 'Play'}
      </button>
      <div
        ref={barRef}
        className="relative h-6 flex-1 cursor-pointer select-none"
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          seekTo(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons & 1) seekTo(e.clientX);
        }}
      >
        <div className="absolute inset-x-0 top-2 h-2 overflow-hidden rounded bg-zinc-800">
          {segments.map((s, i) => (
            <div
              key={i}
              className={`absolute inset-y-0 ${s.kind === 'handle' ? 'bg-zinc-600' : 'bg-sky-900'}`}
              title={s.kind === 'handle' ? 'Handle (held still)' : 'Action'}
              style={{ left: pct(s.start), width: pct(s.frames) }}
            />
          ))}
          <div className="absolute inset-y-0 left-0 bg-sky-400/50" style={{ width: pct(frame + 1) }} />
        </div>
        {ticks.map((t, i) => (
          <div
            key={i}
            className={`absolute top-1 h-4 w-px ${t.kind === 'cut' ? 'bg-amber-400' : 'bg-zinc-400/60'}`}
            style={{ left: pct(t.frame) }}
          />
        ))}
        <div className="absolute top-0.5 h-5 w-1 -translate-x-1/2 rounded bg-white" style={{ left: pct(frame + 0.5) }} />
      </div>
      <span className="w-36 text-right tabular-nums">
        {fmt(frame, fps)} / {fmt(durationInFrames, fps)} · f{frame}
      </span>
      <label className="flex items-center gap-1">
        <input type="checkbox" checked={loop} onChange={(e) => onLoopChange(e.target.checked)} /> Loop
      </label>
    </div>
  );
};
