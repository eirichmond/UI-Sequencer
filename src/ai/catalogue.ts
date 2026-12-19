import { z, type ZodType } from 'zod';
import { sequenceSchema, type Project, type Sequence } from '../schema/project';
import { appChoices, resolveApp } from '../registry/apps';
import { gestureList, gestureRegistry } from '../registry/gestures';
import type { ScreenshotLibrary } from '../registry/apps/screenshot/schema';
import { buildTimeline } from '../engine/timeline';

/**
 * What the sequence generator tells Claude about this install: every app, its
 * modes, styles, targets and props, and every gesture and its props. Built
 * from the registries, so a new app or gesture shows up here on its own.
 */

/** JSON Schema for a Zod schema, as the input it accepts (defaults optional). */
export const jsonSchemaOf = (schema: ZodType): unknown => {
  try {
    const json = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }) as Record<string, unknown>;
    delete json.$schema;
    return json;
  } catch {
    return {};
  }
};

export type CatalogueApp = {
  id: string;
  label: string;
  modes: string[];
  styles: string[];
  targets: { name: string; kind: string; label?: string }[];
  defaultProps: unknown;
  propsSchema: unknown;
};

export type CatalogueGesture = {
  id: string;
  label: string;
  needsTarget: boolean;
  allowedTargetKinds?: string[];
  defaultProps: unknown;
  propsSchema: unknown;
};

export type Catalogue = { apps: CatalogueApp[]; gestures: CatalogueGesture[] };

export const buildCatalogue = (library: ScreenshotLibrary): Catalogue => ({
  apps: appChoices(library).flatMap((choice) =>
    choice.modes.flatMap((mode) => {
      const app = resolveApp(choice.id, mode, library[choice.id]);
      if (!app) return [];
      return [
        {
          id: choice.id,
          label: choice.label,
          modes: [mode],
          styles: app.styles.map((s) => s.id),
          targets: app.targets.map((t) => ({ name: t.name, kind: t.kind, ...(t.label ? { label: t.label } : {}) })),
          defaultProps: app.defaultProps,
          propsSchema: mode === 'simple' ? {} : jsonSchemaOf(app.schema),
        },
      ];
    }),
  ),
  gestures: gestureList.map((g) => ({
    id: g.id,
    label: g.label,
    needsTarget: g.needsTarget,
    ...(g.allowedTargetKinds ? { allowedTargetKinds: g.allowedTargetKinds } : {}),
    defaultProps: g.defaultProps,
    propsSchema: jsonSchemaOf(g.schema),
  })),
});

/** What the generator returns: new sequences plus an optional note for the user. */
export const generatedSchema = z.object({
  sequences: z.array(sequenceSchema).min(1),
  notes: z.string().optional(),
});
export type Generated = z.infer<typeof generatedSchema>;

const issueText = (path: PropertyKey[], message: string) => (path.length ? `${path.join('.')}: ${message}` : message);

/**
 * Checks generated sequences far beyond the project schema: the app and
 * style exist, app and gesture props parse, every target is one the app has
 * and is the right kind, and the duration fits the actions. Returns plain
 * English problems, empty when everything is fine.
 */
export const checkGenerated = (raw: unknown, library: ScreenshotLibrary, fps: Project['fps']): { value?: Generated; problems: string[] } => {
  const parsed = generatedSchema.safeParse(raw);
  if (!parsed.success) return { problems: parsed.error.issues.map((i) => issueText(i.path, i.message)) };

  const problems: string[] = [];
  parsed.data.sequences.forEach((seq, si) => {
    const where = `sequences.${si} ("${seq.name}")`;
    const choice = appChoices(library).find((c) => c.id === seq.appId);
    if (!choice) return void problems.push(`${where}: unknown appId "${seq.appId}"`);
    if (!choice.modes.includes(seq.renderMode))
      problems.push(`${where}: app "${seq.appId}" has no ${seq.renderMode} mode (it has ${choice.modes.join(', ')})`);
    const app = resolveApp(seq.appId, seq.renderMode, library[seq.appId]);
    if (!app) return void problems.push(`${where}: app "${seq.appId}" can't be drawn in ${seq.renderMode} mode`);
    if (!app.styles.some((s) => s.id === seq.appStyle))
      problems.push(`${where}: style "${seq.appStyle}" isn't one of ${app.styles.map((s) => s.id).join(', ')}`);

    const props = app.schema.safeParse({ ...(app.defaultProps as object), ...seq.appProps });
    if (!props.success) {
      props.error.issues.forEach((i) => problems.push(`${where}.appProps.${issueText(i.path, i.message)}`));
      return;
    }
    const targets = app.layout(props.data).targets;
    const kinds = new Map(app.targets.map((t) => [t.name, t.kind]));

    const ids = new Set<string>();
    seq.actions.forEach((action, ai) => {
      const at = `${where}.actions.${ai} (${action.gestureId})`;
      if (ids.has(action.id)) problems.push(`${at}: duplicate action id "${action.id}"`);
      ids.add(action.id);
      const gesture = gestureRegistry[action.gestureId];
      if (!gesture) return void problems.push(`${at}: unknown gestureId "${action.gestureId}"`);
      const gp = gesture.schema.safeParse({ ...(gesture.defaultProps as object), ...action.props });
      if (!gp.success) gp.error.issues.forEach((i) => problems.push(`${at}.props.${issueText(i.path, i.message)}`));
      if (gesture.needsTarget && !action.target) problems.push(`${at}: needs a target`);
      if (action.target) {
        if (!targets[action.target])
          problems.push(`${at}: target "${action.target}" isn't one of ${Object.keys(targets).join(', ')}`);
        const kind = kinds.get(action.target);
        if (kind && gesture.allowedTargetKinds && !gesture.allowedTargetKinds.includes(kind))
          problems.push(`${at}: target "${action.target}" is a ${kind}, but this gesture needs ${gesture.allowedTargetKinds.join(' or ')}`);
      }
    });

    for (const w of buildTimeline(seq, fps).warnings) {
      if (w.kind === 'too-short')
        problems.push(`${where}: its actions need at least ${w.minSec.toFixed(1)}s but durationSec is ${seq.durationSec}`);
    }
  });
  return problems.length ? { problems } : { value: parsed.data, problems };
};

/** Fresh ids for generated sequences and actions, so they can't clash with the project's. */
export const withFreshIds = (sequences: Sequence[], newId: (prefix: string) => string): Sequence[] =>
  sequences.map((s) => ({ ...s, id: newId('seq'), actions: s.actions.map((a) => ({ ...a, id: newId('a') })) }));
