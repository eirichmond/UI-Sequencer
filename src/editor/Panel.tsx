import React, { useEffect, useState } from 'react';
import { RESOLUTIONS, type Project } from '../schema/project';
import { sequenceFrames } from '../lib/timing';
import { useEditor } from './store';
import { api } from './api';
import { CheckboxField, FieldRow, NumberField, Section, SelectField, TextField } from './fields';
import { appChoices, codedApp, resolveApp } from '../registry/apps';
import { ResolutionNotes } from './ResolutionNotes';
import { AutoForm } from './AutoForm';
import { ActionList } from './ActionList';

/** Map of "path.to.field" -> first error message, for inline errors. */
export type Issues = Record<string, string>;

export const Panel: React.FC<{ project: Project; issues: Issues }> = ({ project, issues }) => {
  const { selectedSequenceId, updateProject, updateSequence, selectSequence, library, openHotspotEditor } = useEditor();
  const [wallpapers, setWallpapers] = useState<string[]>([project.wallpaper]);
  useEffect(() => {
    api.listWallpapers().then(setWallpapers).catch(() => undefined);
  }, []);

  const seqIndex = Math.max(0, project.sequences.findIndex((s) => s.id === selectedSequenceId));
  const seq = project.sequences[seqIndex];
  const sp = `sequences.${seqIndex}`;
  const app = seq ? resolveApp(seq.appId, seq.renderMode, library[seq.appId]) : undefined;
  const choices = appChoices(library);
  const choice = seq ? choices.find((c) => c.id === seq.appId) : undefined;
  const resKey = `${project.width}x${project.height}`;

  return (
    <div className="h-full overflow-y-auto">
      <Section title="Project">
        <TextField label="Name" value={project.name} onChange={(name) => updateProject({ name })} error={issues.name} />
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label="Frame rate"
            value={String(project.fps)}
            options={[
              { value: '30', label: '30 fps' },
              { value: '60', label: '60 fps' },
            ]}
            onChange={(v) => updateProject({ fps: Number(v) as 30 | 60 })}
          />
          <SelectField
            label="Resolution"
            value={resKey}
            options={RESOLUTIONS.map((r) => ({ value: `${r.width}x${r.height}`, label: r.label }))}
            onChange={(v) => {
              const [width, height] = v.split('x').map(Number);
              updateProject({ width, height });
            }}
            error={issues.width}
          />
        </div>
        <SelectField
          label="Wallpaper"
          value={project.wallpaper}
          options={wallpapers.map((w) => ({ value: w, label: w.replace('wallpapers/', '') }))}
          onChange={(wallpaper) => updateProject({ wallpaper })}
        />
        <TextField
          label="Menu-bar clock"
          value={project.clockTime}
          onChange={(clockTime) => updateProject({ clockTime })}
        />
        <NumberField
          label="Default handle length (seconds)"
          min={0}
          max={30}
          value={project.defaultHandleSec}
          onChange={(defaultHandleSec) => updateProject({ defaultHandleSec })}
          error={issues.defaultHandleSec}
        />
        <CheckboxField
          label="Blink caret in handles"
          checked={project.blinkCaretInHandles}
          onChange={(blinkCaretInHandles) => updateProject({ blinkCaretInHandles })}
        />
      </Section>

      <Section title="Sequences">
        <ul className="space-y-1">
          {project.sequences.map((s, i) => (
            <li key={s.id}>
              <button
                onClick={() => selectSequence(s.id)}
                className={`w-full rounded-md px-2 py-1.5 text-left text-sm ${
                  s.id === seq?.id ? 'bg-sky-600 text-white' : 'text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                {String(i + 1).padStart(2, '0')} {s.name}
              </button>
            </li>
          ))}
        </ul>
        <p className="text-xs text-zinc-500">Adding, reordering and duplicating sequences arrives in phase 6.</p>
      </Section>

      {seq ? (
        <Section title="Selected sequence">
          <TextField
            label="Name"
            value={seq.name}
            onChange={(name) => updateSequence(seq.id, { name })}
            error={issues[`${sp}.name`]}
          />
          <div className="grid grid-cols-[1fr_auto] items-end gap-2">
            <SelectField
              label="App"
              value={seq.appId}
              options={[
                ...(choice ? [] : [{ value: seq.appId, label: `Unknown: ${seq.appId}` }]),
                ...choices.map((a) => ({
                  value: a.id,
                  label: `${a.label}${a.modes.length === 1 ? ` (${a.modes[0] === 'simple' ? 'screenshot' : 'coded'})` : ''}`,
                })),
                { value: '__new-simple__', label: '+ New Simple app from screenshots…' },
              ]}
              onChange={(appId) => {
                if (appId === '__new-simple__') return openHotspotEditor();
                const c = choices.find((x) => x.id === appId);
                const renderMode = c?.modes.includes(seq.renderMode) ? seq.renderMode : (c?.modes[0] ?? 'perfect');
                const next = resolveApp(appId, renderMode, library[appId]);
                updateSequence(seq.id, {
                  appId,
                  appProps: {},
                  appStyle: next?.styles[0]?.id ?? 'light',
                  renderMode,
                });
              }}
            />
            <div className="flex overflow-hidden rounded-md border border-zinc-700 text-sm">
              {(['perfect', 'simple'] as const).map((m) => {
                const supported = choice?.modes.includes(m) ?? false;
                return (
                  <button
                    key={m}
                    disabled={!supported}
                    title={supported ? undefined : `${choice?.label ?? 'This app'} has no ${m} mode`}
                    onClick={() => {
                      const next = resolveApp(seq.appId, m, library[seq.appId]);
                      const styles = next?.styles.map((st) => st.id) ?? [];
                      updateSequence(seq.id, {
                        renderMode: m,
                        appStyle: styles.includes(seq.appStyle) ? seq.appStyle : (styles[0] ?? seq.appStyle),
                      });
                    }}
                    className={`px-2.5 py-1 capitalize disabled:cursor-not-allowed disabled:opacity-30 ${
                      seq.renderMode === m ? 'bg-zinc-200 text-zinc-900' : 'hover:bg-zinc-800'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>
          {library[seq.appId] ? (
            <button
              className="text-xs text-sky-400 hover:underline"
              onClick={() => openHotspotEditor({ appId: seq.appId })}
            >
              Edit hotspots for {library[seq.appId].label}
            </button>
          ) : codedApp(seq.appId) ? (
            <button className="text-xs text-sky-400 hover:underline" onClick={() => openHotspotEditor({ baseId: seq.appId })}>
              Make a Simple version from screenshots
            </button>
          ) : null}
          <SelectField
            label="App style"
            value={seq.appStyle}
            options={(app?.styles ?? [{ id: seq.appStyle, label: seq.appStyle }]).map((st) => ({ value: st.id, label: st.label }))}
            onChange={(appStyle) => updateSequence(seq.id, { appStyle })}
          />
          <NumberField
            label="Duration of the action part (seconds)"
            min={0.1}
            max={600}
            value={seq.durationSec}
            onChange={(durationSec) => updateSequence(seq.id, { durationSec })}
            error={issues[`${sp}.durationSec`]}
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Handle in (s)"
              min={0}
              max={30}
              value={seq.handles.inSec}
              onChange={(inSec) => updateSequence(seq.id, { handles: { ...seq.handles, inSec } })}
              error={issues[`${sp}.handles.inSec`]}
            />
            <NumberField
              label="Handle out (s)"
              min={0}
              max={30}
              value={seq.handles.outSec}
              onChange={(outSec) => updateSequence(seq.id, { handles: { ...seq.handles, outSec } })}
              error={issues[`${sp}.handles.outSec`]}
            />
          </div>
          <p className="text-xs text-zinc-500">
            Clip length {(sequenceFrames(seq, project.fps).total / project.fps).toFixed(2)}s (
            {sequenceFrames(seq, project.fps).total} frames)
          </p>
          <ResolutionNotes project={project} index={seqIndex} />
          {app && Object.keys(app.defaultProps as object).length > 0 ? (
            <FieldRow label="App settings">
              <div className="rounded-md bg-zinc-950/60 p-2">
                <AutoForm
                  schema={app.schema}
                  value={{ ...(app.defaultProps as object), ...seq.appProps }}
                  onChange={(appProps) => updateSequence(seq.id, { appProps })}
                />
              </div>
            </FieldRow>
          ) : null}
        </Section>
      ) : null}

      {seq ? (
        <Section title="Actions">
          <ActionList project={project} sequence={seq} />
        </Section>
      ) : null}
    </div>
  );
};
