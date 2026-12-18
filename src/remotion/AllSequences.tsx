import React from 'react';
import { Series } from 'remotion';
import type { SequenceRenderProps } from '../lib/resolve';
import { sequenceFrames } from '../lib/timing';
import { SequenceComposition } from './SequenceComposition';

export type AllSequencesProps = { items: SequenceRenderProps[] };

/** Every sequence back to back with hard cuts. No transitions, by design. */
export const AllSequences: React.FC<AllSequencesProps> = ({ items }) => (
  <Series>
    {items.map((item) => (
      <Series.Sequence key={item.sequence.id} durationInFrames={sequenceFrames(item.sequence, item.scene.fps).total}>
        <SequenceComposition {...item} />
      </Series.Sequence>
    ))}
  </Series>
);

export { allSequencesFrames } from '../lib/timing';
