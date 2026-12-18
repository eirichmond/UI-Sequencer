import { create } from 'zustand';
import { projectSchema, type Action, type Project, type Sequence } from '../schema/project';
import type { ScreenshotLibrary } from '../registry/apps/screenshot/schema';
import { duplicateSequence, insertSequence, moveSequence, removeSequence } from './sequences';

export type PreviewMode = 'selected' | 'all';

type EditorState = {
  /** File name (without .json) the project was loaded from / saves to. */
  fileId: string;
  project: Project | null;
  /** Last version of the project that passed validation. The Player only ever
   *  sees this, so an invalid field shows an inline error instead of a crash. */
  validProject: Project | null;
  selectedSequenceId: string | null;
  previewMode: PreviewMode;
  dirty: boolean;
  setProject: (fileId: string, project: Project) => void;
  updateProject: (patch: Partial<Project>) => void;
  updateSequence: (id: string, patch: Partial<Sequence>) => void;
  selectSequence: (id: string) => void;
  addSequence: (seq: Sequence) => void;
  duplicateSequence: (id: string) => void;
  removeSequence: (id: string) => void;
  moveSequence: (id: string, to: number) => void;
  selectedActionId: string | null;
  selectAction: (id: string | null) => void;
  addAction: (sequenceId: string, gestureId: string) => void;
  updateAction: (sequenceId: string, actionId: string, patch: Partial<Action>) => void;
  removeAction: (sequenceId: string, actionId: string) => void;
  duplicateAction: (sequenceId: string, actionId: string) => void;
  moveAction: (sequenceId: string, actionId: string, delta: -1 | 1) => void;
  setPreviewMode: (mode: PreviewMode) => void;
  markSaved: () => void;
  /** Simple (screenshot) apps, loaded from library/screenshot-apps. */
  library: ScreenshotLibrary;
  setLibrary: (library: ScreenshotLibrary) => void;
  /** Open hotspot editor: `appId` to edit an existing app, `baseId` to start a Simple version of a coded app. */
  hotspotEditor: { appId?: string; baseId?: string } | null;
  openHotspotEditor: (opts?: { appId?: string; baseId?: string }) => void;
  closeHotspotEditor: () => void;
};

export const newId = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

const mapActions = (p: Project, sequenceId: string, fn: (a: Action[]) => Action[]): Project => ({
  ...p,
  sequences: p.sequences.map((q) => (q.id === sequenceId ? { ...q, actions: fn(q.actions) } : q)),
});

const withProject = (s: Pick<EditorState, 'validProject'>, project: Project) => ({
  project,
  validProject: projectSchema.safeParse(project).success ? project : s.validProject,
  dirty: true,
});

export const useEditor = create<EditorState>((set) => ({
  fileId: 'demo',
  project: null,
  validProject: null,
  selectedSequenceId: null,
  previewMode: 'selected',
  dirty: false,
  setProject: (fileId, project) =>
    set({ fileId, project, validProject: project, selectedSequenceId: project.sequences[0]?.id ?? null, dirty: false }),
  updateProject: (patch) => set((s) => (s.project ? withProject(s, { ...s.project, ...patch }) : s)),
  updateSequence: (id, patch) =>
    set((s) =>
      s.project
        ? withProject(s, {
            ...s.project,
            sequences: s.project.sequences.map((q) => (q.id === id ? { ...q, ...patch } : q)),
          })
        : s,
    ),
  selectSequence: (id) => set({ selectedSequenceId: id, selectedActionId: null }),
  addSequence: (seq) =>
    set((s) =>
      s.project
        ? { ...withProject(s, insertSequence(s.project, seq, s.selectedSequenceId ?? undefined)), selectedSequenceId: seq.id, selectedActionId: null }
        : s,
    ),
  duplicateSequence: (id) =>
    set((s) => {
      if (!s.project) return s;
      // The first id is the sequence's, the rest are its actions'.
      let n = 0;
      const { project, copy } = duplicateSequence(s.project, id, () => newId(n++ === 0 ? 'seq' : 'a'));
      return copy ? { ...withProject(s, project), selectedSequenceId: copy.id, selectedActionId: null } : s;
    }),
  removeSequence: (id) =>
    set((s) => {
      if (!s.project) return s;
      const i = s.project.sequences.findIndex((q) => q.id === id);
      const project = removeSequence(s.project, id);
      const next = project.sequences[Math.min(i, project.sequences.length - 1)];
      return { ...withProject(s, project), selectedSequenceId: next?.id ?? null, selectedActionId: null };
    }),
  moveSequence: (id, to) => set((s) => (s.project ? withProject(s, moveSequence(s.project, id, to)) : s)),
  selectedActionId: null,
  selectAction: (selectedActionId) => set({ selectedActionId }),
  addAction: (sequenceId, gestureId) => {
    const id = newId('a');
    set((s) =>
      s.project
        ? {
            ...withProject(s, mapActions(s.project, sequenceId, (a) => [...a, { id, gestureId, weight: 1, props: {} }])),
            selectedActionId: id,
          }
        : s,
    );
  },
  updateAction: (sequenceId, actionId, patch) =>
    set((s) =>
      s.project
        ? withProject(s, mapActions(s.project, sequenceId, (a) => a.map((x) => (x.id === actionId ? { ...x, ...patch } : x))))
        : s,
    ),
  removeAction: (sequenceId, actionId) =>
    set((s) =>
      s.project ? withProject(s, mapActions(s.project, sequenceId, (a) => a.filter((x) => x.id !== actionId))) : s,
    ),
  duplicateAction: (sequenceId, actionId) => {
    const id = newId('a');
    set((s) =>
      s.project
        ? {
            ...withProject(
              s,
              mapActions(s.project, sequenceId, (a) =>
                a.flatMap((x) => (x.id === actionId ? [x, { ...structuredClone(x), id }] : [x])),
              ),
            ),
            selectedActionId: id,
          }
        : s,
    );
  },
  moveAction: (sequenceId, actionId, delta) =>
    set((s) =>
      s.project
        ? withProject(
            s,
            mapActions(s.project, sequenceId, (a) => {
              const i = a.findIndex((x) => x.id === actionId);
              const j = i + delta;
              if (i < 0 || j < 0 || j >= a.length) return a;
              const out = [...a];
              [out[i], out[j]] = [out[j], out[i]];
              return out;
            }),
          )
        : s,
    ),
  setPreviewMode: (previewMode) => set({ previewMode }),
  markSaved: () => set({ dirty: false }),
  library: {},
  setLibrary: (library) => set({ library }),
  hotspotEditor: null,
  openHotspotEditor: (opts = {}) => set({ hotspotEditor: opts }),
  closeHotspotEditor: () => set({ hotspotEditor: null }),
}));

export const selectedSequenceIndex = (s: Pick<EditorState, 'project' | 'selectedSequenceId'>) =>
  s.project ? Math.max(0, s.project.sequences.findIndex((q) => q.id === s.selectedSequenceId)) : 0;
