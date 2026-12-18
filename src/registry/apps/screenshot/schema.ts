import { z } from 'zod';

/**
 * A Simple (screenshot) app: one screenshot per style plus named hotspots.
 * Stored as data in library/screenshot-apps/<id>/app.json with its images,
 * so adding one needs no code. All rects are in screenshot pixels.
 */
export const SCREENSHOT_APPS_DIR = 'library/screenshot-apps';

const px = z.number().min(0);
export const shotRectSchema = z.object({ x: px, y: px, w: z.number().positive(), h: z.number().positive() });
export type ShotRect = z.infer<typeof shotRectSchema>;

export const fontWeightSchema = z.union([z.literal(400), z.literal(500), z.literal(600), z.literal(700)]);

export const hotspotTextStyleSchema = z.object({
  /** Typed text is drawn in Inter, the font the caret metrics are built from. */
  fontFamily: z.literal('Inter').default('Inter'),
  fontSizePx: z.number().positive(),
  fontWeight: fontWeightSchema,
  color: z.string().min(1),
  /** Multiple of the font size, like CSS line-height: 1.4. */
  lineHeight: z.number().min(0.8).max(3),
  paddingPx: z.object({ top: px, left: px }),
  /** Painted over the screenshot's placeholder text once typing starts. */
  placeholderToHide: z.object({ x: px, y: px, w: z.number().positive(), h: z.number().positive(), fill: z.string().min(1) }).optional(),
});
export type HotspotTextStyle = z.infer<typeof hotspotTextStyleSchema>;

export const chatStyleSchema = z.object({
  /** Painted over the region once there are messages. Leave empty to draw over the screenshot. */
  background: z.string().optional(),
  userBubble: z.string().min(1),
  userText: z.string().min(1),
  assistantBubble: z.string().min(1),
  assistantText: z.string().min(1),
  radiusPx: px,
  fontSizePx: z.number().positive(),
  fontWeight: fontWeightSchema,
  lineHeight: z.number().min(0.8).max(3),
  paddingPx: px,
  gapPx: px,
});
export type ChatStyle = z.infer<typeof chatStyleSchema>;

export const hotspotKindSchema = z.enum(['text-input', 'button', 'region', 'scrollable']);

export const hotspotSchema = z.object({
  name: z
    .string()
    .regex(/^[A-Za-z][A-Za-z0-9_-]*$/, 'Use letters, numbers, - or _, starting with a letter (e.g. promptInput)'),
  kind: hotspotKindSchema,
  rect: shotRectSchema,
  textStyle: hotspotTextStyleSchema.optional(),
  pressedStyle: z.enum(['darken', 'lighten', 'none']).optional(),
  /** Corner radius of the button, so the pressed tint follows its shape. */
  radiusPx: px.optional(),
  chatStyle: chatStyleSchema.optional(),
});
export type Hotspot = z.infer<typeof hotspotSchema>;

export const screenshotAppSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'Lower-case letters, numbers and dashes'),
    label: z.string().min(1),
    images: z.array(z.object({ style: z.string().regex(/^[a-z0-9-]+$/), file: z.string().min(1) })).min(1),
    /** Size of every image, in screenshot pixels. */
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    /** 2 for a Retina screenshot. */
    pixelRatio: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    showWindowFrame: z.boolean(),
    /** How much of the image the window shows, in screenshot px. Less than
     *  `height` means the screenshot is a tall capture that can scroll. */
    visibleHeight: z.number().int().positive().optional(),
    hotspots: z.array(hotspotSchema),
  })
  .superRefine((d, ctx) => {
    const seen = new Set<string>();
    d.hotspots.forEach((h, i) => {
      if (seen.has(h.name)) ctx.addIssue({ code: 'custom', path: ['hotspots', i, 'name'], message: `Two hotspots are called "${h.name}"` });
      seen.add(h.name);
      if (h.kind === 'text-input' && !h.textStyle)
        ctx.addIssue({ code: 'custom', path: ['hotspots', i, 'textStyle'], message: 'Text inputs need a text style' });
    });
    const styles = new Set<string>();
    d.images.forEach((im, i) => {
      if (styles.has(im.style)) ctx.addIssue({ code: 'custom', path: ['images', i, 'style'], message: `Two screenshots for "${im.style}"` });
      styles.add(im.style);
    });
    if (d.visibleHeight && d.visibleHeight > d.height)
      ctx.addIssue({ code: 'custom', path: ['visibleHeight'], message: 'Visible height is taller than the screenshot' });
  });
export type ScreenshotAppDef = z.infer<typeof screenshotAppSchema>;

/** Every Simple app, by id. Loaded from disk by the server and the editor. */
export type ScreenshotLibrary = Record<string, ScreenshotAppDef>;

export const DEFAULT_TEXT_STYLE: HotspotTextStyle = {
  fontFamily: 'Inter',
  fontSizePx: 28,
  fontWeight: 400,
  color: '#1f1f1f',
  lineHeight: 1.4,
  paddingPx: { top: 16, left: 20 },
};

export const DEFAULT_CHAT_STYLE: ChatStyle = {
  userBubble: '#2563eb',
  userText: '#ffffff',
  assistantBubble: '#f1f1f4',
  assistantText: '#1f1f1f',
  radiusPx: 32,
  fontSizePx: 28,
  fontWeight: 400,
  lineHeight: 1.45,
  paddingPx: 22,
  gapPx: 20,
};
