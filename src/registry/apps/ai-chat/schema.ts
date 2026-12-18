import { z } from 'zod';

export const aiChatSchema = z.object({
  appName: z.string().meta({ title: 'App name' }),
  modelLabel: z.string().meta({ title: 'Model label' }),
  placeholder: z.string().meta({ title: 'Prompt placeholder' }),
  welcome: z.string().meta({ title: 'Welcome heading (empty chat)' }),
  conversations: z.array(z.string()).meta({ title: 'Sidebar conversations' }),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']).meta({ title: 'Role' }),
        text: z.string().meta({ title: 'Text', multiline: true }),
      }),
    )
    .meta({ title: 'Messages already in the chat' }),
});
export type AiChatProps = z.infer<typeof aiChatSchema>;
