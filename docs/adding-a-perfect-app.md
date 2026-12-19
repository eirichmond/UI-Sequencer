# Adding a Perfect app

A Perfect app is a coded React window: crisp at any zoom, with real text that
types and wraps. Each lives in a folder under `src/registry/apps/`. This
walkthrough builds **Notes** (shown as "Jotter"): a sidebar, a "New note"
button and a note you can type into, in light and dark. It was built, rendered
and checked exactly as written here.

If you only need a window to type and click in, a Simple app (a screenshot with
hotspots, see `adding-a-simple-app.md`) needs no code at all. Build a Perfect
app when you want sharp text at high zoom or UI that changes as you work.

## The rules

- **Apps don't animate.** No timers, no CSS transitions, no state of their own.
  The app draws from `props` (its settings), `state` (what gestures have done:
  typed text, focus, pressed button, clicks, chat messages, scroll) and
  `style` (light or dark). Gestures change `state`, frame by frame.
- **The layout is pure and in desktop coordinates.** The camera and gestures
  read target rectangles from `layout()` without rendering anything, so the
  component must draw targets exactly where `layout()` says they are.
- **Typed text goes through `TypedText`.** It uses the same line layout as the
  caret, so the caret always sits at the end of the text, wraps included.
- **Invented names only.** No real product names, logos or trademarked UI.

## 1. Files

```
src/registry/apps/notes/
  schema.ts   the app's settings (Zod), shown as a form in the panel
  layout.ts   where the window and every target are (pure)
  Notes.tsx   draws the content area
  index.ts    the module: id, styles, defaults, targets
```

## 2. Settings (`schema.ts`)

Everything you might want to change per sequence goes here. `.meta({ title })`
is the label in the panel; `multiline: true` gives a text area.

```ts
import { z } from 'zod';

export const notesSchema = z.object({
  appName: z.string().meta({ title: 'App name' }),
  notes: z.array(z.string()).meta({ title: 'Notes in the sidebar' }),
  body: z.string().meta({ title: 'Text already in the note', multiline: true }),
});
export type NotesProps = z.infer<typeof notesSchema>;
```

## 3. Layout (`layout.ts`)

`layout()` returns the window rect, the title, and a rect for every target in
desktop pixels (the desktop is always 1920x1080; 4K export scales it). Text
inputs also get a `textStyles` entry, which the caret and `TypedText` share.

```ts
import { DEFAULT_WINDOW_RECT } from '../../../scene/ui';
import type { AppLayout } from '../../types';
import type { TextStyle } from '../../../text/layout';
import { contentRect } from '../layout';
import type { NotesProps } from './schema';

export const SIDEBAR_W = 260;
export const BODY_TEXT: TextStyle = { fontSize: 18, fontWeight: 400, lineHeight: 28 };

/** Pure: every target's rect in desktop coordinates. The camera and gestures use this. */
export const notesLayout = (props: NotesProps): AppLayout => {
  const window = DEFAULT_WINDOW_RECT;
  const c = contentRect(window);
  const pad = 40;
  return {
    window,
    title: props.appName,
    targets: {
      newNoteButton: { x: c.x + 16, y: c.y + 16, w: SIDEBAR_W - 32, h: 40 },
      noteBody: { x: c.x + SIDEBAR_W + pad, y: c.y + pad, w: c.w - SIDEBAR_W - pad * 2, h: c.h - pad * 2 },
    },
    textStyles: { noteBody: BODY_TEXT },
  };
};
```

`DEFAULT_WINDOW_RECT` and `contentRect` keep the window the same size and
position as the other apps, which makes "match previous" camera starts line up
between sequences. If the window title is a document name rather than the
app's name, also return `appName` so the menu bar shows the app (see the code
editor's layout).

## 4. Drawing (`Notes.tsx`)

The component draws the content area only; the window frame and title bar are
drawn for it. `toLocal(layout, rect)` turns a desktop rect into an absolutely
positioned box inside the content area. Use `textCss()` for any text so it
renders the same in the preview and the export.

```tsx
import React from 'react';
import type { AppRenderProps } from '../../types';
import { toLocal } from '../layout';
import { TypedText } from '../TypedText';
import { textCss } from '../../../text/layout';
import { BODY_TEXT, SIDEBAR_W } from './layout';
import type { NotesProps } from './schema';

const PALETTES = {
  light: { bg: '#ffffff', sidebar: '#f4f4f5', text: '#18181b', muted: '#71717a', accent: '#d97706' },
  dark: { bg: '#18181b', sidebar: '#27272a', text: '#f4f4f5', muted: '#a1a1aa', accent: '#f59e0b' },
} as const;
export const notesPalette = (style: string) => PALETTES[style as keyof typeof PALETTES] ?? PALETTES.light;

/** Draws only from props and state. No timers, no animation: gestures change state, frame by frame. */
export const Notes: React.FC<AppRenderProps<NotesProps>> = ({ props, style, state, layout }) => {
  const p = notesPalette(style);
  const t = layout.targets;
  const pressed = state.pressed === 'newNoteButton';
  return (
    <div style={{ position: 'absolute', inset: 0, background: p.bg, color: p.text }}>
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: SIDEBAR_W, background: p.sidebar }}>
        {props.notes.map((n, i) => (
          <div key={i} style={{ ...textCss({ fontSize: 15, fontWeight: 500, lineHeight: 20 }), padding: '0 20px', marginTop: i === 0 ? 76 : 14 }}>
            {n}
          </div>
        ))}
      </div>
      <div
        style={{
          ...toLocal(layout, t.newNoteButton),
          borderRadius: 8,
          background: p.accent,
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: pressed ? 'scale(0.97)' : undefined,
          ...textCss({ fontSize: 15, fontWeight: 600, lineHeight: 20 }),
        }}
      >
        New note
      </div>
      <div style={{ ...toLocal(layout, t.noteBody), overflow: 'hidden' }}>
        <TypedText
          text={state.inputs.noteBody ?? ''}
          style={BODY_TEXT}
          box={t.noteBody}
          colour={p.text}
          placeholder="Start writing…"
          placeholderColour={p.muted}
        />
      </div>
    </div>
  );
};
```

## 5. The module (`index.ts`)

```ts
import { defineApp } from '../../types';
import { notesSchema, type NotesProps } from './schema';
import { notesLayout } from './layout';
import { Notes, notesPalette } from './Notes';

export default defineApp<NotesProps>({
  id: 'notes',
  label: 'Notes',
  modes: ['perfect'],
  styles: [
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
  ],
  schema: notesSchema,
  defaultProps: {
    appName: 'Jotter',
    notes: ['Video ideas', 'Plugin to-do', 'Meetup talk'],
    body: '',
  },
  targets: [
    { name: 'newNoteButton', kind: 'button', label: 'New note button' },
    { name: 'noteBody', kind: 'text-input', label: 'Note text' },
  ],
  layout: notesLayout,
  caretColour: (style) => notesPalette(style).accent,
  initialState: (props) => ({ inputs: { noteBody: props.body } }),
  Component: Notes,
});
```

- `targets`: what the target dropdown offers. Kinds are `text-input`,
  `button`, `region` (somewhere to point the cursor or camera) and
  `scrollable`.
- `initialState`: state before any action runs. Here it puts the `body`
  setting into the note, so typing adds to the end of it.
- Optional hooks used by the other apps: `caretHidden` (the email app hides the
  caret while the compose window is closed) and reading `state.clicked` to open
  panels or remember a selection (email's compose window, the spreadsheet's
  selected cell).

## 6. Register it

In `src/registry/apps/index.ts`, import it and add it to `codedApps`:

```ts
import notes from './notes';

export const codedApps: AppModule[] = [
  aiChat,
  codeEditor,
  email,
  spreadsheet,
  notes,
];
```

That's the only list of apps. The panel's app picker, the renderer and the
hotspot editor's "Make a Simple version" all read it.

## 7. Check it

```bash
npm run typecheck
npm run lint
npm run dev
```

In the editor, add a sequence, pick "Notes", then add a cursor-move to
`newNoteButton`, a click, a cursor-move and click on `noteBody`, and a
type-text into `noteBody` with the camera following the caret. Try both
styles. Then prove the preview and the export match:

```bash
npm run verify:match -- projects/<your-project>.json <sequence index>
```

It compares preview frames, renderer frames and the MP4, and fails if they
differ. Add a small test for anything with logic in it (the email app tests its
compose window; the spreadsheet tests its formulas and selection).

## Web pages in the browser

The `browser`, `wp-login` and `wp-plugins` apps share one browser window
(`src/registry/apps/browser/chrome.ts` and `BrowserFrame.tsx`): tabs, an
address bar you can type into, and the page underneath. To add another web
page, make an app the same way as above, but:

- extend `browserChromeSchema` for its settings and spread `chromeDefaults`
  into `defaultProps`;
- return `frameless: true`, `appName: props.browserName` and the targets and
  text styles from `chromeTargets()` in its layout, and lay the page out from
  `pageRect()`;
- draw it inside `<BrowserFrame>`, placing things with `pageLocal()` (not
  `toLocal()`, which assumes a title bar);
- add `...chromeTargetDefs` to its targets and put `props.url` into
  `inputs.addressBar` in `initialState`.

Password fields use a text style with `mask: true`: the text is drawn as dots
and the caret follows the dots.
