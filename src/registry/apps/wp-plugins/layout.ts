import type { AppLayout, AppState, Rect } from '../../types';
import { textWidth, type TextStyle } from '../../../text/layout';
import { browserWindow, chromeTargets, pageRect } from '../browser/chrome';
import { clickCount } from '../wp/common';
import type { WpPluginsProps } from './schema';

export const ADMIN_BAR_H = 40;
export const MENU_W = 200;
export const MAIN_PAD = 30;
export const TITLE_TEXT: TextStyle = { fontSize: 28, fontWeight: 400, lineHeight: 40 };
export const SEARCH_TEXT: TextStyle = { fontSize: 17, fontWeight: 400, lineHeight: 24, wrap: false };
export const UPLOAD_SECTION_H = 296;
export const CLOSED_SECTION_H = 82;
export const CARD_GAP = 26;
export const CARD_H = 380;
export const FILTER_H = 60;
export const SEARCH_W = 320;
export const KEYWORD_W = 130;
export const MENU_ITEM_H = 44;

/** Every rect on the Add Plugins page, in desktop coordinates. Pure. The cards
 *  sit below the upload panel when `uploadOpen` is set, so that's what decides
 *  where their targets are. */
export const wpPluginsRects = (props: WpPluginsProps) => {
  const window = browserWindow();
  const page = pageRect(window);
  const main = { x: page.x + MENU_W + MAIN_PAD, w: page.w - MENU_W - MAIN_PAD * 2 };
  const top = page.y + ADMIN_BAR_H;
  const titleW = Math.ceil(textWidth('Add Plugins', TITLE_TEXT));
  const title = { x: main.x, y: top + 22, w: titleW, h: TITLE_TEXT.lineHeight };
  const uploadButton = { x: main.x + titleW + 16, y: top + 21, w: 150, h: 42 };
  const box = { x: main.x + (main.w - 620) / 2, y: top + 146, w: 620, h: 110 };
  const browseButton = { x: box.x + 40, y: box.y + 33, w: 100, h: 44 };
  const installNow = { x: box.x + box.w - 40 - 140, y: box.y + 31, w: 140, h: 48 };

  const contentTop = top + (props.uploadOpen ? UPLOAD_SECTION_H : CLOSED_SECTION_H);
  const intro = { x: main.x, y: contentTop, w: main.w, h: 26 };
  const filter = { x: main.x, y: contentTop + 44, w: main.w, h: FILTER_H };
  const keyword = { x: filter.x + filter.w - 14 - KEYWORD_W, y: filter.y + 9, w: KEYWORD_W, h: 42 };
  const searchBox = { x: keyword.x - 12 - SEARCH_W, y: filter.y + 9, w: SEARCH_W, h: 42 };
  const colW = (main.w - CARD_GAP) / 2;
  const cardY = filter.y + filter.h + CARD_GAP;
  const card = (i: number): Rect => ({
    x: main.x + (i % 2) * (colW + CARD_GAP),
    y: cardY + Math.floor(i / 2) * (CARD_H + CARD_GAP),
    w: colW,
    h: CARD_H,
  });
  const installButton = (c: Rect): Rect => ({ x: c.x + c.w - 24 - 124, y: c.y + 24, w: 124, h: 44 });

  // The page WordPress shows after an upload.
  const resultTitle = { x: main.x, y: top + 22, w: main.w, h: TITLE_TEXT.lineHeight };
  const activateButton = { x: main.x, y: top + 22 + 40 + 24 + 3 * 32 + 20, w: 170, h: 44 };

  const menuItem = (i: number, gaps: number): Rect => ({
    x: page.x,
    y: top + 12 + i * MENU_ITEM_H + gaps * 12,
    w: MENU_W,
    h: MENU_ITEM_H,
  });
  return {
    window,
    page,
    main,
    top,
    title,
    uploadButton,
    uploadText: { x: main.x, y: top + 96, w: main.w, h: 28 },
    box,
    browseButton,
    installNow,
    intro,
    filter,
    searchBox,
    keyword,
    search: { x: searchBox.x + 12, y: searchBox.y + (42 - SEARCH_TEXT.lineHeight) / 2, w: SEARCH_W - 24, h: SEARCH_TEXT.lineHeight },
    card,
    installButton,
    resultTitle,
    activateButton,
    menuItem,
  };
};

/** Menu rows: label, gaps above (separators), and whether it's the open section. */
export const MENU = [
  { label: 'Dashboard', gaps: 0 },
  { label: 'Posts', gaps: 1 },
  { label: 'Media', gaps: 1 },
  { label: 'Pages', gaps: 1 },
  { label: 'Comments', gaps: 1 },
  { label: 'Appearance', gaps: 2 },
  { label: 'Plugins', gaps: 2 },
] as const;
export const SUBMENU = ['Installed Plugins', 'Add Plugin'] as const;
export const SUBMENU_ITEM_H = 38;
export const MENU_AFTER = ['Users', 'Tools', 'Settings', 'Collapse Menu'] as const;

export const wpPluginsLayout = (props: WpPluginsProps): AppLayout => {
  const r = wpPluginsRects(props);
  const chrome = chromeTargets(r.window);
  const pluginsItem = r.menuItem(6, 2);
  const card0 = r.card(0);
  const card1 = r.card(1);
  // Card regions stop at the bottom of the page, where the cards are cut off.
  const visible = (c: Rect): Rect => ({ ...c, h: Math.max(0, Math.min(c.h, r.page.y + r.page.h - c.y)) });
  return {
    window: r.window,
    title: `Add Plugins ‹ ${props.siteName}`,
    appName: props.browserName,
    frameless: true,
    targets: {
      ...chrome.targets,
      uploadPluginButton: r.uploadButton,
      browseButton: r.browseButton,
      installNowButton: r.installNow,
      activatePluginButton: r.activateButton,
      searchField: r.search,
      installButton1: r.installButton(card0),
      installButton2: r.installButton(card1),
      pluginCard1: visible(card0),
      pluginCard2: visible(card1),
      pluginsMenu: pluginsItem,
      installedPluginsMenu: { x: r.page.x, y: pluginsItem.y + MENU_ITEM_H + 6, w: MENU_W, h: SUBMENU_ITEM_H },
      uploadPanel: r.box,
    },
    textStyles: { ...chrome.textStyles, searchField: SEARCH_TEXT },
  };
};

/** What the page shows, from the clicks so far. */
export const wpPluginsState = (props: WpPluginsProps, state: AppState) => {
  const clicked = state.clicked ?? [];
  const uploadOpen = props.uploadOpen !== (clickCount(clicked, 'uploadPluginButton') % 2 === 1);
  const browse = clicked.indexOf('browseButton');
  const fileChosen = browse >= 0;
  const installed = fileChosen && clicked.lastIndexOf('installNowButton') > browse;
  return {
    uploadOpen,
    fileChosen,
    installed,
    cardInstalled: [clicked.includes('installButton1'), clicked.includes('installButton2')],
  };
};
