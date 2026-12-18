/**
 * Renders one frame of a sequence through @remotion/player at full 1920x1080,
 * with no editor chrome. Used by `npm run verify:match` to compare the preview
 * with the exported video pixel for pixel.
 *
 *   /compare.html?project=demo&seq=0&frame=60
 */
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
// Same page CSS as the editor, so the comparison covers what you see there.
import './index.css';
import { Thumbnail } from '@remotion/player';
import { DESKTOP_HEIGHT, DESKTOP_WIDTH, projectSchema } from '../schema/project';
import { SequenceComposition } from '../remotion/SequenceComposition';
import { ensureFonts } from '../scene/fonts';
import { api } from './api';
import { previewInput } from './previewInput';
import type { ScreenshotLibrary } from '../registry/apps/screenshot/schema';

declare global {
  interface Window {
    __frameReady?: boolean;
    /** Injected by scripts/verify-match.ts so no API server is needed. */
    __project?: unknown;
    /** Simple apps, injected the same way. */
    __library?: ScreenshotLibrary;
  }
}

const q = new URLSearchParams(location.search);

const Compare: React.FC = () => {
  const [input, setInput] = useState<ReturnType<typeof previewInput> | null>(null);
  useEffect(() => {
    const seq = Number(q.get('seq') ?? 0);
    const load = window.__project
      ? Promise.resolve(projectSchema.parse(window.__project))
      : api.loadProject(q.get('project') ?? 'demo');
    const library = window.__library ? Promise.resolve(window.__library) : api.loadLibrary().catch(() => ({}));
    Promise.all([load, library]).then(([p, lib]) => setInput(previewInput(p, 'selected', seq, lib)));
  }, []);
  useEffect(() => {
    if (!input) return;
    const imgs = () => Promise.all([...document.images].map((i) => (i.complete ? null : i.decode().catch(() => null))));
    Promise.all([ensureFonts(), document.fonts.ready]).then(imgs).then(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => (window.__frameReady = true)));
    });
  }, [input]);
  if (!input || input.kind !== 'selected') return null;
  return (
    <Thumbnail
      component={SequenceComposition}
      inputProps={input.props}
      compositionWidth={DESKTOP_WIDTH}
      compositionHeight={DESKTOP_HEIGHT}
      durationInFrames={input.durationInFrames}
      fps={input.props.scene.fps}
      frameToDisplay={Number(q.get('frame') ?? 0)}
      style={{ width: DESKTOP_WIDTH, height: DESKTOP_HEIGHT }}
    />
  );
};

createRoot(document.getElementById('root')!).render(<Compare />);
