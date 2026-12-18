import type React from 'react';
import type { ZodType } from 'zod';
import type { TextStyle } from '../text/layout';

/** A rectangle in desktop coordinates (1920x1080 space). */
export type Rect = { x: number; y: number; w: number; h: number };

export type TargetKind = 'text-input' | 'button' | 'region' | 'scrollable';

export type TargetDef = {
  /** e.g. "promptInput". Simple apps reuse the same names as hotspots. */
  name: string;
  kind: TargetKind;
  label?: string;
};

/** A target resolved to screen coordinates for the current sequence. Text
 *  inputs carry the text style their content is drawn in. */
export type TargetRect = Rect & {
  name: string;
  kind: TargetKind;
  textStyle?: TextStyle;
  /** Scrollables: how far they can scroll, in desktop px. 0 means they can't. */
  scrollMax?: number;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** For a streaming reply: how many characters are visible so far. */
  visibleChars?: number;
  /** Shown as a "thinking" indicator instead of text. */
  thinking?: boolean;
  /** 0..1 phase of the thinking dots, set by the gesture (apps never animate). */
  thinkingPhase?: number;
};

/** What an app shows. Produced by gestures, never by the app itself. */
export type AppState = {
  focused?: string;
  pressed?: string;
  /** Typed text per text-input target. */
  inputs: Record<string, string>;
  /** Extra chat messages added by gestures (after the app's own props). */
  messages: ChatMessage[];
  /** Targets clicked so far, oldest first. Apps use it to open things (a
   *  compose window) or remember a selection (a spreadsheet cell). */
  clicked?: string[];
  /** Scroll offset in desktop px per scrollable target. */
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

export type CaretState = {
  x: number;
  y: number;
  height: number;
  /** The text-input target it's in. */
  target: string;
  /** Clip frame of the last change (keystroke), so it stays solid while typing. */
  since: number;
};

export type CameraState = { zoom: number; centreX: number; centreY: number };

export type Effect = { kind: 'ripple'; x: number; y: number; progress: number };

export type SceneState = {
  cursor: CursorState;
  /** Set while a text input is focused. Desktop coordinates. */
  caret?: CaretState;
  camera: CameraState;
  app: AppState;
  effects: Effect[];
};

export type AppLayout = {
  /** The window's rect on the desktop. */
  window: Rect;
  title: string;
  /** App name for the menu bar, when the window title is a document name. Defaults to title. */
  appName?: string;
  /** Every target's rect, in desktop coordinates. Static for a given set of props.
   *  For text inputs this is the text area itself (inside any padding). */
  targets: Record<string, Rect>;
  /** Text style for each text-input target. */
  textStyles?: Record<string, TextStyle>;
  /** How far each scrollable target can scroll, in desktop px. */
  scrollMax?: Record<string, number>;
  /** Draw the window without our title bar (the screenshot has its own). */
  frameless?: boolean;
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
  /** Caret colour for a style, and the text input it's in. */
  caretColour?: (style: string, target?: string) => string;
  /** True when the caret's text input isn't on screen (e.g. a closed panel). */
  caretHidden?: (props: P, state: AppState, target: string) => boolean;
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
  /** Looks up any of the app's targets, e.g. the input a chat message clears. */
  targetByName: (name: string) => TargetRect | undefined;
  /** First clip frame of this action. */
  startFrame: number;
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
  /** Shortest time this action can take with these props. `seed` is the
   *  same one apply() gets, for gestures with seeded timing. */
  minDurationSec?: (props: P, seed: string) => number;
  /** Pure: given progress through this action, return the new scene state. */
  apply: (ctx: GestureContext<P>) => SceneState;
};

// Helpers so modules keep their own prop types while the registries are uniform.
export const defineApp = <P,>(m: AppModule<P>) => m as unknown as AppModule;
export const defineGesture = <P,>(m: GestureModule<P>) => m as unknown as GestureModule;

export const emptyAppState = (): AppState => ({ inputs: {}, messages: [], scroll: {} });
