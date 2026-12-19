import { defineApp } from '../../types';
import { browserSchema, type BrowserProps } from './schema';
import { browserLayout } from './layout';
import { Browser } from './Browser';
import { chromeDefaults, chromePalette, chromeTargetDefs } from './chrome';

export default defineApp<BrowserProps>({
  id: 'browser',
  label: 'Browser',
  modes: ['perfect'],
  styles: [
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
  ],
  schema: browserSchema,
  defaultProps: {
    ...chromeDefaults,
    url: 'example.com/blog/hello-world',
    tabTitle: 'Hello world',
    heading: 'Hello world',
    body:
      'Welcome to the site. This is a plain page to point at, or to leave by typing a new address.\n\nEdit the heading and text in the panel to make it say whatever the video needs.',
  },
  targets: [
    ...chromeTargetDefs,
    { name: 'heading', kind: 'region', label: 'Page heading' },
    { name: 'article', kind: 'region', label: 'Page text' },
  ],
  layout: browserLayout,
  caretColour: (style) => chromePalette(style).text,
  initialState: (props) => ({ inputs: { addressBar: props.url } }),
  Component: Browser,
});
