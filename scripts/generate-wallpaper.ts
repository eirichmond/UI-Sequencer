/**
 * Generates the default gradient wallpaper at 5120x2880 so it stays sharp
 * when the camera zooms in on a 4K export. Deterministic (seeded dither).
 *
 *   npx tsx scripts/generate-wallpaper.ts
 */
import sharp from 'sharp';
import path from 'node:path';

const W = 5120;
const H = 2880;

// Soft colour blobs, positions as 0..1 of the canvas.
const blobs = [
  { x: 0.15, y: 0.2, r: 0.75, c: [86, 112, 255] },
  { x: 0.85, y: 0.15, r: 0.65, c: [178, 98, 255] },
  { x: 0.7, y: 0.9, r: 0.8, c: [255, 128, 170] },
  { x: 0.1, y: 0.95, r: 0.6, c: [64, 196, 230] },
  { x: 0.5, y: 0.5, r: 0.5, c: [140, 150, 255] },
];
const base = [92, 98, 196];

// Small seeded PRNG for dithering, so the file is identical on every run.
let seed = 1234567;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

const buf = Buffer.alloc(W * H * 3);
const aspect = W / H;
for (let y = 0; y < H; y++) {
  const v = y / H;
  for (let x = 0; x < W; x++) {
    const u = x / W;
    let r = base[0];
    let g = base[1];
    let b = base[2];
    for (const blob of blobs) {
      const dx = (u - blob.x) * aspect;
      const dy = v - blob.y;
      const d = Math.sqrt(dx * dx + dy * dy) / blob.r;
      const w = Math.max(0, 1 - d * d);
      const k = w * w * (3 - 2 * w) * 0.85;
      r += (blob.c[0] - r) * k;
      g += (blob.c[1] - g) * k;
      b += (blob.c[2] - b) * k;
    }
    const n = rand() - 0.5; // +-0.5 LSB dither to avoid banding
    const i = (y * W + x) * 3;
    buf[i] = Math.max(0, Math.min(255, Math.round(r + n)));
    buf[i + 1] = Math.max(0, Math.min(255, Math.round(g + n)));
    buf[i + 2] = Math.max(0, Math.min(255, Math.round(b + n)));
  }
}

const out = path.resolve('public/wallpapers/default-gradient.jpg');
await sharp(buf, { raw: { width: W, height: H, channels: 3 } })
  .jpeg({ quality: 92, chromaSubsampling: '4:4:4' })
  .toFile(out);
console.log(`Wrote ${out} (${W}x${H})`);
