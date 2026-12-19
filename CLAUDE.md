# UI Sequence Builder: notes for Claude

A local tool that turns a project file (sequences of fake-app UI actions:
cursor moves, clicks, typing, chat replies, camera zooms) into numbered MP4
clips for a video editor. Remotion renders it; a Vite + React editor previews
it with `@remotion/player`; an Express server exports it.

`PRD.md` is the original brief and still the spec. `README.md` explains how to
run it and the main design decisions. The three guides in `docs/` show how to
add a gesture, a Perfect app and a Simple app. Read the matching guide before
doing any of those.

## Commands

```bash
npm install
npm run dev            # editor on :5173 and render server on :3101
npm test               # vitest
npm run typecheck
npm run lint
npm run verify:match -- projects/<file>.json <sequence index>   # preview vs renderer vs MP4
```

Run tests, typecheck and lint before calling anything done. For anything that
changes what's drawn, also run `verify:match` on a sequence that uses it. It
must pass.

## Rules that must not break

These come from the brief. Lint enforces some of them, and the rest are on you.

1. **Compositions are pure functions of the frame.** In `src/scene`,
   `src/remotion`, `src/registry` and `src/camera`: no `setTimeout`,
   `setInterval`, `requestAnimationFrame`, `Date.now()` or `Math.random()`. Use
   remotion's `random(seed)`, `staticFile()` and `<Img>`. No CSS transitions or
   animations.
2. **State is recomputed from scratch for every frame** (`src/engine/state.ts`).
   Gesture `apply()` functions are pure: `(progress, prev state, props, target)`
   in, new state out. Apps never animate or keep state. They draw from props,
   state and style.
3. **The camera path is pre-computed** per sequence (`src/camera/path.ts`).
   Nothing may depend on the previously rendered frame.
4. **A sequence renders identically alone and inside All sequences.** A
   sequence's composition gets only its own data plus its resolved start
   (`src/lib/resolve.ts`). The editor and the render server build inputs with
   the same functions.
5. **Desktop coordinates are always 1920x1080.** 4K is `renderMedia` scale 2.
   Target rects from an app's `layout()` are in desktop pixels, and its
   component must draw elements exactly there (`toLocal`).
6. **Text that a caret follows** goes through `src/text/layout.ts`
   (`textBoxView`, `TypedText`, `textCss`). It uses the glyph-width table in
   `src/text/inter-metrics.json`, with kerning and ligatures off, so Node and the
   browser agree. Fonts load through `@remotion/fonts` (`src/scene/fonts.ts`).
   Typed text is Inter, or JetBrains Mono when the style says `font: 'mono'`.
   After changing a font file, regenerate the table with
   `npx tsx scripts/generate-font-metrics.ts`.
7. **No hard-coded lists of apps or gestures** outside
   `src/registry/apps/index.ts` and `src/registry/gestures/index.ts`. Simple
   apps are data in `library/screenshot-apps/<id>/app.json` and are never listed
   in code.
8. **No transitions or fades** between or inside clips. The editor handles those.
9. **Invented app names only** (Parley, Lathe, Postling, Tabulate, Inkwell). No
   real logos, brand names or trademarked UI.
10. **Don't add features beyond the brief without asking.** Suggest them at the
    end of a piece of work instead.
11. **Don't use `will-change`** or anything else that makes Chrome rasterise
    at 1x and scale up. Zoomed text must stay sharp.

## Where things are

```
projects/*.json          projects (validated by src/schema/project.ts)
src/schema/              Zod schema: Project, Sequence, Action, CameraMove
src/registry/types.ts    AppModule, GestureModule, AppState, SceneState contracts
src/registry/apps/       one folder per Perfect app + screenshot/ (Simple apps); browser/ is the shared web-page window
src/registry/gestures/   one folder per gesture; testing.ts has test helpers
src/engine/              timeline (weights, minimum durations), stateAtFrame
src/camera/              camera maths and the pre-computed path
src/text/                text layout, caret, font metrics, Shiki highlighting
src/scene/               desktop, menu bar, dock, window frame, cursor, fonts
src/remotion/            Sequence and AllSequences compositions
src/lib/                 timing, start resolution, export naming, resolution warnings
src/editor/              the editor (Zustand store with undo/redo in store.ts)
server/                  render server: bundling, renderMedia, SSE progress, library
library/screenshot-apps/ Simple apps (data + images)
docs/                    how-to guides
```

## Working conventions

- British English in UI text and docs. No em-dashes.
- Code style: single quotes, two-space indent, lines up to about 120
  characters. There's no Prettier config, so don't reformat files you aren't
  changing.
- Zod 4: field labels come from `.meta({ title })`, and `multiline: true` gives
  a text area. The editor's forms are generated from the schemas
  (`src/editor/AutoForm.tsx`), so a new prop needs no editor code.
- Put tests next to the code (`*.test.ts`). Gesture `apply` functions, timing,
  camera paths and text layout all have tests, so keep it that way.
- Remotion packages are pinned to one exact version. Upgrade them together.
- `out/` (exports) and `_to_delete/` are git-ignored.
