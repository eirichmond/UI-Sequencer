import { DEFAULT_WINDOW_RECT } from '../../../scene/ui';
import type { AppLayout, AppState } from '../../types';
import type { TextStyle } from '../../../text/layout';
import { contentRect } from '../layout';
import type { EmailProps } from './schema';

export const SIDEBAR_W = 230;
export const LIST_W = 420;
export const COMPOSE = { w: 640, h: 580, right: 28, head: 46, row: 46, foot: 64 };
export const FIELD_TEXT: TextStyle = { fontSize: 16, fontWeight: 400, lineHeight: 24, wrap: false };
export const BODY_TEXT: TextStyle = { fontSize: 16, fontWeight: 400, lineHeight: 25 };
export const TO_LABEL_W = 52;

export const emailLayout = (props: EmailProps): AppLayout => {
  const window = DEFAULT_WINDOW_RECT;
  const c = contentRect(window);
  const panel = { x: c.x + c.w - COMPOSE.right - COMPOSE.w, y: c.y + c.h - COMPOSE.h, w: COMPOSE.w, h: COMPOSE.h };
  const row1 = panel.y + COMPOSE.head;
  const row2 = row1 + COMPOSE.row;
  const fieldY = (rowY: number) => rowY + (COMPOSE.row - FIELD_TEXT.lineHeight) / 2;
  const bodyY = row2 + COMPOSE.row + 14;
  return {
    window,
    title: props.appName,
    targets: {
      composeButton: { x: c.x + 16, y: c.y + 16, w: SIDEBAR_W - 32, h: 46 },
      composeWindow: panel,
      toField: { x: panel.x + 16 + TO_LABEL_W, y: fieldY(row1), w: panel.w - 32 - TO_LABEL_W, h: FIELD_TEXT.lineHeight },
      subjectField: { x: panel.x + 16, y: fieldY(row2), w: panel.w - 32, h: FIELD_TEXT.lineHeight },
      bodyField: { x: panel.x + 16, y: bodyY, w: panel.w - 32, h: panel.y + panel.h - COMPOSE.foot - bodyY - 8 },
      sendButton: { x: panel.x + 16, y: panel.y + panel.h - COMPOSE.foot + 13, w: 96, h: 38 },
      messageList: { x: c.x + SIDEBAR_W, y: c.y, w: LIST_W, h: c.h },
      readingPane: { x: c.x + SIDEBAR_W + LIST_W, y: c.y, w: c.w - SIDEBAR_W - LIST_W, h: c.h },
    },
    textStyles: { toField: FIELD_TEXT, subjectField: FIELD_TEXT, bodyField: BODY_TEXT },
  };
};

const COMPOSE_TARGETS = ['composeWindow', 'toField', 'subjectField', 'bodyField', 'sendButton'];

/** The compose window opens on a click of Compose and closes on Send. */
export const composeState = (props: EmailProps, state: AppState) => {
  const order = state.clicked ?? [];
  const compose = order.lastIndexOf('composeButton');
  const send = order.lastIndexOf('sendButton');
  const open = send < 0 ? props.composeOpen || compose >= 0 : compose > send;
  return { open, sent: send >= 0 && !open };
};

export const isComposeTarget = (name: string) => COMPOSE_TARGETS.includes(name);
