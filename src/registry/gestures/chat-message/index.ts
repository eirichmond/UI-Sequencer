import { defineGesture } from '../../types';
import { chatMessageSchema, type ChatMessageProps } from './schema';
import { applyChatMessage, replySeconds } from './apply';

export default defineGesture<ChatMessageProps>({
  id: 'chat-message',
  label: 'Chat message',
  schema: chatMessageSchema,
  defaultProps: {
    userText: '',
    fromInput: 'promptInput',
    reply: '',
    replyDelaySec: 0.8,
    showThinking: true,
    tokensPerSec: 14,
  },
  needsTarget: false,
  allowedTargetKinds: ['region'],
  minDurationSec: (p) => Math.max(0.2, replySeconds(p) + 0.2),
  apply: applyChatMessage,
});
