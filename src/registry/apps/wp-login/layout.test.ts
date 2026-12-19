import { describe, expect, it } from 'vitest';
import wpLogin from './index';
import { rememberTicked } from './layout';
import { emptyAppState } from '../../types';
import type { WpLoginProps } from './schema';

const props = wpLogin.defaultProps as WpLoginProps;
const clicks = (clicked: string[]) => ({ ...emptyAppState(), clicked });

describe('wp-login', () => {
  it('toggles Remember Me with each click', () => {
    expect(rememberTicked(props, clicks([]))).toBe(false);
    expect(rememberTicked(props, clicks(['rememberMe']))).toBe(true);
    expect(rememberTicked(props, clicks(['rememberMe', 'usernameField', 'rememberMe']))).toBe(false);
    expect(rememberTicked({ ...props, rememberMe: true }, clicks(['rememberMe']))).toBe(false);
  });
  it('masks the password field only', () => {
    const l = wpLogin.layout(props);
    expect(l.textStyles?.passwordField.mask).toBe(true);
    expect(l.textStyles?.usernameField.mask).toBeFalsy();
  });
  it('keeps the fields inside the form', () => {
    const l = wpLogin.layout(props);
    const f = l.targets.loginForm;
    for (const n of ['usernameField', 'passwordField', 'loginButton', 'rememberMe']) {
      const r = l.targets[n];
      expect(r.x >= f.x && r.y >= f.y && r.x + r.w <= f.x + f.w && r.y + r.h <= f.y + f.h, n).toBe(true);
    }
  });
});
