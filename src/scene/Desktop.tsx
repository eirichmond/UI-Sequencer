import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { DESKTOP_HEIGHT, DESKTOP_WIDTH } from '../schema/project';
import { Dock } from './Dock';
import { MenuBar } from './MenuBar';
import { UI_FONT_STACK } from './fonts';

/**
 * The Player (inside the editor page) and the renderer (inside Remotion's own
 * page) start from different default CSS. This scoped reset pins everything a
 * scene could inherit, so both draw identical pixels.
 */
const SCENE_RESET = `
.usb-scene, .usb-scene *, .usb-scene *::before, .usb-scene *::after { box-sizing: border-box; margin: 0; }
.usb-scene img, .usb-scene svg { display: block; max-width: none; }
`;

/** Wallpaper, menu bar, dock. Windows and the cursor are its children. */
export const Desktop: React.FC<{
  wallpaper: string;
  clockTime: string;
  appLabel: string;
  children?: React.ReactNode;
  /** Drawn above the menu bar and dock: cursor and click effects. */
  overlay?: React.ReactNode;
}> = ({ wallpaper, clockTime, appLabel, children, overlay }) => (
  <AbsoluteFill
    className="usb-scene"
    style={{
      width: DESKTOP_WIDTH,
      height: DESKTOP_HEIGHT,
      overflow: 'hidden',
      background: '#20243a',
      fontFamily: UI_FONT_STACK,
      fontSize: 16,
      lineHeight: 1.25,
      color: '#18181b',
      textAlign: 'left',
      letterSpacing: 'normal',
      WebkitFontSmoothing: 'antialiased',
    }}
  >
    <style>{SCENE_RESET}</style>
    <Img
      src={staticFile(wallpaper)}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
    />
    {children}
    <MenuBar appLabel={appLabel} clockTime={clockTime} />
    <Dock />
    {overlay}
  </AbsoluteFill>
);
