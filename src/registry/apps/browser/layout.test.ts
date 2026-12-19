import { describe, expect, it } from 'vitest';
import browser from './index';
import wpLogin from '../wp-login';
import wpPlugins from '../wp-plugins';
import { addressPill, pageRect } from './chrome';

const inside = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
  a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;

describe('browser apps', () => {
  for (const app of [browser, wpLogin, wpPlugins]) {
    const l = app.layout(app.defaultProps);
    it(`${app.id}: draws its own chrome and keeps the address bar in the pill`, () => {
      expect(l.frameless).toBe(true);
      expect(inside(l.targets.addressBar, addressPill(l.window))).toBe(true);
      expect(l.textStyles?.addressBar).toBeDefined();
    });
    it(`${app.id}: every listed target has a rect inside the window`, () => {
      for (const t of app.targets) {
        expect(l.targets[t.name], t.name).toBeDefined();
        expect(inside(l.targets[t.name], l.window), t.name).toBe(true);
        if (t.kind === 'text-input') expect(l.textStyles?.[t.name], t.name).toBeDefined();
      }
    });
    it(`${app.id}: starts with the address in the address bar`, () => {
      expect(app.initialState?.(app.defaultProps).inputs?.addressBar).toBe((app.defaultProps as { url: string }).url);
    });
  }
  it('page targets sit below the chrome', () => {
    const l = wpLogin.layout(wpLogin.defaultProps);
    expect(l.targets.usernameField.y).toBeGreaterThan(pageRect(l.window).y);
  });
});
