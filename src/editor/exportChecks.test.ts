import { describe, expect, it } from 'vitest';
import { projectSchema } from '../schema/project';
import threeApps from '../../projects/three-apps.json';
import { exportIndexes, exportWarnings, plannedFiles } from './exportChecks';

const project = projectSchema.parse(threeApps);

describe('export checks', () => {
  it('lists the files each scope writes', () => {
    expect(plannedFiles(project, 'separate', null)).toEqual([
      '01-ask-parley-for-a-plugin.mp4',
      '02-lathe-add-shortcode-and-run-tests.mp4',
      '03-tabulate-sum-the-quarter.mp4',
    ]);
    expect(plannedFiles(project, 'selected', project.sequences[1].id)).toEqual([
      '02-lathe-add-shortcode-and-run-tests.mp4',
    ]);
    expect(plannedFiles(project, 'combined', null)).toHaveLength(1);
  });

  it('has no warnings for the demo at 1080p', () => {
    expect(exportWarnings(project, exportIndexes(project, 'separate', null), {}, { w: 3840, h: 2160 })).toEqual([]);
  });

  it('warns about a squashed sequence and a soft wallpaper at 4K', () => {
    const short = {
      ...project,
      width: 3840,
      height: 2160,
      sequences: project.sequences.map((s, i) => (i === 1 ? { ...s, durationSec: 1 } : s)),
    };
    const warnings = exportWarnings(short, [0, 1, 2], {}, { w: 1920, h: 1080 });
    expect(warnings.some((w) => w.sequence.startsWith('02') && /squashed/.test(w.message))).toBe(true);
    expect(warnings.some((w) => /wallpaper/i.test(w.message))).toBe(true);
  });
});
