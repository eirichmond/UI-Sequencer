import { z } from 'zod';
import { browserChromeSchema } from './chrome';

export const browserSchema = browserChromeSchema.extend({
  tabTitle: z.string().meta({ title: 'Tab title' }),
  heading: z.string().meta({ title: 'Page heading' }),
  body: z.string().meta({ title: 'Page text', multiline: true }),
});
export type BrowserProps = z.infer<typeof browserSchema>;
