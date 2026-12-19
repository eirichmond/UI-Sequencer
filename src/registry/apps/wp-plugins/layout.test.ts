import { describe, expect, it } from 'vitest';
import wpPlugins from './index';
import { CLOSED_SECTION_H, UPLOAD_SECTION_H, wpPluginsState } from './layout';
import { emptyAppState } from '../../types';
import type { WpPluginsProps } from './schema';

const props = wpPlugins.defaultProps as WpPluginsProps;
const clicks = (clicked: string[]) => ({ ...emptyAppState(), clicked });

describe('wp-plugins', () => {
  it('moves the cards down when the upload panel starts open', () => {
    const open = wpPlugins.layout({ ...props, uploadOpen: true });
    const closed = wpPlugins.layout({ ...props, uploadOpen: false });
    expect(open.targets.installButton1.y - closed.targets.installButton1.y).toBe(UPLOAD_SECTION_H - CLOSED_SECTION_H);
    expect(open.targets.browseButton).toEqual(closed.targets.browseButton);
  });
  it('toggles the upload panel with Upload Plugin', () => {
    const p = { ...props, uploadOpen: false };
    expect(wpPluginsState(p, clicks([])).uploadOpen).toBe(false);
    expect(wpPluginsState(p, clicks(['uploadPluginButton'])).uploadOpen).toBe(true);
    expect(wpPluginsState(p, clicks(['uploadPluginButton', 'uploadPluginButton'])).uploadOpen).toBe(false);
  });
  it('installs only after a file is chosen', () => {
    expect(wpPluginsState(props, clicks(['installNowButton'])).installed).toBe(false);
    expect(wpPluginsState(props, clicks(['installNowButton', 'browseButton'])).installed).toBe(false);
    expect(wpPluginsState(props, clicks(['browseButton'])).fileChosen).toBe(true);
    expect(wpPluginsState(props, clicks(['browseButton', 'installNowButton'])).installed).toBe(true);
  });
  it('marks a card installed once its button is clicked', () => {
    expect(wpPluginsState(props, clicks(['installButton2'])).cardInstalled).toEqual([false, true]);
  });
});
