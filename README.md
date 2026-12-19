# UI Sequence Builder

Make screen-recording-style clips of Mac apps without recording a screen.
Built with Remotion v4, Vite, React and TypeScript. See `PRD.md` for the full brief.

**Status: all 9 phases built.** App and gesture registries, the
cursor-move, click, type-text, chat-message, scroll and camera gestures, the
timing/weight engine, handles, a blinking caret, the camera (zoom to, follow,
reset), Simple mode (screenshot apps built in the hotspot editor with no code,
resolution warnings), multiple sequences with numbered export, and four Perfect
apps, each in light and dark:

- **AI chat** (Parley): prompt input, send button, streamed replies.
- **Code editor** (Lathe): file tree, tabs, line numbers, Shiki syntax
  highlighting (PHP, JS, TS, TSX, CSS, JSON, Bash, HTML) in JetBrains Mono, and a
  terminal. Type into `editor` or `terminal`; a chat-message with "Clear this
  input when sent" set to `terminal` runs the command and prints the reply as
  output.
- **Email** (Postling): sidebar, inbox, open message, and a compose window that
  opens when `composeButton` is clicked and closes with a "Message sent" toast
  on `sendButton`.
- **Spreadsheet** (Tabulate): A to K by 20 rows, formula bar, cells addressed as
  `cell:B3`. Formulas: SUM, AVERAGE, MIN, MAX, COUNT, ROUND, + - * / ^ and cell
  references. Typing into `formulaBar` edits the last clicked cell.

Examples: `projects/three-apps.json` (chat, then code editor, then spreadsheet)
and `projects/email-demo.json`.

Guides: [adding a gesture](docs/adding-a-gesture.md),
[adding a Perfect app](docs/adding-a-perfect-app.md),
[adding a Simple app](docs/adding-a-simple-app.md). `CLAUDE.md` holds the
architecture and rules for future Claude Code sessions.

## Requirements

- macOS, Node.js 22.12 or newer (Vite 8 needs 20.19+ / 22.12+), ffmpeg not needed.
- The first export downloads Remotion's Chrome Headless Shell (about 100 MB)
  from remotion.media. After that it works offline.

## Run it

```bash
npm install
npm run dev
```

- Editor: http://localhost:5173
- Render server: http://localhost:3101 (the editor talks to it through `/api`)

Edit a field on the right, the preview updates. **Export** writes MP4s to
`out/<project-name>/01-<sequence-name>.mp4`. **Save** writes `projects/<file>.json`.

In the editor:

- **Undo / redo**: the arrows in the top bar, ⌘Z and ⇧⌘Z. Typing or scrubbing
  in one field counts as one step.
- **Reorder** sequences and actions by dragging the ⋮⋮ grip (the arrows still work).
- **New**, **Load** (the project menu), **Save** (⌘S) and **Save as…**. Loading or
  starting a new project with unsaved changes asks first, and Save as won't
  overwrite an existing file.
- **Export** lists the files it will write and warns, before you start, about
  anything that will look soft at the chosen resolution or actions that will be
  squashed. Esc closes it.

## Generate sequences from a description

**Generate…** in the top bar opens a box where you describe a clip ("In Parley,
dark style: ask how to register a custom post type and show a short reply").
Claude writes the sequence, the render server checks it (schema, app, style,
targets, gesture props, and that the duration fits the actions) and sends any
problems back to Claude to fix, up to three tries. Valid sequences are added
after the selected one as a single undo step.

Two ways to reach Claude, chosen under **Settings** in that box:

- **Claude Code on this Mac (default).** The server runs your installed
  `claude` CLI headless (`claude -p`, no tools, in an empty temp folder), so it
  uses the Claude plan Claude Code is signed in with. Install Claude Code and
  run `claude` once to sign in. The app never handles your Claude login. If
  `claude` isn't on the server's PATH, start it with `CLAUDE_CLI_PATH=/path/to/claude`.
  `ANTHROPIC_API_KEY` is removed from the CLI's environment so it always uses
  your plan.
- **Claude API.** Uses an Anthropic API key, from `ANTHROPIC_API_KEY` or saved
  in the box. A saved key lives in `ai-settings.local.json` in the repo root
  (git-ignored, readable only by you) and never goes back to the browser.
  Model: `claude-opus-5-5`, or set `AI_MODEL`.

The prompt is built from the app and gesture registries (`src/ai/`), so new
apps, Simple apps and gestures are offered to Claude without any changes here.

## Other commands

| Command | What it does |
| --- | --- |
| `npm run verify:match` | Renders a sequence and compares preview frames with the renderer and the MP4 |
| `npm test` | Vitest unit tests |
| `npm run typecheck` | TypeScript, editor and server |
| `npm run lint` | ESLint (also bans `setTimeout`, `Date.now`, `Math.random` in composition code) |
| `npm run studio` | Remotion Studio, handy for debugging a composition on its own |
| `npx tsx scripts/generate-wallpaper.ts` | Regenerates the default 5120x2880 wallpaper |

## How it fits together

```
projects/*.json        the project (single source of truth, validated by src/schema/project.ts)
src/schema/            Zod schema for Project, Sequence, Action, CameraMove
src/lib/               pure helpers: timing (seconds -> frames, handles), start-state resolution, export naming
src/registry/apps/     one folder per Perfect app (index.ts registers it); apps/index.ts lists them
src/registry/gestures/ one folder per gesture; gestures/index.ts lists them
src/engine/            timing (weights, minimums), and stateAtFrame: the pure scene state at any frame
src/camera/            camera maths (clamping, zoom-to framing, easing) and the pre-computed camera path
src/scene/             desktop: wallpaper, menu bar, dock, window frame, SVG cursor, fonts
src/remotion/          compositions: Sequence (one clip) and AllSequences (hard cuts via <Series>)
src/editor/            Vite + React editor: Player preview, settings panel, export dialog (Zustand store)
server/                Express render server: bundles src/remotion, renderMedia, progress over SSE
scripts/               wallpaper generator, preview/export match check
public/                fonts (Inter) and wallpapers, served to both the Player and the renderer
```

Key decisions:

- **One code path.** The editor builds the composition input with the same
  functions the render server uses (`src/lib/resolve.ts`), so the Player shows
  exactly what gets exported.
- **Compositions are always 1920x1080 desktop coordinates.** A 4K export is the
  same layout rendered at 2x device scale (`renderMedia({ scale: 2 })`), so DOM
  text and SVG stay sharp instead of being upscaled.
- **Scoped CSS reset.** The editor page and Remotion's render page have different
  default CSS. `src/scene/Desktop.tsx` pins box-sizing, margins, font, line
  height and so on for everything inside a scene, so both draw identical pixels.
- **Each sequence renders alone.** A sequence's composition only gets its own
  data plus its resolved starting cursor and camera (`match-previous` is
  resolved before rendering).
- **Fonts** load from `public/fonts` through `@remotion/fonts`, so the renderer
  waits for them.

- **Targets** come from a static layout map per app (`layout.ts`), in desktop
  coordinates. The app's component positions its elements from the same
  numbers, so a gesture always lands where the element is drawn.
- **State is recomputed from scratch for every frame** (`src/engine/state.ts`):
  finished actions run at progress 1, the current one at its progress. No
  frame depends on an earlier one.

- **Text layout is pure maths** (`src/text/layout.ts`), from Inter's glyph
  widths in `src/text/inter-metrics.json`. Typed text is drawn line by line from
  that layout and the caret is placed with it, so they can't disagree, and Node
  gets the same answer as the browser. Text drawn this way has kerning and
  ligatures off (`textCss`) so the browser matches the table.
  Regenerate with `npx tsx scripts/generate-font-metrics.ts` if the fonts change.

- **Camera path is pre-computed** once per sequence (`src/camera/path.ts`), from
  frame 0, as a pure function of the project data. Follow smoothing needs the
  previous frame, so it's done here, not at render time; each frame just looks
  its camera up. The camera is a plain CSS transform (no `will-change`) so
  Chrome rasters text at the zoomed size. `projects/sharpness-check.json`
  exports 200% and 400% clips to check this.
- **Simple apps are data.** `library/screenshot-apps/<id>/app.json` plus one
  image per style. `screenshotAppModule()` turns one into an ordinary app module,
  so hotspots are targets and every gesture and camera move works unchanged. The
  definition travels in the render props (the renderer never reads the library),
  and the render server copies the images into the bundle's static folder for
  each export. Give a Simple app the same id and hotspot names as a coded app and
  a sequence can switch between Perfect and Simple without touching its actions.
- **Simple-mode sharpness.** The screenshot is drawn at its point size on the
  1920 desktop (a Retina capture has about 1.5 to 1.8 pixels per desktop pixel),
  so it's sharp up to about 150 to 180% zoom at 1080p but soft at 4K. The
  hotspot editor and the sequence panel both say where that limit is.

## Folders you'll fill

- `reference/ui/<app>/*.png`: design references for Perfect apps (never exported).
- `library/screenshot-apps/<id>/`: Simple-mode apps, made by the hotspot editor (App picker, "+ New Simple app").
- `public/wallpapers/*.jpg`: selectable wallpapers. Use 3840x2160 or bigger so zooms stay sharp.

## Troubleshooting

- `REMOTION_BROWSER_EXECUTABLE=/path/to/chrome-headless-shell npm run dev` makes
  the render server use a browser you already have instead of downloading one.
- Render server on another port: `RENDER_SERVER_PORT=4000`, and change the proxy
  port in `vite.config.ts` to match.
