import { describe, expect, it } from 'vitest';
import { applyTypeText } from './apply';
import { buildSchedule } from './schedule';
import { blankState, gestureCtx } from '../testing';
import type { TypeTextProps } from './schema';
import type { TargetRect } from '../../types';

const props: TypeTextProps = {
  text: 'Hello there',
  cps: 10,
  jitter: 0,
  punctuationPause: 1,
  typos: false,
  typoChance: 0,
  mode: 'append',
};
const input: TargetRect = {
  name: 'promptInput',
  kind: 'text-input',
  x: 100,
  y: 200,
  w: 400,
  h: 84,
  textStyle: { fontSize: 18, fontWeight: 400, lineHeight: 28 },
};
// 60 frames at 30fps = 2s; 11 chars at 10cps take about 1.05s.
const run = (progress: number, p = props, prev = blankState()) =>
  applyTypeText(gestureCtx(p, { progress, target: input, prev, durationFrames: 60, startFrame: 100 }));

describe('type-text schedule', () => {
  it('types at the given speed with no jitter', () => {
    const { keys, endSec } = buildSchedule(props, 's');
    expect(keys).toHaveLength(11);
    expect(keys[0].t).toBeCloseTo(0.05);
    expect(endSec).toBeCloseTo(0.05 + 10 * 0.1);
  });
  it('is seeded: same seed same rhythm, different seed different rhythm', () => {
    const p = { ...props, jitter: 0.6 };
    expect(buildSchedule(p, 'a')).toEqual(buildSchedule(p, 'a'));
    expect(buildSchedule(p, 'a').endSec).not.toEqual(buildSchedule(p, 'b').endSec);
  });
  it('makes a typo, backspaces it, and still ends with the right text', () => {
    const p = { ...props, typos: true, typoChance: 0.2, text: 'the quick brown fox jumps' };
    const { keys } = buildSchedule(p, 'seed');
    expect(keys.length).toBeGreaterThan(p.text.length);
    expect(keys[keys.length - 1].text).toBe(p.text);
    const shrinks = keys.filter((k, i) => i > 0 && k.text.length < keys[i - 1].text.length);
    expect(shrinks.length).toBeGreaterThan(0);
  });
});

describe('type-text apply', () => {
  it('types progressively and focuses the input', () => {
    expect(run(0).app.inputs.promptInput).toBe('');
    const mid = run(0.25); // 0.5s in
    expect(mid.app.inputs.promptInput).toBe('Hello');
    expect(mid.app.focused).toBe('promptInput');
    expect(run(1).app.inputs.promptInput).toBe('Hello there');
  });
  it('appends to existing text, or replaces it', () => {
    const prev = blankState({ app: { inputs: { promptInput: 'Hi. ' }, messages: [], scroll: {} } });
    expect(run(1, props, prev).app.inputs.promptInput).toBe('Hi. Hello there');
    expect(run(1, { ...props, mode: 'replace' }, prev).app.inputs.promptInput).toBe('Hello there');
  });
  it('puts the caret after the last typed character, inside the input', () => {
    const a = run(0.25).caret!;
    const b = run(1).caret!;
    expect(a.target).toBe('promptInput');
    expect(b.x).toBeGreaterThan(a.x);
    expect(a.y).toBe(b.y);
    expect(a.x).toBeGreaterThan(input.x);
    expect(a.since).toBe(100 + Math.round(buildSchedule(props, 'test').keys[4].t * 30));
  });
  it('moves the caret down a line when the text wraps', () => {
    const long = { ...props, cps: 60, text: 'This prompt is long enough that it has to wrap onto a second line' };
    const end = run(1, long).caret!;
    expect(end.y).toBeGreaterThan(input.y + 28);
  });
});
