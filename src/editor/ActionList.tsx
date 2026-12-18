import React, { useMemo } from 'react';
import type { Project, Sequence } from '../schema/project';
import { gestureList, gestureRegistry } from '../registry/gestures';
import { resolveApp } from '../registry/apps';
import { resolveTarget, sceneContext } from '../engine/state';
import type { TargetDef } from '../registry/types';
import type { GestureModule } from '../registry/types';
import { buildTimeline } from '../engine/timeline';
import { useReorder } from './useReorder';
import { useEditor } from './store';
import { AutoForm } from './AutoForm';
import { CameraSection } from './CameraSection';
import { FieldRow, NumberField, SelectField } from './fields';

const btn = 'rounded px-1.5 py-0.5 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 disabled:opacity-30';

export const ActionList: React.FC<{ project: Project; sequence: Sequence }> = ({ project, sequence }) => {
  const {
    selectedActionId,
    selectAction,
    addAction,
    updateAction,
    removeAction,
    duplicateAction,
    moveAction,
    updateSequence,
  } = useEditor();
  const library = useEditor((s) => s.library);
  const app = resolveApp(sequence.appId, sequence.renderMode, library[sequence.appId]);
  const ctx = useMemo(
    () => sceneContext(sequence, project.fps, library[sequence.appId]),
    [sequence, project.fps, library],
  );
  // A target a gesture can use. A scrollable whose screenshot isn't taller
  // than the window has nothing to scroll, so it doesn't count.
  const usable = (g: GestureModule | undefined, t: TargetDef) =>
    (!g?.allowedTargetKinds || g.allowedTargetKinds.includes(t.kind)) &&
    (t.kind !== 'scrollable' || (resolveTarget(ctx, t.name)?.scrollMax ?? 0) > 0);
  const unavailable = (g: GestureModule) =>
    g.needsTarget && !(app?.targets ?? []).some((t) => usable(g, t))
      ? g.allowedTargetKinds?.includes('scrollable')
        ? 'nothing to scroll'
        : `no ${g.allowedTargetKinds?.join(' or ') ?? ''} target`
      : null;
  const gestureOptions = gestureList.map((g) => {
    const why = unavailable(g);
    return {
      value: g.id,
      label: why ? `${g.label} (${why})` : g.label,
      disabled: !!why,
    };
  });
  const timeline = useMemo(() => buildTimeline(sequence, project.fps), [sequence, project.fps]);
  const reorder = useReorder((id, to) => moveAction(sequence.id, id, to));
  const tooShort = timeline.warnings.find((w) => w.kind === 'too-short');

  return (
    <div className="space-y-2">
      {tooShort && tooShort.kind === 'too-short' ? (
        <div className="rounded-md border border-amber-700/60 bg-amber-950/50 p-2 text-xs text-amber-200">
          These actions need at least {tooShort.minSec.toFixed(1)}s but the sequence is {tooShort.durationSec}s, so
          they're being squashed.{' '}
          <button
            className="font-medium underline"
            onClick={() => updateSequence(sequence.id, { durationSec: tooShort.minSec })}
          >
            Set duration to {tooShort.minSec.toFixed(1)}s
          </button>
        </div>
      ) : null}

      {sequence.actions.map((action, i) => {
        const gesture = gestureRegistry[action.gestureId];
        const timed = timeline.actions[i];
        const open = action.id === selectedActionId;
        const targets = (app?.targets ?? []).filter((t) => usable(gesture, t));
        const warn = timeline.warnings.find(
          (w): w is Extract<typeof w, { actionId: string }> => 'actionId' in w && w.actionId === action.id,
        );
        return (
          <div
            key={action.id}
            {...reorder.item(action.id, i)}
            className={`rounded-md border ${open ? 'border-sky-600' : 'border-zinc-800'} ${reorder.lineClass(i, action.id)}`}
          >
            <div className="flex items-center gap-1 py-1.5 pl-1 pr-2">
              <span {...reorder.grip(action.id)}>⋮⋮</span>
              <button
                className="min-w-0 flex-1 truncate text-left text-sm"
                onClick={() => selectAction(open ? null : action.id)}
              >
                <span className="text-zinc-500">{i + 1}.</span> {gesture?.label ?? action.gestureId}
                {action.target ? <span className="text-zinc-400"> → {action.target}</span> : null}
                <span className="ml-2 text-xs text-zinc-500">
                  {timed ? (timed.frames / project.fps).toFixed(2) : '0'}s
                </span>
              </button>
              <button
                className={btn}
                title="Move up"
                disabled={i === 0}
                onClick={() => moveAction(sequence.id, action.id, i - 1)}
              >
                ↑
              </button>
              <button
                className={btn}
                title="Move down"
                disabled={i === sequence.actions.length - 1}
                onClick={() => moveAction(sequence.id, action.id, i + 1)}
              >
                ↓
              </button>
              <button className={btn} title="Duplicate" onClick={() => duplicateAction(sequence.id, action.id)}>
                ⧉
              </button>
              <button className={btn} title="Delete" onClick={() => removeAction(sequence.id, action.id)}>
                ×
              </button>
            </div>
            {warn ? (
              <p className="px-2 pb-1 text-xs text-rose-400">
                {warn.kind === 'unknown-gesture' ? `Unknown gesture "${warn.gestureId}"` : warn.message}
              </p>
            ) : null}
            {open ? (
              <div className="space-y-3 border-t border-zinc-800 p-2">
                <SelectField
                  label="Gesture"
                  value={action.gestureId}
                  options={gestureOptions}
                  onChange={(gestureId) =>
                    updateAction(sequence.id, action.id, {
                      gestureId,
                      props: {},
                    })
                  }
                />
                <SelectField
                  label={gesture?.needsTarget ? 'Target (required)' : 'Target'}
                  value={action.target ?? ''}
                  options={[
                    {
                      value: '',
                      label: gesture?.needsTarget ? 'Choose a target' : 'None (use x/y or current position)',
                    },
                    ...targets.map((t) => ({
                      value: t.name,
                      label: `${t.label ?? t.name} (${t.kind})`,
                    })),
                  ]}
                  onChange={(target) =>
                    updateAction(sequence.id, action.id, {
                      target: target || undefined,
                    })
                  }
                  error={gesture?.needsTarget && !action.target ? 'This gesture needs a target' : undefined}
                />
                <NumberField
                  label="Weight (share of the sequence time)"
                  min={0.1}
                  value={action.weight}
                  onChange={(weight) => updateAction(sequence.id, action.id, { weight })}
                  error={action.weight > 0 ? undefined : 'Weight must be more than 0'}
                />
                {gesture ? (
                  <FieldRow label="Gesture settings">
                    <div className="rounded-md bg-zinc-950/60 p-2">
                      <AutoForm
                        schema={gesture.schema}
                        value={{
                          ...(gesture.defaultProps as object),
                          ...action.props,
                        }}
                        onChange={(props) => updateAction(sequence.id, action.id, { props })}
                      />
                    </div>
                  </FieldRow>
                ) : null}
                <CameraSection
                  move={action.camera}
                  onChange={(camera) => updateAction(sequence.id, action.id, { camera })}
                />
              </div>
            ) : null}
          </div>
        );
      })}

      <select
        className="w-full rounded-md border border-dashed border-zinc-700 bg-transparent px-2 py-1.5 text-sm text-zinc-300"
        value=""
        onChange={(e) => e.target.value && addAction(sequence.id, e.target.value)}
      >
        <option value="">+ Add action…</option>
        {gestureOptions.map((g) => (
          <option key={g.value} value={g.value} disabled={g.disabled}>
            {g.label}
          </option>
        ))}
      </select>
    </div>
  );
};
