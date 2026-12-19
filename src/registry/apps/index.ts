import type { AppModule, RenderMode } from '../types';
import type { ScreenshotAppDef, ScreenshotLibrary } from './screenshot/schema';
import { screenshotAppModule } from './screenshot';
import aiChat from './ai-chat';
import browser from './browser';
import codeEditor from './code-editor';
import email from './email';
import spreadsheet from './spreadsheet';
import wpLogin from './wp-login';
import wpPlugins from './wp-plugins';

/**
 * Every coded (Perfect) app. To add one: add a folder and one line here.
 * Screenshot (Simple) apps are data in library/screenshot-apps/ and are
 * merged in below, so they never need listing.
 */
export const codedApps: AppModule[] = [
  aiChat,
  codeEditor,
  email,
  spreadsheet,
  browser,
  wpLogin,
  wpPlugins,
];

const coded: Record<string, AppModule> = Object.fromEntries(codedApps.map((a) => [a.id, a]));

export const codedApp = (id: string): AppModule | undefined => coded[id];

/**
 * The app module a sequence draws with. Simple mode uses the screenshot app
 * with that id; Perfect mode uses the coded one. An app that only exists in
 * one form uses that form whatever the mode says.
 */
export const resolveApp = (appId: string, mode: RenderMode, screenshot?: ScreenshotAppDef): AppModule | undefined => {
  const def = screenshot && screenshot.id === appId ? screenshot : undefined;
  if (mode === 'simple' && def) return screenshotAppModule(def);
  return coded[appId] ?? (def ? screenshotAppModule(def) : undefined);
};

export type AppChoice = { id: string; label: string; modes: RenderMode[] };

/** Every app the picker offers: coded ones and Simple ones, merged by id. */
export const appChoices = (library: ScreenshotLibrary): AppChoice[] => {
  const ids = [...new Set([...Object.keys(coded), ...Object.keys(library)])];
  return ids.map((id) => ({
    id,
    label: coded[id]?.label ?? library[id].label,
    modes: [...(coded[id] ? (['perfect'] as const) : []), ...(library[id] ? (['simple'] as const) : [])],
  }));
};
