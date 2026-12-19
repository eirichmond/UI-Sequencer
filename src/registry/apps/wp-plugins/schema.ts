import { z } from 'zod';
import { browserChromeSchema } from '../browser/chrome';

export const wpPluginsSchema = browserChromeSchema.extend({
  siteName: z.string().meta({ title: 'Site name' }),
  username: z.string().meta({ title: 'Logged-in user' }),
  uploadOpen: z
    .boolean()
    .meta({ title: 'Upload panel open at the start (the plugin cards line up with this)' }),
  zipFile: z.string().meta({ title: 'File chosen by Browse…' }),
  plugins: z
    .array(
      z.object({
        name: z.string().meta({ title: 'Name' }),
        description: z.string().meta({ title: 'Description', multiline: true }),
        author: z.string().meta({ title: 'Author' }),
        updated: z.string().meta({ title: 'Last updated' }),
        installs: z.string().meta({ title: 'Active installations' }),
      }),
    )
    .meta({ title: 'Plugin cards (the first two are clickable)' }),
});
export type WpPluginsProps = z.infer<typeof wpPluginsSchema>;
export type WpPluginCard = WpPluginsProps['plugins'][number];
