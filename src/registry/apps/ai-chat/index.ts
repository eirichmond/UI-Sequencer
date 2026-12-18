import { defineApp } from '../../types';
import { aiChatSchema, type AiChatProps } from './schema';
import { aiChatLayout } from './layout';
import { AiChat } from './AiChat';
import { PALETTES } from './styles';

export default defineApp<AiChatProps>({
  id: 'ai-chat',
  label: 'AI chat',
  modes: ['perfect'],
  styles: [
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
  ],
  schema: aiChatSchema,
  defaultProps: {
    appName: 'Parley',
    modelLabel: 'Parley 3',
    placeholder: 'Ask anything',
    welcome: 'What are we working on?',
    conversations: ['Block theme colour tokens', 'Fix REST API 401', 'Plugin readme draft', 'Video script outline'],
    messages: [],
  },
  targets: [
    { name: 'promptInput', kind: 'text-input', label: 'Prompt input' },
    { name: 'sendButton', kind: 'button', label: 'Send button' },
    { name: 'messageList', kind: 'region', label: 'Message list' },
  ],
  layout: aiChatLayout,
  caretColour: (style) => PALETTES[style]?.accent ?? PALETTES.light.accent,
  Component: AiChat,
});
