import { z } from 'zod';

/**
 * Project JSON schema (brief section 4). This JSON is the single source of
 * truth: the editor edits it, the Player and the renderer both read it.
 */

export const easingSchema = z.enum(['ease-in-out', 'ease-out', 'spring']);
export const cameraTimingSchema = z.enum(['start', 'spread', 'end']);

export const cameraMoveSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('hold') }),
  z.object({
    mode: z.literal('zoom-to'),
    zoomPercent: z.number().min(100).max(400),
    anchor: z.enum(['target', 'cursor', 'point']),
    point: z.object({ x: z.number(), y: z.number() }).optional(),
    align: z.enum(['centre', 'top', 'top-left', 'left']),
    paddingPx: z.number().min(0),
    easing: easingSchema,
    timing: cameraTimingSchema,
  }),
  z.object({
    mode: z.literal('follow'),
    follow: z.enum(['caret', 'cursor']),
    zoomPercent: z.number().min(100).max(400).optional(),
    deadZone: z.number().min(0).max(1),
    smoothing: z.number().min(0).max(1),
    lookAhead: z.boolean(),
  }),
  z.object({
    mode: z.literal('reset'),
    easing: easingSchema,
    timing: cameraTimingSchema,
  }),
]);
export type CameraMove = z.infer<typeof cameraMoveSchema>;

export const actionSchema = z.object({
  id: z.string().min(1),
  gestureId: z.string().min(1),
  target: z.string().optional(),
  weight: z.number().positive().default(1),
  props: z.record(z.string(), z.unknown()).default({}),
  camera: cameraMoveSchema.optional(),
});
export type Action = z.infer<typeof actionSchema>;

export const cursorStartSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('match-previous') }),
  z.object({ mode: z.literal('position'), x: z.number(), y: z.number() }),
  z.object({ mode: z.literal('hidden') }),
]);
export type CursorStart = z.infer<typeof cursorStartSchema>;

export const cameraStartSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('full') }),
  z.object({ mode: z.literal('match-previous') }),
  z.object({
    mode: z.literal('custom'),
    zoom: z.number().min(1).max(4),
    centreX: z.number(),
    centreY: z.number(),
  }),
]);
export type CameraStart = z.infer<typeof cameraStartSchema>;

export const sequenceSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'Give the sequence a name, it is used in the exported filename'),
  appId: z.string(),
  renderMode: z.enum(['perfect', 'simple']),
  appStyle: z.string(),
  durationSec: z.number().positive('Duration must be more than 0 seconds').max(600),
  handles: z.object({
    inSec: z.number().min(0).max(30),
    outSec: z.number().min(0).max(30),
  }),
  cursorStart: cursorStartSchema,
  cameraStart: cameraStartSchema,
  appProps: z.record(z.string(), z.unknown()).default({}),
  actions: z.array(actionSchema).default([]),
});
export type Sequence = z.infer<typeof sequenceSchema>;

/** Output resolutions. The composition is always laid out at 1920x1080 desktop
 *  coordinates; 4K is rendered at 2x device scale so DOM text stays sharp. */
export const RESOLUTIONS = [
  { width: 1920, height: 1080, label: '1920x1080 (1080p)' },
  { width: 3840, height: 2160, label: '3840x2160 (4K)' },
] as const;

export const projectSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1, 'Give the project a name'),
    fps: z.union([z.literal(30), z.literal(60)]),
    width: z.number().int(),
    height: z.number().int(),
    wallpaper: z.string().min(1),
    /** Menu-bar clock text. A project setting, never real time. */
    clockTime: z.string().default('Thu 18 Dec  09:41'),
    defaultHandleSec: z.number().min(0).max(30).default(1),
    blinkCaretInHandles: z.boolean().default(false),
    sequences: z.array(sequenceSchema),
  })
  .refine((p) => RESOLUTIONS.some((r) => r.width === p.width && r.height === p.height), {
    message: 'Resolution must be 1920x1080 or 3840x2160',
    path: ['width'],
  });
export type Project = z.infer<typeof projectSchema>;

/** The logical desktop every scene is laid out in. */
export const DESKTOP_WIDTH = 1920;
export const DESKTOP_HEIGHT = 1080;
