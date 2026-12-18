import { describe, expect, it } from 'vitest';
import { applyChatMessage, tokenEnds } from './apply';
import { blankState, gestureCtx } from '../testing';
import type { ChatMessageProps } from './schema';
import type { TargetRect } from '../../types';

const input: TargetRect = {
  name: 'promptInput',
  kind: 'text-input',
  x: 0,
  y: 0,
  w: 400,
  h: 84,
  textStyle: { fontSize: 18, fontWeight: 400, lineHeight: 28 },
};
const props: ChatMessageProps = {
  userText: '',
  fromInput: 'promptInput',
  reply: 'One two three four',
  replyDelaySec: 1,
  showThinking: true,
  tokensPerSec: 2,
};
const prev = blankState({ app: { inputs: { promptInput: 'Hi there' }, messages: [], scroll: {}, focused: 'promptInput' } });
// 120 frames at 30fps = 4s.
const run = (progress: number, p = props) =>
  applyChatMessage(gestureCtx(p, { progress, prev, durationFrames: 120, targets: [input] }));

describe('chat-message', () => {
  it('sends what is in the input and clears it', () => {
    const s = run(0.01);
    expect(s.app.messages[0]).toMatchObject({ role: 'user', text: 'Hi there' });
    expect(s.app.inputs.promptInput).toBe('');
    expect(s.caret).toMatchObject({ target: 'promptInput', x: 0 });
  });
  it('shows thinking dots during the pause', () => {
    expect(run(0.2).app.messages[1]).toMatchObject({ role: 'assistant', thinking: true });
  });
  it('streams the reply token by token', () => {
    expect(tokenEnds('One two three four')).toEqual([4, 8, 14, 18]);
    expect(run(0.3).app.messages[1]).toMatchObject({ visibleChars: 4 }); // 1.2s: first word
    expect(run(0.5).app.messages[1]).toMatchObject({ visibleChars: 14 }); // 2.0s: three words
    expect(run(1).app.messages[1].visibleChars).toBeUndefined(); // complete
  });
  it('can send a given message instead of the input', () => {
    expect(run(0.01, { ...props, userText: 'Other', fromInput: '' }).app.messages[0].text).toBe('Other');
  });
});
