/**
 * Works out a screenshot's pixel ratio. macOS writes the display density into
 * PNG screenshots (a pHYs chunk of 144 dpi on Retina screens), which is exact.
 * Without it we guess from the width.
 */
export type RatioGuess = { ratio: 1 | 2 | 3; source: 'png-dpi' | 'width' };

export const pngDpi = (bytes: Uint8Array): number | null => {
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length < 33 || sig.some((b, i) => bytes[i] !== b)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 8;
  while (p + 8 <= bytes.length) {
    const len = view.getUint32(p);
    const type = String.fromCharCode(bytes[p + 4], bytes[p + 5], bytes[p + 6], bytes[p + 7]);
    if (type === 'pHYs' && len >= 9 && p + 17 <= bytes.length) {
      const ppu = view.getUint32(p + 8);
      const unit = bytes[p + 16];
      return unit === 1 ? ppu * 0.0254 : null;
    }
    if (type === 'IDAT' || type === 'IEND') return null;
    p += 12 + len;
  }
  return null;
};

export const guessPixelRatio = (bytes: Uint8Array, width: number): RatioGuess => {
  const dpi = pngDpi(bytes);
  if (dpi && dpi > 0) return { ratio: Math.min(3, Math.max(1, Math.round(dpi / 72))) as 1 | 2 | 3, source: 'png-dpi' };
  return { ratio: width > 2000 ? 2 : 1, source: 'width' };
};
