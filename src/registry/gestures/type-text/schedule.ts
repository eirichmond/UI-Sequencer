import { random } from 'remotion';
import type { TypeTextProps } from './schema';

/** One keystroke: at time `t` (seconds into the action) the typed text becomes `text`. */
export type Keystroke = { t: number; text: string };

const NEIGHBOURS: Record<string, string> = {
  q: 'wa', w: 'qes', e: 'wrd', r: 'etf', t: 'ryg', y: 'tuh', u: 'yij', i: 'uok', o: 'ipl', p: 'ol',
  a: 'qsz', s: 'adw', d: 'sfe', f: 'dgr', g: 'fht', h: 'gjy', j: 'hku', k: 'jli', l: 'ko',
  z: 'xa', x: 'zcs', c: 'xvd', v: 'cbf', b: 'vng', n: 'bmh', m: 'nj',
};

const wrongKey = (ch: string, r: number): string => {
  const lower = ch.toLowerCase();
  const n = NEIGHBOURS[lower];
  if (!n) return ch;
  const wrong = n[Math.floor(r * n.length) % n.length];
  return ch === lower ? wrong : wrong.toUpperCase();
};

/**
 * Pure and seeded: the full keystroke list for typing `props.text`. The same
 * props and seed always give the same rhythm and the same typos.
 */
export const buildSchedule = (props: TypeTextProps, seed: string): { keys: Keystroke[]; endSec: number } => {
  const base = 1 / props.cps;
  const keys: Keystroke[] = [];
  const chars = Array.from(props.text);
  let typed = '';
  let t = 0;
  const step = (i: number, salt: string, mult = 1) =>
    base * mult * (1 + props.jitter * 0.8 * (random(`${seed}:${salt}:${i}`) * 2 - 1));

  chars.forEach((ch, i) => {
    const prevCh = chars[i - 1];
    const pause = prevCh && /[.,!?;:\n]/.test(prevCh) ? props.punctuationPause : 1;
    t += i === 0 ? base * 0.5 : step(i, 'd', pause);

    if (props.typos && /[a-z]/i.test(ch) && random(`${seed}:typo:${i}`) < props.typoChance) {
      keys.push({ t, text: typed + wrongKey(ch, random(`${seed}:key:${i}`)) });
      t += step(i, 'notice', 3); // notice the mistake
      keys.push({ t, text: typed }); // backspace
      t += step(i, 'retype', 1.2);
    }
    typed += ch;
    keys.push({ t, text: typed });
  });
  return { keys, endSec: t };
};

/** Index of the last keystroke at or before `sec`, or -1 before the first. */
export const keystrokeAt = (keys: Keystroke[], sec: number): number => {
  let lo = 0;
  let hi = keys.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (keys[mid].t <= sec + 1e-9) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
};
