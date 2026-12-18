import { DEFAULT_WINDOW_RECT } from '../../../scene/ui';
import type { AppLayout } from '../../types';
import type { TextStyle } from '../../../text/layout';
import { contentRect } from '../layout';
import type { AiChatProps } from './schema';

/**
 * Static layout map, in desktop coordinates. The component positions its
 * elements from these same numbers, so targets always match what's drawn.
 */
export const SIDEBAR_W = 280;
export const HEADER_H = 64;
export const PROMPT_W = 820;
export const PROMPT_H = 152;
export const PROMPT_BOTTOM = 28;
export const SEND = 40;

/** Typed prompt text: 3 lines visible, then it scrolls. */
export const PROMPT_TEXT: TextStyle = { fontSize: 18, fontWeight: 400, lineHeight: 28 };

export const aiChatLayout = (props: AiChatProps): AppLayout => {
  const window = DEFAULT_WINDOW_RECT;
  const c = contentRect(window);
  const mainX = c.x + SIDEBAR_W;
  const mainW = c.w - SIDEBAR_W;
  const box = { x: mainX + (mainW - PROMPT_W) / 2, y: c.y + c.h - PROMPT_BOTTOM - PROMPT_H, w: PROMPT_W, h: PROMPT_H };
  return {
    window,
    title: props.appName,
    targets: {
      promptBox: box,
      promptInput: { x: box.x + 22, y: box.y + 16, w: box.w - 44, h: 3 * PROMPT_TEXT.lineHeight },
      sendButton: { x: box.x + box.w - 16 - SEND, y: box.y + box.h - 14 - SEND, w: SEND, h: SEND },
      messageList: { x: box.x, y: c.y + HEADER_H + 16, w: PROMPT_W, h: box.y - (c.y + HEADER_H + 16) - 16 },
    },
    textStyles: { promptInput: PROMPT_TEXT },
  };
};
