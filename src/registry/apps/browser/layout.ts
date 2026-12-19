import type { AppLayout } from '../../types';
import { browserWindow, chromeTargets, pageRect } from './chrome';
import type { BrowserProps } from './schema';

export const ARTICLE_W = 760;
export const HEADING_H = 56;

/** A plain article page: a heading and some paragraphs in a centred column. */
export const browserLayout = (props: BrowserProps): AppLayout => {
  const window = browserWindow();
  const page = pageRect(window);
  const chrome = chromeTargets(window);
  const x = page.x + (page.w - ARTICLE_W) / 2;
  return {
    window,
    title: props.tabTitle,
    appName: props.browserName,
    frameless: true,
    targets: {
      ...chrome.targets,
      heading: { x, y: page.y + 64, w: ARTICLE_W, h: HEADING_H },
      article: { x, y: page.y + 64 + HEADING_H + 24, w: ARTICLE_W, h: page.h - 64 - HEADING_H - 24 - 40 },
    },
    textStyles: chrome.textStyles,
  };
};
