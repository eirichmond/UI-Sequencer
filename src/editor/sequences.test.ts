import { describe, expect, it } from 'vitest';
import { projectSchema } from '../schema/project';
import demo from '../../projects/demo.json';
import { blankSequence, duplicateSequence, insertSequence, moveSequence, removeSequence } from './sequences';

const p = projectSchema.parse(demo);
const app = { id: 'ai-chat', mode: 'perfect' as const, style: 'light' };

describe('sequence list edits', () => {
  it('adds a sequence that carries on from the previous one', () => {
    const s = blankSequence(p, app, 'new');
    expect(s.cursorStart).toEqual({ mode: 'match-previous' });
    expect(s.cameraStart).toEqual({ mode: 'match-previous' });
    expect(s.handles).toEqual({ inSec: p.defaultHandleSec, outSec: p.defaultHandleSec });
    expect(projectSchema.safeParse(insertSequence(p, s)).success).toBe(true);
    expect(blankSequence({ ...p, sequences: [] }, app, 'first').cameraStart).toEqual({ mode: 'full' });
  });

  it('duplicates right after the original with fresh ids', () => {
    let n = 0;
    const { project, copy } = duplicateSequence(p, p.sequences[0].id, () => `id${++n}`);
    expect(project.sequences[1]).toBe(copy);
    expect(copy!.id).toBe('id1');
    expect(copy!.name).toBe(`${p.sequences[0].name} copy`);
    expect(copy!.actions.map((a) => a.id)).toEqual(p.sequences[0].actions.map((_, i) => `id${i + 2}`));
    expect(copy!.actions[2].props).toEqual(p.sequences[0].actions[2].props);
    expect(copy!.actions[2].props).not.toBe(p.sequences[0].actions[2].props);
  });

  it('reorders and removes', () => {
    const three = insertSequence(insertSequence(p, blankSequence(p, app, 'b')), blankSequence(p, app, 'c'));
    const ids = (x: typeof p) => x.sequences.map((s) => s.id);
    expect(ids(moveSequence(three, 'c', 0))).toEqual(['c', p.sequences[0].id, 'b']);
    expect(ids(moveSequence(three, p.sequences[0].id, 99))).toEqual(['b', 'c', p.sequences[0].id]);
    expect(ids(removeSequence(three, 'b'))).toEqual([p.sequences[0].id, 'c']);
  });
});
