# Adding a gesture

A gesture is one kind of action: move the cursor, click, type, and so on. Each
lives in its own folder under `src/registry/gestures/`, and the editor builds
its form from the gesture's Zod schema, so a new gesture needs no editor code.

This walkthrough adds a **Double-click** by copying Click. It was built and
tested exactly as written here.

## 1. Copy a folder

```bash
cp -r src/registry/gestures/click src/registry/gestures/double-click
rm src/registry/gestures/double-click/apply.test.ts
```

Each gesture folder has three files:

| File | What it holds |
| --- | --- |
| `schema.ts` | The props, as a Zod object. `.meta({ title })` becomes the field label in the panel. |
| `apply.ts` | A pure function: progress through the action in, scene state out. |
| `index.ts` | The module: id, label, schema, defaults, target rules, minimum duration. |

## 2. The props (`schema.ts`)

```ts
import { z } from 'zod';

export const doubleClickSchema = z.object({
  ripple: z.boolean().meta({ title: 'Show ripple' }),
  pressTarget: z.boolean().meta({ title: 'Press the target button' }),
  focusTarget: z.boolean().meta({ title: 'Focus the target' }),
});
export type DoubleClickProps = z.infer<typeof doubleClickSchema>;
```

## 3. What it does (`apply.ts`)

`apply` gets a `GestureContext`: `progress` (0 to 1 through this action),
`prev` (the scene state when the action started), the `target`, the frame
numbers and a `seed`. It returns the new `SceneState`. It runs for every
frame, from scratch, so it must be pure:

- no `setTimeout`, `Date.now()` or `Math.random()` (lint fails on them);
  use remotion's `random(seed)` if you need variety;
- the same inputs always give the same output, which is what makes the preview
  and the export match.

Double-click reuses Click's apply for each half of the action:

```ts
import type { GestureContext, SceneState } from '../../types';
import { applyClick } from '../click/apply';
import type { DoubleClickProps } from './schema';

/** Two clicks, one in each half of the action. Reuses click's apply for each. */
export const applyDoubleClick = (ctx: GestureContext<DoubleClickProps>): SceneState => {
  const half = Math.max(1, Math.round(ctx.durationFrames / 2));
  const click = { ...ctx.props, pressAt: 0.15, releaseAt: 0.55 };
  const first = applyClick({ ...ctx, props: click, progress: Math.min(1, ctx.progress * 2), durationFrames: half });
  if (ctx.progress < 0.5) return first;
  return applyClick({
    ...ctx,
    props: click,
    prev: first,
    progress: (ctx.progress - 0.5) * 2,
    startFrame: ctx.startFrame + half,
    durationFrames: half,
  });
};
```

## 4. The module (`index.ts`)

```ts
import { defineGesture } from '../../types';
import { doubleClickSchema, type DoubleClickProps } from './schema';
import { applyDoubleClick } from './apply';

export default defineGesture<DoubleClickProps>({
  id: 'double-click',
  label: 'Double-click',
  schema: doubleClickSchema,
  defaultProps: { ripple: true, pressTarget: true, focusTarget: true },
  needsTarget: false,
  minDurationSec: () => 0.4,
  apply: applyDoubleClick,
});
```

- `needsTarget`: true if the action can't run without a target (type-text
  needs a text input). Click and double-click also work wherever the cursor is.
- `allowedTargetKinds`: limits the target dropdown, e.g. `['text-input']`.
- `minDurationSec`: the shortest the action can sensibly take. The timing
  engine warns when a sequence is too short for its actions.

## 5. Register it (the one export line)

In `src/registry/gestures/index.ts`, import it and add it to `gestureList`.
The order of that list is the order in the panel's "+ Add action" menu.

```ts
import doubleClick from './double-click';

export const gestureList: GestureModule[] = [
  cursorMove,
  click,
  doubleClick,
  // ...
];
```

Nothing else lists gestures. The panel, the timing engine and the renderer all
read `gestureList`.

## 6. Test it

Put a test next to `apply.ts`. `gestureCtx` in `src/registry/gestures/testing.ts`
builds a context with sensible defaults:

```ts
import { describe, expect, it } from 'vitest';
import { applyDoubleClick } from './apply';
import { gestureCtx } from '../testing';

const props = { ripple: true, pressTarget: true, focusTarget: true };
const run = (progress: number) => applyDoubleClick(gestureCtx(props, { progress }));

describe('double-click', () => {
  it('presses twice, once in each half', () => {
    const down = [0.05, 0.15, 0.4, 0.55, 0.65, 0.95].map((p) => run(p).cursor.pressed);
    expect(down).toEqual([false, true, false, false, true, false]);
  });
});
```

Then:

```bash
npm test
npm run typecheck
npm run lint
```

Run `npm run dev`, pick "Double-click" from "+ Add action" and its form
appears with the three checkboxes from the schema. Export a clip, or run
`npm run verify:match` on a project that uses it, to confirm the preview and
the export agree.
