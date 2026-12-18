import type { ChatMessage, GestureContext, SceneState } from '../../types';
import { caretFor } from '../../../text/caret';
import type { ChatMessageProps } from './schema';

/** Character index after each token (a word plus its trailing whitespace). */
export const tokenEnds = (text: string): number[] => {
  const ends: number[] = [];
  const re = /\s*\S+\s*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) ends.push(m.index + m[0].length);
  return ends;
};

export const replySeconds = (p: ChatMessageProps) => (p.reply ? p.replyDelaySec + tokenEnds(p.reply).length / p.tokensPerSec : 0);

export const applyChatMessage = (ctx: GestureContext<ChatMessageProps>): SceneState => {
  const { progress, props, prev, fps, durationFrames, startFrame, seed, targetByName } = ctx;
  const elapsed = progress >= 1 ? Infinity : (progress * durationFrames) / fps;
  const messages: ChatMessage[] = [...prev.app.messages];
  const app = { ...prev.app, messages };
  let caret = prev.caret;

  const input = props.fromInput ? targetByName(props.fromInput) : undefined;
  const userText = props.userText || (input ? (prev.app.inputs[input.name] ?? '') : '');
  if (userText) {
    messages.push({ id: `${seed}:user`, role: 'user', text: userText });
    if (input) {
      app.inputs = { ...prev.app.inputs, [input.name]: '' };
      if (prev.app.focused === input.name) caret = caretFor(input, '', startFrame);
    }
  }

  if (props.reply) {
    const id = `${seed}:reply`;
    if (elapsed < props.replyDelaySec) {
      if (props.showThinking) {
        messages.push({ id, role: 'assistant', text: '', thinking: true, thinkingPhase: (elapsed / 1.2) % 1 });
      }
    } else {
      const ends = tokenEnds(props.reply);
      const shown = Math.floor((elapsed - props.replyDelaySec) * props.tokensPerSec) + 1;
      const done = shown >= ends.length;
      messages.push({
        id,
        role: 'assistant',
        text: props.reply,
        visibleChars: done ? undefined : ends[Math.max(0, shown - 1)],
      });
    }
  }
  return { ...prev, app, caret };
};
