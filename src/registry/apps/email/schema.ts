import { z } from 'zod';

export const emailSchema = z.object({
  appName: z.string().meta({ title: 'App name' }),
  account: z.string().meta({ title: 'Account address' }),
  composeOpen: z.boolean().meta({ title: 'Compose window open at the start' }),
  inbox: z
    .array(
      z.object({
        from: z.string().meta({ title: 'From' }),
        subject: z.string().meta({ title: 'Subject' }),
        preview: z.string().meta({ title: 'Preview' }),
        time: z.string().meta({ title: 'Time' }),
        unread: z.boolean().meta({ title: 'Unread' }),
      }),
    )
    .meta({ title: 'Inbox (the first one is open)' }),
  openBody: z.string().meta({ title: 'Body of the open message', multiline: true }),
  openAddress: z.string().meta({ title: 'Sender address of the open message' }),
});
export type EmailProps = z.infer<typeof emailSchema>;
