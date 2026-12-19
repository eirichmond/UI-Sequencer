import { defineApp } from '../../types';
import { wpPluginsSchema, type WpPluginsProps } from './schema';
import { wpPluginsLayout } from './layout';
import { WpPlugins } from './WpPlugins';
import { chromeDefaults, chromePalette, chromeTargetDefs } from '../browser/chrome';
import { WP } from '../wp/common';

export default defineApp<WpPluginsProps>({
  id: 'wp-plugins',
  label: 'WordPress Add Plugins (browser)',
  modes: ['perfect'],
  styles: [
    { id: 'light', label: 'Light browser' },
    { id: 'dark', label: 'Dark browser' },
  ],
  schema: wpPluginsSchema,
  defaultProps: {
    ...chromeDefaults,
    url: 'example.com/wp-admin/plugin-install.php',
    siteName: 'My Site',
    username: 'admin',
    uploadOpen: true,
    zipFile: 'my-plugin.zip',
    plugins: [
      {
        name: 'Quillroom: Distraction-Free Writing',
        description: 'A calm, full-screen writing space for your posts. Paste from any word processor and publish clean blocks.',
        author: 'Hollow Oak',
        updated: '1 day ago',
        installs: 'Less Than 10',
      },
      {
        name: 'Motionkit: Block Animations',
        description: 'Animate any block without code: on load or on scroll, hover and click effects, presets or your own keyframes.',
        author: 'Pedro',
        updated: '2 days ago',
        installs: 'Less Than 10',
      },
      {
        name: 'Tidy Forms',
        description: 'Simple contact forms that just work.',
        author: 'Fieldnote',
        updated: '1 week ago',
        installs: '1,000+',
      },
      {
        name: 'Snapshot Backups',
        description: 'Scheduled backups to your own storage.',
        author: 'Keepsafe',
        updated: '3 weeks ago',
        installs: '10,000+',
      },
    ],
  },
  targets: [
    { name: 'uploadPluginButton', kind: 'button', label: 'Upload Plugin button' },
    { name: 'browseButton', kind: 'button', label: 'Browse… (chooses the zip)' },
    { name: 'installNowButton', kind: 'button', label: 'Install now (upload)' },
    { name: 'activatePluginButton', kind: 'button', label: 'Activate Plugin (after upload)' },
    { name: 'searchField', kind: 'text-input', label: 'Search Plugins field' },
    { name: 'installButton1', kind: 'button', label: 'First card: Install now' },
    { name: 'installButton2', kind: 'button', label: 'Second card: Install now' },
    { name: 'pluginCard1', kind: 'region', label: 'First plugin card' },
    { name: 'pluginCard2', kind: 'region', label: 'Second plugin card' },
    { name: 'uploadPanel', kind: 'region', label: 'Upload panel' },
    { name: 'pluginsMenu', kind: 'button', label: 'Plugins menu item' },
    { name: 'installedPluginsMenu', kind: 'button', label: 'Installed Plugins menu item' },
    ...chromeTargetDefs,
  ],
  layout: wpPluginsLayout,
  caretColour: (style, target) => (target === 'addressBar' ? chromePalette(style).text : WP.text),
  initialState: (props) => ({ inputs: { addressBar: props.url } }),
  Component: WpPlugins,
});
