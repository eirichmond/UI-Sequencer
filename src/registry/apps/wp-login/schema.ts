import { z } from 'zod';
import { browserChromeSchema } from '../browser/chrome';

export const wpLoginSchema = browserChromeSchema.extend({
  siteName: z.string().meta({ title: 'Site name' }),
  username: z.string().meta({ title: 'Username already filled in' }),
  password: z.string().meta({ title: 'Password already filled in (shown as dots)' }),
  rememberMe: z.boolean().meta({ title: 'Remember Me ticked at the start' }),
  showLanguage: z.boolean().meta({ title: 'Show the language picker' }),
});
export type WpLoginProps = z.infer<typeof wpLoginSchema>;
