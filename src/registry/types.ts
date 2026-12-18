import type React from 'react';
import type { ZodType } from 'zod';

/** A rectangle in desktop coordinates (1920x1080 space). */
export type Rect = { x: number; y: number; w: number; h: number };

export type TargetKind = 'text-input' | 'button' | 'region' | 'scrollable';

export type TargetDef = {
  /** e.g. "promptInput". Simple apps reuse the same names as hotspots. */
  name: string;
  kind: TargetKind;
  label?: string;
};

/** A target resolved to screen coordinates for the current sequence. */
export type TargetRect = Rect & { name: string; kind: TargetKind };

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** For a streaming reply: how many characters are visible so far. */
  visibleChars?: number;
};

/** What an app shows. Produced by gestures, never by the app itself. */
export type AppState = {
  focused?: string;
  pressed?: string;
  /** Typed text per text-input target. */
  inputs: Record<string, string>;
  /** Extra chat messages added by gestures (after the app's own props). */
  messages: ChatMessage[];
  /** Scroll offset in px per scrollable target. */
  scroll: Record<string, number>;
};

export type CursorKind = 'arrow' | 'pointer' | 'text';

export type CursorState = {
  x: number;
  y: number;
  visible: boolean;
  pressed: boolean;
  /** 0..1, how far the press animation is in. Drives the cursor's scale. */
  press: number;
  kind: CursorKind;
};

export type CameraState = { zoom: number; centreX: number; centreY: number };

export type Effect = { kind: 'ripple'; x: number; y: number; progress: number };

export type SceneState = {
  cursor: CursorState;
  /** Set while a text input is focused. */
  caret?: { x: number; y: number; height: number };
  camera: CameraState;
  app: AppState;
  effects: Effect[];
};

export type AppLayout = {
  /** The window's rect on the desktop. */
  window: Rect;
  title: string;
  /** Every target's rect, in desktop coordinates. Static for a given set of props. */
  targets: Record<string, Rect>;
};

export type RenderMode = 'perfect' | 'simple';

export type AppRenderProps<P> = {
  props: P;
  style: string;
  state: AppState;
  layout: AppLayout;
};

export type AppModule<P = Record<string, unknown>> = {
  id: string;
  label: string;
  modes: RenderMode[];
  styles: { id: string; label: string }[];
  schema: ZodType<P>;
  defaultProps: P;
  targets: TargetDef[];
  /** Pure: where the window and its targets are. Used by gestures and the camera. */
  layout: (props: P) => AppLayout;
  /** Optional state before any action runs. */
  initialState?: (props: P) => Partial<AppState>;
  /** Renders the window's content area. The window frame is drawn for it. */
  Component: React.FC<AppRenderProps<P>>;
};

export type GestureContext<P> = {
  /** 0..1 through this action. */
  progress: number;
  /** Frame within the whole clip. */
  frame: number;
  fps: number;
  /** Length of this action in frames. */
  durationFrames: number;
  props: P;
  target?: TargetRect;
  /** State at the end of the previous action. */
  prev: SceneState;
  /** Stable seed for this action, for remotion's random(). */
  seed: string;
};

export type GestureModule<P = Record<string, unknown>> = {
  id: string;
  label: string;
  schema: ZodType<P>;
  defaultProps: P;
  needsTarget: boolean;
  allowedTargetKinds?: TargetKind[];
  /** Shortest time this action can take with these props. */
  minDurationSec?: (props: P) => number;
  /** Pure: given progress through this action, return the new scene state. */
  apply: (ctx: GestureContext<P>) => SceneState;
};

// Helpers so modules keep their own prop types while the registries are uniform.
export const defineApp = <P,>(m: AppModule<P>) => m as unknown as AppModule;
export const defineGesture = <P,>(m: GestureModule<P>) => m as unknown as GestureModule;

export const emptyAppState = (): AppState => ({ inputs: {}, messages: [], scroll: {} });
