# UI Sequence Builder: Claude Code brief

Paste this into Claude Code from an empty project folder (or save it as `PRD.md` in the repo and tell Claude Code to read it). Build in the phases at the bottom and stop for review at the end of each phase.

---

## 1. What we're building

A local tool for making short screen-recording-style videos without recording a screen. I describe a sequence of scenes (an app on a Mac desktop) and actions inside each scene (cursor moves, clicks, typing into a text box, chat messages appearing, camera zooms and pans), preview it, then export video files.

Each sequence exports as its own MP4 clip. I cut the clips together and add transitions in my video editor, so **this app does not do transitions between sequences**. Its job is to produce clean clips with enough spare frames at each end for my editor to work with.

Typical use: B-roll and explainer clips for my YouTube channel, e.g. clip 1 "cursor moves to an AI prompt box, camera zooms in to 180% on the input, the prompt types out with the camera panning to follow the caret, camera eases back out as the reply streams in", clip 2 "code types itself in an editor", clip 3 "a spreadsheet cell fills in".

## 2. Stack (decided, don't change without asking)

- **Remotion v4** (React-based programmatic video) for the composition, preview and rendering.
- **Vite + React + TypeScript** for the editor app.
- **`@remotion/player`** embedded in the editor for the live preview canvas.
- Sequences in the preview are joined with `<Series>` (hard cuts). Do not install `@remotion/transitions`.
- **A small local Node/Express render server** using `@remotion/bundler` + `@remotion/renderer` (`renderMedia`) to export MP4s. The editor calls it over HTTP and shows progress via Server-Sent Events.
- **Zustand** for editor state. **Zod** for validating the project schema.
- Tailwind is fine for the editor chrome. The rendered UI mockups should use plain CSS modules or inline styles so they render identically in the Player and the renderer.
- Runs on my Mac with `npm run dev` (editor + render server together via `concurrently`). Not Electron for now; structure it so it could be wrapped in Electron later without rewrites.

Remotion licence: free for individuals and companies of up to 3 people, which covers me.

## 3. Hard rules for the rendering code

- Everything in a composition must be a **pure function of the current frame** (`useCurrentFrame`, `interpolate`, `spring`). No `setTimeout`, `setInterval`, CSS animations/transitions, `Date.now()` or unseeded `Math.random()` inside compositions. Use Remotion's `random(seed)` for any jitter.
- Use `staticFile()` for assets and `<Img>` for images so renders wait for them to load.
- Fonts loaded via `@remotion/fonts` or `@remotion/google-fonts` so the export matches the preview. Use a system-UI-alike (Inter) as default since SF Pro can't be bundled.
- Default output: 1920x1080, 30fps, H.264 MP4. Options for 60fps and 3840x2160.
- A single sequence must render identically whether it's rendered on its own or as part of the full preview. Each sequence's composition takes only its own data plus its resolved starting state (see section 4), never reads from the sequence before it at render time.
- The camera (section 6) must stay deterministic. Smoothed follow must not depend on the previous rendered frame. Either compute it in closed form, or pre-compute the whole camera path for the sequence once (pure function of the project data) and look up the value for the current frame.

## 4. Data model

A project is plain JSON, saved and loaded from disk (`/projects/*.json`). This JSON is the single source of truth: the editor edits it, the Player and renderer both read it.

```ts
type Project = {
  id: string;
  name: string;
  fps: 30 | 60;
  width: number;   // 1920
  height: number;  // 1080
  wallpaper: string;          // asset path
  defaultHandleSec: number;   // default 1.0, used when a sequence doesn't set its own
  blinkCaretInHandles: boolean; // default false
  sequences: Sequence[];
};

type Sequence = {
  id: string;
  name: string;               // used in the exported filename
  appId: string;              // key in the App registry, e.g. "ai-chat", or a Screenshot app id
  renderMode: "perfect" | "simple";   // see section 8
  appStyle: string;           // variant key the app exposes, e.g. "light", "dark"
  durationSec: number;        // length of the action part, excluding handles
  handles: {                  // still frames held before the first action and after the last
    inSec: number;            // defaults to project.defaultHandleSec
    outSec: number;
  };
  cursorStart:
    | { mode: "match-previous" }        // start where the previous sequence's cursor ended
    | { mode: "position"; x: number; y: number }
    | { mode: "hidden" };
  cameraStart:
    | { mode: "full" }                  // 100%, whole desktop in view (default)
    | { mode: "match-previous" }        // start where the previous sequence's camera ended
    | { mode: "custom"; zoom: number; centreX: number; centreY: number };
  appProps: Record<string, unknown>;    // validated by the app's own Zod schema
  actions: Action[];
};

type Action = {
  id: string;
  gestureId: string;          // key in the Gesture registry, e.g. "type-text"
  target?: string;            // named target exposed by the app, e.g. "promptInput", "sendButton"
  weight: number;             // relative share of the sequence time (default 1)
  props: Record<string, unknown>;  // validated by the gesture's Zod schema, e.g. { text: "...", cps: 18 }
  camera?: CameraMove;        // optional camera move that runs alongside this action (section 6)
};
```

**Timing:** each sequence's `durationSec` is the time for its actions. Actions share that time in proportion to their `weight`, with any gesture allowed to declare a minimum duration (e.g. typing needs `text.length / cps`). If the minimums don't fit, the editor shows a clear warning and suggests the minimum duration rather than silently squashing.

**Handles:** the rendered clip length is `handles.inSec + durationSec + handles.outSec`. During the in-handle the scene shows its opening state, completely still, with the cursor and camera at their start positions. During the out-handle it holds the final state, completely still, including the camera. No fades, no motion. The editor should show handles as a different shade on the preview scrub bar so I can see where the action starts and ends.

**Continuity:** `"match-previous"` for both cursor and camera is resolved in the editor before rendering: compute the previous sequence's final cursor position and camera state and pass them in as concrete values. That keeps each sequence renderable on its own. If the previous sequence's cursor was hidden, fall back to screen centre and show a small notice.

## 5. The two registries (this is the important bit)

I'll keep adding apps and gestures, so each one is a self-contained folder that registers itself. Adding a new one should mean adding a folder and one line in an index file, nothing else. The editor's right-hand panel builds its form fields automatically from each module's Zod schema.

Screenshot apps (section 8) are the exception: they're data, not code, and are added through the editor with no code changes at all.

```
src/
  registry/
    apps/
      ai-chat/          index.ts, AiChat.tsx, schema.ts, styles/
      email/
      spreadsheet/
      code-editor/
      screenshot/       // the generic Simple-mode app that renders any screenshot app definition
      index.ts          // exports appRegistry, merging coded apps with screenshot apps loaded from /library
    gestures/
      cursor-move/
      click/
      type-text/
      chat-message/     // a message bubble appears, optional streaming reply
      scroll/
      camera/           // camera-only move, for zooming or panning with no other action
      index.ts
  camera/               // camera maths, path pre-computation, follow logic
```

### App module contract

```ts
type AppModule<P> = {
  id: string;
  label: string;
  modes: ("perfect" | "simple")[];           // which render modes this app supports
  styles: { id: string; label: string }[];   // selectable "app style" variants
  schema: ZodType<P>;                         // props editable in the panel
  defaultProps: P;
  targets: TargetDef[];                       // named elements gestures can aim at
  Component: React.FC<AppRenderProps<P>>;     // renders the window on the desktop
};

type TargetDef = {
  name: string;                               // e.g. "promptInput"
  kind: "text-input" | "button" | "region" | "scrollable";
};

type AppRenderProps<P> = {
  props: P;
  style: string;
  state: AppState;          // derived from gestures up to the current frame (typed text, messages, focused target...)
};
```

Apps never animate themselves. They render whatever `state` says. Gestures produce that state.

**Target and caret positions:** gestures and the camera need the screen coordinates of targets, and the camera's follow mode needs the **caret position** while typing. Both must be deterministic. My preferred approach: each app exports a static layout map of target rects at a reference window size, and text inputs expose a pure `caretRect(text, inputRect, font)` function that measures text with the loaded font (canvas `measureText`, with line wrapping). Confirm or propose something better before implementing.

### Gesture module contract

```ts
type GestureModule<P> = {
  id: string;
  label: string;
  schema: ZodType<P>;
  defaultProps: P;
  needsTarget: boolean;
  allowedTargetKinds?: TargetDef["kind"][];   // e.g. type-text only offers text-input targets
  minDurationSec?: (props: P) => number;
  // Pure: given progress 0..1 through this action, return what changes.
  apply: (ctx: {
    progress: number;
    frame: number;
    fps: number;
    props: P;
    target?: TargetRect;            // resolved screen rect of the target
    prev: SceneState;               // state at the end of the previous action
  }) => SceneState;
};

type SceneState = {
  cursor: { x: number; y: number; visible: boolean; pressed: boolean; kind: "arrow" | "pointer" | "text" };
  caret?: { x: number; y: number; height: number };   // set while a text input is focused
  camera: { zoom: number; centreX: number; centreY: number };   // desktop coordinates
  app: AppState;
  effects: Effect[];                // e.g. click ripple
};
```

## 6. Camera: zoom to and pan to follow

A camera layer wraps the whole scene: wallpaper, menu bar, dock, window and cursor all sit inside it, so zooming in makes everything bigger together, cursor included. The camera is described by `zoom` (100% = whole desktop) and a `centre` point in desktop coordinates.

Camera moves are attached to actions, so they run **at the same time** as the action's gesture and share its duration. That keeps a single, simple action list rather than a separate camera timeline.

```ts
type CameraMove =
  | { mode: "hold" }                          // default: stay as you are
  | {
      mode: "zoom-to";
      zoomPercent: number;                    // e.g. 180
      anchor: "target" | "cursor" | "point";  // what to frame
      point?: { x: number; y: number };
      align: "centre" | "top" | "top-left" | "left";  // where the anchor sits in frame, e.g. "top" puts the top of the input near the top third
      paddingPx: number;                      // breathing room around the anchor
      easing: "ease-in-out" | "ease-out" | "spring";
      timing: "start" | "spread" | "end";     // do the move at the start of the action, across all of it, or at the end
    }
  | {
      mode: "follow";
      follow: "caret" | "cursor";
      zoomPercent?: number;                   // optional zoom change while following, default keep current
      deadZone: number;                       // 0..1 share of the frame the subject can move in before the camera pans
      smoothing: number;                      // 0..1, how lazily the camera catches up
      lookAhead: boolean;                     // lead slightly in the direction of typing
    }
  | {
      mode: "reset";                          // ease back to 100% full desktop
      easing: "ease-in-out" | "ease-out" | "spring";
      timing: "start" | "spread" | "end";
    };
```

Behaviour:

- **Zoom to**: e.g. on the `cursor-move` to the prompt box, `zoom-to` with `anchor: "target"`, `zoomPercent: 180`, `align: "top"`. The camera eases in to frame the input while the cursor travels there.
- **Follow**: e.g. on `type-text`, `follow: "caret"`. As the text types, the camera pans horizontally to keep the caret inside the dead zone, and pans down when the text wraps to a new line. With `follow: "cursor"`, it tracks the mouse instead.
- **Reset**: ease back out to the full desktop, e.g. on the action where the reply streams in.
- The camera never shows outside the desktop. Clamp the centre so the edges of the frame stay within the wallpaper at every zoom level.
- Zoom range 100% to 400%.
- The camera starts each sequence at its `cameraStart` and holds its last position through the out-handle.
- In the editor, show a faint rectangle on the preview for the area the camera will frame at the end of the selected action, so I can see what a zoom will show before playing it.

Sharpness:

- **Perfect apps** are DOM, so scale them with a CSS `transform` on the camera layer and keep text sharp. Don't use `will-change: transform` or anything else that makes Chrome rasterise at 1x and then scale up. Check this in the renderer at 200% and 400% in Phase 4.
- **Simple apps** are bitmaps and go soft when zoomed. The screenshot app should warn when a screenshot doesn't have enough pixels for the chosen zoom at the chosen output resolution (e.g. a window shown 1200px wide at 200% on a 1080p export needs a screenshot at least 2400px wide). The same applies to the wallpaper.
- The cursor should be an SVG so it stays sharp at any zoom.

## 7. Gestures for v1

- **cursor-move**: eased bezier path from the current position to a target or x/y, slight natural arc, configurable easing.
- **click**: press/release scale on the cursor, ripple effect, optional button pressed state in the app, optional "focus" of the target.
- **type-text**: characters appear at a configurable characters-per-second with seeded jitter, blinking caret, optional typo-and-backspace. Updates `caret` in `SceneState` every frame so the camera can follow it.
- **chat-message**: user bubble appears; optional assistant reply that streams in token by token.
- **scroll**: smooth scroll of a scrollable region.
- **camera**: a camera move with no other action, for when I just want to zoom or pan while nothing else happens.
- Switching apps is not a gesture. A different app = a new sequence = a new clip.

The cursor is a global overlay above the desktop (inside the camera layer), not part of each app. Its start position comes from the sequence's `cursorStart` setting.

The caret blink is the only thing allowed to move during handles, and only when `blinkCaretInHandles` is on (default off, because a perfectly still handle is safer for editor transitions).

## 8. Render modes: Perfect and Simple

Every app scene is rendered in one of two modes, chosen per sequence with a **Perfect / Simple** toggle next to the app picker. An app may support one or both.

### Perfect

The app is rebuilt as a React component (section 9). Sharp text at any zoom, light and dark styles, and the content can be changed through app props. More work per app.

### Simple

The app is a **screenshot I supply**, shown in a macOS window frame on the desktop, with named hotspots drawn over it. Gestures act on the hotspots. No code is needed to add one.

A screenshot app definition is JSON plus image files, stored in `/library/screenshot-apps/<id>/`:

```ts
type ScreenshotApp = {
  id: string;                     // e.g. "notion-like-editor"
  label: string;
  images: { style: string; file: string }[];   // e.g. [{ style: "light", file: "light.png" }, { style: "dark", file: "dark.png" }]
  pixelRatio: number;             // 1, 2 or 3; 2 for Retina captures
  showWindowFrame: boolean;       // add our own traffic-light frame, or false if the screenshot already includes it
  hotspots: Hotspot[];
};

type Hotspot = {
  name: string;                   // e.g. "promptInput"
  kind: "text-input" | "button" | "region" | "scrollable";
  rect: { x: number; y: number; w: number; h: number };   // in screenshot pixels
  // text-input only:
  textStyle?: {
    fontFamily: string; fontSizePx: number; fontWeight: number;
    color: string; lineHeight: number;
    paddingPx: { top: number; left: number };
    placeholderToHide?: { x: number; y: number; w: number; h: number; fill: string };  // paint over placeholder text when typing starts
  };
  // button only:
  pressedStyle?: "darken" | "lighten" | "none";
};
```

In Simple mode:

- **text-input** hotspots render live typed text over the screenshot using `textStyle`, with a caret. If the screenshot shows placeholder text, it's painted over with a solid fill the moment typing starts.
- **button** hotspots darken or lighten slightly when clicked.
- **scrollable** hotspots scroll the image area inside the rect (clipped), as long as the source image is taller than the visible region. If not, the scroll gesture is greyed out for that hotspot.
- **chat-message** in Simple mode renders generic message bubbles inside a `region` hotspot. Expose bubble colours, radius and font in the hotspot's settings so I can match the screenshot roughly.
- The screenshot is fixed. Anything outside a hotspot doesn't change.

### Hotspot editor

A small editor screen (opened from "+ New Simple app" in the app picker, or "Edit hotspots" on an existing one):

- Drop in one or more screenshots (one per style). Detect the likely pixel ratio from size and let me override it.
- Draw rectangles on the screenshot, then name each one and pick its kind. Drag to move, resize with handles, delete, duplicate.
- For text inputs: a font picker, size, weight, colour and padding, with a live preview of sample text in the box so I can get it lined up. An eyedropper to pick text and fill colours from the screenshot.
- Save writes the JSON and images to `/library/screenshot-apps/<id>/`. The app then appears in the app picker immediately, with its hotspots in the target dropdowns.
- A resolution check: show the largest zoom the screenshot supports cleanly at 1080p and at 4K.

### Upgrading Simple to Perfect

When a Simple app later gets a Perfect build, the coded app should reuse the same hotspot names as targets. Then I can flip a sequence from Simple to Perfect and its actions keep working without rewiring.

## 9. Perfect apps for v1

Four basic window mockups, each with a light and dark style, built as React components so text is crisp and animatable. **Do not** just place a screenshot and draw over it (that's what Simple mode is for).

1. **AI chat**: message list, prompt box, send button. Targets: `promptInput`, `sendButton`, `messageList`.
2. **Email**: sidebar, inbox list, open message, compose window. Targets: `composeButton`, `toField`, `subjectField`, `bodyField`, `sendButton`.
3. **Spreadsheet**: grid with column/row headers, formula bar, selectable cells. Targets: `cell:B3` style addressing, `formulaBar`.
4. **Code editor**: file tree, tabs, editor with line numbers and syntax highlighting (use a lightweight highlighter that works at render time, e.g. Shiki pre-tokenised), terminal panel. Targets: `editor`, `terminal`.

All windows sit on a macOS-style desktop: wallpaper, menu bar with clock (the clock time is a project setting, not real time), and a dock. Windows have traffic-light buttons and a soft shadow. Use generic, invented app names and icons; no real brand logos.

## 10. Reference screenshots and wallpaper

```
/reference/ui/ai-chat/*.png          design references for Perfect builds
/reference/ui/email/*.png
/reference/ui/spreadsheet/*.png
/reference/ui/code-editor/*.png
/library/screenshot-apps/<id>/       Simple-mode apps (created by the hotspot editor)
/public/wallpapers/*.jpg
```

- Screenshots in `/reference` are **design references only** for Perfect builds. Read them and match layout, spacing, type sizes and colours as closely as is sensible. They are never bundled into the output.
- If a reference folder is empty, build a clean, generic version and tell me.
- Screenshots in `/library/screenshot-apps` **are** used in the output, for Simple mode.
- Wallpapers in `/public/wallpapers` are selectable in the project settings. Include one generated gradient wallpaper as the default, generated at 3840x2160 or higher so it stays sharp when zoomed.

## 11. Editor UI

- **Left: canvas**. Remotion `<Player>` at 16:9, scaled to fit, with play/pause, scrub bar (handles shaded differently), current time and loop toggle. Toggle between **"Selected sequence"** (plays just that clip, handles included) and **"All sequences"** (plays every clip back to back with hard cuts, for a quick run-through). When an action with a camera move is selected, show the camera's end framing as a faint rectangle on the canvas.
- **Right: panel** (about 380px), scrollable:
  - Project settings: name, fps, resolution, wallpaper, menu-bar clock time, default handle length, caret blink in handles.
  - Sequence list (drag to reorder, duplicate, delete, "+ Add sequence"). Duplicating a sequence is the quickest way to make variations, so make it one click.
  - Selected sequence: name, app, **Perfect / Simple** toggle (disabled for whichever mode the app doesn't support), app style, duration, handles in/out, cursor start, camera start, app props (auto-generated form).
  - Action list for that sequence (drag to reorder, add/duplicate/delete), each with gesture type, target dropdown (from the app's targets, filtered by the gesture's allowed kinds), weight, gesture props (auto-generated form), and a collapsible **Camera** section (hold / zoom to / follow / reset with their settings). Text inputs for typed text should be multiline.
- **Top bar**: project name, Save, Load, **Run** (restart preview from 0 and play), **Export**.
- **Export dialog**:
  - Scope: **All sequences as separate clips** (default), **Selected sequence only**, or **One combined file** (hard cuts, handles included, for previewing).
  - Resolution and fps. Show a warning if any Simple app or wallpaper will be soft at the chosen resolution and zoom levels.
  - Output goes to `/out/<project-name>/` with filenames `01-<sequence-name>.mp4`, `02-<sequence-name>.mp4`, so they sort in order when I drag them into my editor.
  - Shows progress per clip and a link to open the output folder when done.
- Undo/redo for project edits.
- Validation errors shown inline next to the field, never as a crash.

## 12. Things to avoid

- No transitions between sequences, and no fades in or out of clips. My editor handles all of that.
- No animation logic inside apps.
- No camera smoothing that depends on the previous rendered frame.
- No hard-coded lists of apps or gestures anywhere outside the registry index files.
- No real company logos or trademarked UI in the Perfect apps.
- Don't add features beyond this brief without asking. Suggest them in a list at the end of a phase instead.

## 13. Phases

Stop at the end of each phase, show me how to run it, and wait.

1. **Skeleton**: Vite + Remotion + Player wired up, project JSON schema with Zod, desktop scene (wallpaper, menu bar, dock), one blank window, render server exporting a 5-second MP4. Prove preview and export match.
2. **Registries + cursor**: registry pattern for apps and gestures, global cursor overlay, `cursor-move` and `click`, the timing/weight system with min-duration warnings, handles. AI chat app (Perfect) as the first app.
3. **Typing + chat**: `type-text` (including caret position), `chat-message` with streaming reply. Full AI chat sequence working end to end, exported with handles.
4. **Camera**: camera layer, `zoom-to`, `follow` (caret and cursor), `reset`, the `camera` gesture, edge clamping, the framing rectangle in the editor. Prove sharpness at 200% and 400% in an actual export. Demo: cursor moves to the prompt box while zooming to 180%, prompt types with the camera following the caret across a line wrap, camera resets as the reply streams.
5. **Simple mode**: screenshot app module, hotspot editor, text-input overlay with placeholder hiding, button pressed state, scrollable regions, resolution warnings. Demo: build a Simple app from one of my screenshots with no code and run the same zoom-and-type sequence on it.
6. **Multiple sequences**: sequence list, "All sequences" preview with hard cuts, `cursorStart` and `cameraStart` including "match previous", per-sequence export with numbered filenames.
7. **Remaining Perfect apps**: email, spreadsheet, code editor, each matched to my reference screenshots.
8. **Editor polish**: auto-generated forms, drag reorder, duplicate, undo/redo, save/load, full export dialog with progress and warnings.
9. **Docs**: `docs/adding-a-gesture.md`, `docs/adding-a-perfect-app.md` and `docs/adding-a-simple-app.md`, each a short walkthrough using a real example, plus a `CLAUDE.md` describing the architecture and rules above so future sessions keep to them.

## 14. Done means

- I can build a 3-sequence project (AI chat, then code editor, then spreadsheet) entirely from the panel, preview it, and export three numbered MP4s with 1-second handles. Each clip matches its preview frame for frame.
- In the AI chat clip, the camera zooms to the prompt box, follows the caret as the prompt types (including onto a second line) and eases back out, with text staying sharp at 1080p and 4K.
- I can turn a screenshot into a Simple app with the hotspot editor, without touching code, and use it in a sequence with typing, clicking and camera moves.
- With "match previous" set, the cursor and camera in the first frame of clip 2 are exactly where they were in the last frame of clip 1.
- Rendering sequence 2 on its own produces the same file as rendering it as part of "All sequences".
- I can add a new gesture by copying an existing gesture folder, editing it and adding one export line, and it appears in the panel with its own form.
- `npm run typecheck` and `npm run lint` pass. Vitest tests cover the timing/weight maths, handle lengths, `cursorStart` and `cameraStart` resolution, camera path pre-computation (including follow and clamping), caret measurement with wrapping, and the `type-text` and `cursor-move` `apply` functions.
