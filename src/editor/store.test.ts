import { beforeEach, describe, expect, it, vi } from 'vitest';
import { projectSchema } from '../schema/project';
import { useEditor } from './store';
import threeApps from '../../projects/three-apps.json';

const demo = projectSchema.parse(threeApps);
const st = () => useEditor.getState();

describe('undo and redo', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    st().setProject('three-apps', demo);
  });

  it('undoes and redoes an edit, and knows when it is back to the saved state', () => {
    st().updateProject({ name: 'Renamed' });
    expect(st().dirty).toBe(true);
    st().undo();
    expect(st().project?.name).toBe(demo.name);
    expect(st().dirty).toBe(false);
    st().redo();
    expect(st().project?.name).toBe('Renamed');
  });

  it('merges a burst of edits to one field into one step', () => {
    for (const name of ['R', 'Re', 'Ren']) {
      st().updateProject({ name });
      vi.advanceTimersByTime(200);
    }
    expect(st().past).toHaveLength(1);
    vi.advanceTimersByTime(2000);
    st().updateProject({ name: 'Rename' });
    expect(st().past).toHaveLength(2);
  });

  it('adds generated sequences after the selected one, in order, as one step', () => {
    st().selectSequence(demo.sequences[0].id);
    const a = { ...demo.sequences[1], id: 'gen-a' };
    const b = { ...demo.sequences[2], id: 'gen-b' };
    st().addSequences([a, b]);
    expect(st().project?.sequences.map((s) => s.id)).toEqual([demo.sequences[0].id, 'gen-a', 'gen-b', demo.sequences[1].id, demo.sequences[2].id]);
    expect(st().selectedSequenceId).toBe('gen-a');
    expect(st().past).toHaveLength(1);
    st().undo();
    expect(st().project?.sequences).toHaveLength(3);
  });

  it('keeps structural edits as separate steps and fixes the selection', () => {
    const id = demo.sequences[2].id;
    st().selectSequence(id);
    st().removeSequence(id);
    st().removeSequence(demo.sequences[1].id);
    expect(st().project?.sequences).toHaveLength(1);
    st().undo();
    st().undo();
    expect(st().project?.sequences.map((s) => s.id)).toEqual(demo.sequences.map((s) => s.id));
    expect(st().future).toHaveLength(2);
  });

  it('clears redo after a new edit', () => {
    st().updateProject({ name: 'A' });
    st().undo();
    st().updateProject({ fps: 60 });
    expect(st().future).toHaveLength(0);
  });

  it('moves actions by index', () => {
    const seq = demo.sequences[1];
    st().moveAction(seq.id, seq.actions[0].id, 2);
    expect(st().project?.sequences[1].actions.map((a) => a.id)).toEqual([
      seq.actions[1].id,
      seq.actions[2].id,
      seq.actions[0].id,
      ...seq.actions.slice(3).map((a) => a.id),
    ]);
  });
});
