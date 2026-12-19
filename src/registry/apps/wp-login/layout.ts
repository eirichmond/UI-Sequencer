import type { AppLayout, AppState, Rect } from '../../types';
import type { TextStyle } from '../../../text/layout';
import { browserWindow, chromeTargets, pageRect } from '../browser/chrome';
import { clickCount } from '../wp/common';
import type { WpLoginProps } from './schema';

export const LOGO = 84;
export const FORM = { w: 400, pad: 28, top: 148 };
export const INPUT_H = 50;
export const INPUT_PAD = 14;
export const EYE_W = 44;
export const FIELD_TEXT: TextStyle = { fontSize: 22, fontWeight: 400, lineHeight: 30, wrap: false };
export const PASSWORD_TEXT: TextStyle = { ...FIELD_TEXT, mask: true };

const textArea = (input: Rect, right = 0): Rect => ({
  x: input.x + INPUT_PAD,
  y: input.y + (INPUT_H - FIELD_TEXT.lineHeight) / 2,
  w: input.w - INPUT_PAD * 2 - right,
  h: FIELD_TEXT.lineHeight,
});

/** The log-in page, centred in the browser page. Pure. */
export const wpLoginRects = () => {
  const window = browserWindow();
  const page = pageRect(window);
  const cx = page.x + page.w / 2;
  const form = { x: cx - FORM.w / 2, y: page.y + FORM.top, w: FORM.w, h: 290 };
  const inner = form.x + FORM.pad;
  const innerW = FORM.w - FORM.pad * 2;
  const usernameInput = { x: inner, y: form.y + 54, w: innerW, h: INPUT_H };
  const passwordInput = { x: inner, y: form.y + 150, w: innerW, h: INPUT_H };
  const rowY = form.y + 222;
  const below = form.y + form.h;
  return {
    window,
    page,
    logo: { x: cx - LOGO / 2, y: page.y + 40, w: LOGO, h: LOGO },
    form,
    usernameLabel: { x: inner, y: form.y + 26, w: innerW, h: 22 },
    usernameInput,
    passwordLabel: { x: inner, y: form.y + 122, w: innerW, h: 22 },
    passwordInput,
    rememberMe: { x: inner, y: rowY + 4, w: 170, h: 32 },
    loginButton: { x: form.x + form.w - FORM.pad - 96, y: rowY, w: 96, h: 40 },
    lostPassword: { x: inner - 2, y: below + 26, w: 200, h: 26 },
    backLink: { x: inner - 2, y: below + 62, w: 300, h: 26 },
    language: { x: inner - 2, y: below + 118, w: 360, h: 50 },
    username: textArea(usernameInput),
    password: textArea(passwordInput, EYE_W),
  };
};

export const wpLoginLayout = (props: WpLoginProps): AppLayout => {
  const r = wpLoginRects();
  const chrome = chromeTargets(r.window);
  return {
    window: r.window,
    title: `Log In ‹ ${props.siteName}`,
    appName: props.browserName,
    frameless: true,
    targets: {
      ...chrome.targets,
      usernameField: r.username,
      passwordField: r.password,
      rememberMe: r.rememberMe,
      loginButton: r.loginButton,
      lostPassword: r.lostPassword,
      loginForm: r.form,
    },
    textStyles: { ...chrome.textStyles, usernameField: FIELD_TEXT, passwordField: PASSWORD_TEXT },
  };
};

/** Remember Me flips with every click on it. */
export const rememberTicked = (props: WpLoginProps, state: AppState) =>
  props.rememberMe !== (clickCount(state.clicked, 'rememberMe') % 2 === 1);
