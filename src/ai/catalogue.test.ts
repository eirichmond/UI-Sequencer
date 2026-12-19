import { describe, expect, it } from 'vitest';
import threeApps from '../../projects/three-apps.json';
import { buildCatalogue, checkGenerated, withFreshIds } from './catalogue';
import { buildRetryPrompt, buildSystemPrompt, buildUserPrompt, extractJson } from './prompt';
import { projectSchema, type Sequence } from '../schema/project';
import { codedApps } from '../registry/apps';
import { gestureList } from '../registry/gestures';

const project = projectSchema.parse(threeApps);
const good = project.sequences;
const clone = (): Sequence[] => structuredClone(good);

describe('buildCatalogue', () => {
  const cat = buildCatalogue({});

  it('lists every coded app and gesture from the registries', () => {
    expect(cat.apps.map((a) => a.id)).toEqual(codedApps.map((a) => a.id));
    expect(cat.gestures.map((g) => g.id)).toEqual(gestureList.map((g) => g.id));
  });

  it('gives each gesture a JSON schema of its props', () => {
    const type = cat.gestures.find((g) => g.id === 'type-text')!;
    expect(type.needsTarget).toBe(true);
    expect(type.propsSchema).toMatchObject({ type: 'object', properties: { text: { type: 'string' } } });
  });

  it('includes the targets each app offers', () => {
    const chat = cat.apps.find((a) => a.id === 'ai-chat')!;
    expect(chat.targets.map((t) => t.name)).toContain('promptInput');
  });
});

describe('checkGenerated', () => {
  it('accepts the demo project sequences', () => {
    const r = checkGenerated({ sequences: good, notes: 'ok' }, {}, 30);
    expect(r.problems).toEqual([]);
    expect(r.value?.sequences).toHaveLength(good.length);
  });

  it('rejects an empty or malformed answer', () => {
    expect(checkGenerated({ sequences: [] }, {}, 30).problems.length).toBeGreaterThan(0);
    expect(checkGenerated({ nope: true }, {}, 30).problems.length).toBeGreaterThan(0);
  });

  it('names unknown apps, styles, gestures and targets', () => {
    const s = clone();
    s[0].appStyle = 'neon';
    s[0].actions[0].target = 'nowhere';
    s[0].actions[1].gestureId = 'teleport';
    s[1].appId = 'real-brand';
    const { problems } = checkGenerated({ sequences: s }, {}, 30);
    expect(problems.join('\n')).toMatch(/style "neon"/);
    expect(problems.join('\n')).toMatch(/target "nowhere"/);
    expect(problems.join('\n')).toMatch(/unknown gestureId "teleport"/);
    expect(problems.join('\n')).toMatch(/unknown appId "real-brand"/);
  });

  it('flags a missing target, bad props and a duration too short for the actions', () => {
    const s = clone().slice(0, 1);
    const typing = s[0].actions.find((a) => a.gestureId === 'type-text')!;
    delete typing.target;
    s[0].actions[0].props = { anchorX: 'left' };
    s[0].durationSec = 0.5;
    const { problems } = checkGenerated({ sequences: s }, {}, 30);
    expect(problems.join('\n')).toMatch(/needs a target/);
    expect(problems.join('\n')).toMatch(/props\.anchorX/);
    expect(problems.join('\n')).toMatch(/need at least .*durationSec is 0.5/);
  });
});

describe('withFreshIds', () => {
  it('replaces every sequence and action id', () => {
    let n = 0;
    const out = withFreshIds(clone(), (p) => `${p}-${n++}`);
    const ids = out.flatMap((s) => [s.id, ...s.actions.map((a) => a.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.some((id) => good.some((s) => s.id === id))).toBe(false);
  });
});

describe('prompts', () => {
  it('puts the catalogue and example into the system prompt', () => {
    const sys = buildSystemPrompt(buildCatalogue({}), good[0]);
    expect(sys).toContain('"type-text"');
    expect(sys).toContain(good[0].name);
    expect(sys).toContain('1920x1080');
  });

  it('tells Claude what the project already holds', () => {
    const user = buildUserPrompt('  Show a reply  ', project);
    expect(user).toContain('1. "Ask Parley for a plugin"');
    expect(user.endsWith('Show a reply')).toBe(true);
    expect(buildUserPrompt('Hi', null)).not.toContain('already has');
  });

  it('lists problems in a retry', () => {
    expect(buildRetryPrompt(['a is wrong'])).toContain('- a is wrong');
  });

  it('extracts JSON from a fenced block or bare braces', () => {
    expect(extractJson('Here:\n```json\n{"a": 1}\n```\nDone')).toEqual({ a: 1 });
    expect(extractJson('sure {"b": [1, 2]} ok')).toEqual({ b: [1, 2] });
    expect(() => extractJson('no json here')).toThrow();
  });
});
