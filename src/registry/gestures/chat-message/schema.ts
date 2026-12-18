import { z } from 'zod';

export const chatMessageSchema = z.object({
  userText: z.string().meta({ title: 'Your message (empty: send what is in the input)', multiline: true }),
  /** Takes the message from this input and clears it, as if sent. Empty for none. */
  fromInput: z.string().meta({ title: 'Clear this input when sent (target name)' }),
  reply: z.string().meta({ title: 'Assistant reply (empty for none)', multiline: true }),
  replyDelaySec: z.number().min(0).max(10).meta({ title: 'Pause before the reply (s)' }),
  showThinking: z.boolean().meta({ title: 'Show thinking dots during the pause' }),
  tokensPerSec: z.number().min(1).max(100).meta({ title: 'Reply speed (words per second)' }),
});
export type ChatMessageProps = z.infer<typeof chatMessageSchema>;
