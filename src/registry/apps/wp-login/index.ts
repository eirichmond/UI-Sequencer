import { defineApp } from '../../types';
import { wpLoginSchema, type WpLoginProps } from './schema';
import { wpLoginLayout } from './layout';
import { WpLogin } from './WpLogin';
import { chromeDefaults, chromePalette, chromeTargetDefs } from '../browser/chrome';
import { WP } from '../wp/common';

export default defineApp<WpLoginProps>({
  id: 'wp-login',
  label: 'WordPress log in (browser)',
  modes: ['perfect'],
  styles: [
    { id: 'light', label: 'Light browser' },
    { id: 'dark', label: 'Dark browser' },
  ],
  schema: wpLoginSchema,
  defaultProps: {
    ...chromeDefaults,
    url: 'example.com/wp-login.php',
    siteName: 'My Site',
    username: '',
    password: '',
    rememberMe: false,
    showLanguage: true,
  },
  targets: [
    { name: 'usernameField', kind: 'text-input', label: 'Username field' },
    { name: 'passwordField', kind: 'text-input', label: 'Password field' },
    { name: 'rememberMe', kind: 'button', label: 'Remember Me' },
    { name: 'loginButton', kind: 'button', label: 'Log In button' },
    { name: 'lostPassword', kind: 'button', label: 'Lost your password link' },
    { name: 'loginForm', kind: 'region', label: 'Log-in form' },
    ...chromeTargetDefs,
  ],
  layout: wpLoginLayout,
  caretColour: (style, target) => (target === 'addressBar' ? chromePalette(style).text : WP.text),
  initialState: (props) => ({
    inputs: { addressBar: props.url, usernameField: props.username, passwordField: props.password },
  }),
  Component: WpLogin,
});
