import type { Project, Sequence } from '../schema/project';
import { DESKTOP_HEIGHT, DESKTOP_WIDTH } from '../schema/project';
import type { Catalogue } from './catalogue';

/**
 * The words sent to Claude to turn a description into sequences. Pure, so
 * both backends (Claude Code and the API) send exactly the same thing.
 */

export const buildSystemPrompt = (catalogue: Catalogue, example?: Sequence): string =>
  [
    'You write sequences for UI Sequence Builder, a tool that renders short screen-recording style clips of invented apps for a video editor.',
    'A sequence is one clip: one app window on a desktop, with a list of actions (cursor moves, clicks, typing, chat replies, scrolling, camera moves) spread across its duration.',
    '',
    'How sequences work:',
    `- The desktop is always ${DESKTOP_WIDTH}x${DESKTOP_HEIGHT}. Cursor and camera coordinates are desktop pixels.`,
    '- Actions run one after another. Each action gets a share of the time in proportion to its weight (default 1). durationSec is the clip length without handles, so make it long enough for the actions: typing runs at roughly cps characters per second, chat replies stream at tokensPerSec words per second, and moves and clicks need about 0.5 to 1 second each.',
    '- Before typing into an input, move the cursor to it and click it. To send a chat message, type into the prompt input, move to and click the send button, then use chat-message with the reply.',
    '- A gesture with needsTarget true must have a target, and the target must be one of that app\'s targets with an allowed kind. Leave target out for gestures that don\'t need one.',
    '- props only need the fields you want to change: anything left out takes the gesture\'s or app\'s default.',
    '- camera on an action is optional. Use it sparingly: zoom-to a target before typing, follow the caret while typing long text, reset at the end. No other transitions or fades exist, and none are wanted.',
    '- cursorStart and cameraStart: use "match-previous" when a sequence carries on from the one before it, otherwise a position (cursor) or "full" (camera).',
    '- Only use the invented apps listed below. Never mention real products, brands or company names in any text.',
    '- Use British English in any text the clip shows, unless the description asks otherwise.',
    '',
    'Available apps (an app may be listed once per render mode; appProps follow propsSchema, Simple mode apps take no appProps):',
    JSON.stringify(catalogue.apps),
    '',
    'Available gestures (gestureId, props follow propsSchema):',
    JSON.stringify(catalogue.gestures),
    '',
    ...(example ? ['An example of a good sequence:', JSON.stringify(example), ''] : []),
    'Reply with one JSON object and nothing else, in a ```json code block, shaped like this:',
    '{"sequences": [ <sequence>, ... ], "notes": "<optional, one or two sentences for the user about anything you assumed>"}',
    'Each <sequence> has: id, name, appId, renderMode ("perfect" or "simple"), appStyle, durationSec, handles {inSec, outSec}, cursorStart, cameraStart, appProps, actions.',
    'Each action has: id, gestureId, optional target, weight, props, optional camera.',
    'Write as many sequences as the description needs, usually one. Do not use any tools.',
  ].join('\n');

/** The user's description plus what's already in the project, so new clips can follow on. */
export const buildUserPrompt = (description: string, project?: Project | null): string => {
  const context = project?.sequences.length
    ? [
        'The project already has these sequences, in order (new ones are added after them):',
        ...project.sequences.map((s, i) => `${i + 1}. "${s.name}" (${s.appId}, ${s.renderMode}, ${s.appStyle}, ${s.durationSec}s)`),
        `Handles default to ${project.defaultHandleSec}s each side. fps is ${project.fps}.`,
        '',
      ]
    : [];
  return [...context, 'Write sequences for this description:', '', description.trim()].join('\n');
};

/** Tells the model what was wrong with its last answer. */
export const buildRetryPrompt = (problems: string[]): string =>
  [
    'That JSON had these problems:',
    ...problems.slice(0, 40).map((p) => `- ${p}`),
    '',
    'Fix them and reply with the whole corrected JSON object again, in a ```json code block.',
  ].join('\n');

/** Pulls the JSON object out of a reply: a ```json block, or the outermost braces. */
export const extractJson = (text: string): unknown => {
  const fenced = /```(?:json)?\s*\n([\s\S]*?)```/i.exec(text);
  const body = fenced ? fenced[1] : text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  if (!body.trim()) throw new Error('The reply had no JSON in it');
  return JSON.parse(body);
};
