import React from 'react';
import { Composition } from 'remotion';
import { DESKTOP_HEIGHT, DESKTOP_WIDTH, projectSchema } from '../schema/project';
import { sequenceRenderProps, type SequenceRenderProps } from '../lib/resolve';
import { sequenceFrames } from '../lib/timing';
import { SequenceComposition } from './SequenceComposition';
import { AllSequences, allSequencesFrames, type AllSequencesProps } from './AllSequences';
import demo from '../../projects/demo.json';
import { COMP_ALL, COMP_SEQUENCE } from '../lib/compositions';


const demoProject = projectSchema.parse(demo);
const defaultSequenceProps = sequenceRenderProps(demoProject, 0);
const defaultAllProps: AllSequencesProps = {
  items: demoProject.sequences.map((_, i) => sequenceRenderProps(demoProject, i)),
};

/** Compositions are always 1920x1080 desktop coordinates. 4K output is a 2x
 *  render scale (set by the render server), which keeps DOM text sharp. */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id={COMP_SEQUENCE}
      component={SequenceComposition}
      width={DESKTOP_WIDTH}
      height={DESKTOP_HEIGHT}
      fps={30}
      durationInFrames={1}
      defaultProps={defaultSequenceProps as SequenceRenderProps}
      calculateMetadata={({ props }) => ({
        fps: props.scene.fps,
        durationInFrames: sequenceFrames(props.sequence, props.scene.fps).total,
      })}
    />
    <Composition
      id={COMP_ALL}
      component={AllSequences}
      width={DESKTOP_WIDTH}
      height={DESKTOP_HEIGHT}
      fps={30}
      durationInFrames={1}
      defaultProps={defaultAllProps}
      calculateMetadata={({ props }) => ({
        fps: props.items[0]?.scene.fps ?? 30,
        durationInFrames: allSequencesFrames(props.items),
      })}
    />
  </>
);
