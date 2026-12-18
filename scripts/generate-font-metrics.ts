/**
 * Writes src/text/inter-metrics.json: the advance width of every character in
 * the bundled Inter files, per weight. Text layout (wrapping, caret position)
 * uses this table, so it gives the same answer in the browser, the renderer
 * and Node (tests, the render server). Re-run if the font files change:
 *
 *   npx tsx scripts/generate-font-metrics.ts
 */
import * as fontkit from 'fontkit';
import fs from 'node:fs';
import path from 'node:path';

const WEIGHTS = ['400', '500', '600', '700'];
const out: {
  unitsPerEm: number;
  weights: Record<string, Record<string, number>>;
  /** The code font is monospaced: one advance for every character. */
  mono: { unitsPerEm: number; advance: number };
} = { unitsPerEm: 0, weights: {}, mono: { unitsPerEm: 0, advance: 0 } };

for (const w of WEIGHTS) {
  const font = fontkit.create(fs.readFileSync(path.resolve(`public/fonts/Inter-${w}.woff2`))) as fontkit.Font;
  out.unitsPerEm = font.unitsPerEm;
  const table: Record<string, number> = {};
  for (const cp of font.characterSet) {
    if (cp < 32) continue;
    table[String.fromCodePoint(cp)] = font.glyphForCodePoint(cp).advanceWidth;
  }
  out.weights[w] = table;
}

const mono = fontkit.create(fs.readFileSync(path.resolve('public/fonts/JetBrainsMono-400.woff2'))) as fontkit.Font;
const advances = new Set([...'abcXYZ019 ()[]{};:=<>$_-'].map((c) => mono.glyphForCodePoint(c.codePointAt(0)!).advanceWidth));
if (advances.size !== 1) throw new Error('JetBrains Mono should be monospaced');
out.mono = { unitsPerEm: mono.unitsPerEm, advance: [...advances][0] };

const file = path.resolve('src/text/inter-metrics.json');
fs.writeFileSync(file, JSON.stringify(out));
console.log(`Wrote ${file}: ${Object.keys(out.weights['400']).length} characters x ${WEIGHTS.length} weights`);
