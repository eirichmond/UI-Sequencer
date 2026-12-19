import { create } from 'zustand';
import { projectSchema, type Action, type Project, type Sequence } from '../schema/project';
import type { ScreenshotLibrary } from '../registry/apps/screenshot/schema';
import { duplicateSequence, insertSequence, moveSequence, removeSequence } from './sequences';
import { moveItem } from './reorder';

export type PreviewMode = 'selected' | 'all';

type EditorState = {
  /** File name (without .json) the project was loaded from / saves to. Empty for a new, never-saved project. */
  fileId: string;
  /** The project as last loaded or saved; `dirty` is true when it differs. */
  saved: Project | null;
  /** Undo and redo stacks of whole projects (they're small). */
  past: Project[];
  future: Project[];
  /** Key and time of the last edit, so a burst of typing or scrubbing in one field is one undo step. */
  lastEdit: { key: string; at: number } | null;
  undo: () => void;
  redo: () => void;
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
  /** Adds several after the selected one, in order, as one undo step. */
  addSequences: (seqs: Sequence[]) => void;
  duplicateSequence: (id: string) => void;
  removeSequence: (id: string) => void;
  moveSequence: (id: string, to: number) => void;
  selectedActionId: string | null;
  selectAction: (id: string | null) => void;
  addAction: (sequenceId: string, gestureId: string) => void;
  updateAction: (sequenceId: string, actionId: string, patch: Partial<Action>) => void;
  removeAction: (sequenceId: string, actionId: string) => void;
  duplicateAction: (sequenceId: string, actionId: string) => void;
  /** Moves an action to index `to` within its sequence. */
  moveAction: (sequenceId: string, actionId: string, to: number) => void;
  setPreviewMode: (mode: PreviewMode) => void;
  markSaved: (fileId?: string) => void;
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

const HISTORY_LIMIT = 200;
/** Edits to the same field closer together than this merge into one undo step. */
const COALESCE_MS = 1000;

type HistoryState = Pick<EditorState, 'project' | 'validProject' | 'saved' | 'past' | 'future' | 'lastEdit'>;

/**
 * Applies an edit: records the old project for undo and clears redo. `key`
 * names the field being edited; repeated edits with the same key in quick
 * succession (typing, scrubbing a number) collapse into one undo step.
 * Structural edits (add, delete, move) pass no key and always get their own step.
 */
const withProject = (s: HistoryState, project: Project, key?: string) => {
  const now = Date.now();
  const merge = key !== undefined && s.lastEdit?.key === key && now - s.lastEdit.at < COALESCE_MS && s.past.length > 0;
  const past = merge || !s.project ? s.past : [...s.past, s.project].slice(-HISTORY_LIMIT);
  return {
    project,
    validProject: projectSchema.safeParse(project).success ? project : s.validProject,
    dirty: project !== s.saved,
    past,
    future: [],
    lastEdit: key !== undefined ? { key, at: now } : null,
  };
};

const patchKey = (scope: string, patch: object) => `${scope}:${Object.keys(patch).sort().join(',')}`;

/** Keeps the selection if it still exists after undo or redo, else picks something sensible. */
const keepSelection = (s: Pick<EditorState, 'selectedSequenceId' | 'selectedActionId'>, project: Project) => {
  const seq = project.sequences.find((q) => q.id === s.selectedSequenceId) ?? project.sequences[0];
  const action = seq?.actions.some((a) => a.id === s.selectedActionId) ? s.selectedActionId : null;
  return { selectedSequenceId: seq?.id ?? null, selectedActionId: action };
};

const travel = (s: EditorState, project: Project, past: Project[], future: Project[]) => ({
  project,
  validProject: projectSchema.safeParse(project).success ? project : s.validProject,
  past,
  future,
  lastEdit: null,
  dirty: project !== s.saved,
  ...keepSelection(s, project),
});

export const useEditor = create<EditorState>((set) => ({
  fileId: 'demo',
  saved: null,
  past: [],
  future: [],
  lastEdit: null,
  project: null,
  validProject: null,
  selectedSequenceId: null,
  previewMode: 'selected',
  dirty: false,
  setProject: (fileId, project) =>
    set({
      fileId,
      project,
      saved: project,
      validProject: projectSchema.safeParse(project).success ? project : null,
      selectedSequenceId: project.sequences[0]?.id ?? null,
      selectedActionId: null,
      dirty: false,
      past: [],
      future: [],
      lastEdit: null,
    }),
  undo: () =>
    set((s) =>
      s.project && s.past.length
        ? travel(s, s.past[s.past.length - 1], s.past.slice(0, -1), [s.project, ...s.future])
        : s,
    ),
  redo: () =>
    set((s) => (s.project && s.future.length ? travel(s, s.future[0], [...s.past, s.project], s.future.slice(1)) : s)),
  updateProject: (patch) =>
    set((s) => (s.project ? withProject(s, { ...s.project, ...patch }, patchKey('project', patch)) : s)),
  updateSequence: (id, patch) =>
    set((s) =>
      s.project
        ? withProject(
            s,
            {
              ...s.project,
              sequences: s.project.sequences.map((q) => (q.id === id ? { ...q, ...patch } : q)),
            },
            patchKey(`seq:${id}`, patch),
          )
        : s,
    ),
  selectSequence: (id) => set({ selectedSequenceId: id, selectedActionId: null }),
  addSequence: (seq) =>
    set((s) =>
      s.project
        ? {
            ...withProject(s, insertSequence(s.project, seq, s.selectedSequenceId ?? undefined)),
            selectedSequenceId: seq.id,
            selectedActionId: null,
          }
        : s,
    ),
  addSequences: (seqs) =>
    set((s) => {
      if (!s.project || !seqs.length) return s;
      let project = s.project;
      let after = s.selectedSequenceId ?? undefined;
      for (const seq of seqs) {
        project = insertSequence(project, seq, after);
        after = seq.id;
      }
      return { ...withProject(s, project), selectedSequenceId: seqs[0].id, selectedActionId: null };
    }),
  duplicateSequence: (id) =>
    set((s) => {
      if (!s.project) return s;
      // The first id is the sequence's, the rest are its actions'.
      let n = 0;
      const { project, copy } = duplicateSequence(s.project, id, () => newId(n++ === 0 ? 'seq' : 'a'));
      return copy
        ? {
            ...withProject(s, project),
            selectedSequenceId: copy.id,
            selectedActionId: null,
          }
        : s;
    }),
  removeSequence: (id) =>
    set((s) => {
      if (!s.project) return s;
      const i = s.project.sequences.findIndex((q) => q.id === id);
      const project = removeSequence(s.project, id);
      const next = project.sequences[Math.min(i, project.sequences.length - 1)];
      return {
        ...withProject(s, project),
        selectedSequenceId: next?.id ?? null,
        selectedActionId: null,
      };
    }),
  moveSequence: (id, to) => set((s) => (s.project ? withProject(s, moveSequence(s.project, id, to)) : s)),
  selectedActionId: null,
  selectAction: (selectedActionId) => set({ selectedActionId }),
  addAction: (sequenceId, gestureId) => {
    const id = newId('a');
    set((s) =>
      s.project
        ? {
            ...withProject(
              s,
              mapActions(s.project, sequenceId, (a) => [...a, { id, gestureId, weight: 1, props: {} }]),
            ),
            selectedActionId: id,
          }
        : s,
    );
  },
  updateAction: (sequenceId, actionId, patch) =>
    set((s) =>
      s.project
        ? withProject(
            s,
            mapActions(s.project, sequenceId, (a) => a.map((x) => (x.id === actionId ? { ...x, ...patch } : x))),
            patchKey(`action:${actionId}`, patch),
          )
        : s,
    ),
  removeAction: (sequenceId, actionId) =>
    set((s) =>
      s.project
        ? withProject(
            s,
            mapActions(s.project, sequenceId, (a) => a.filter((x) => x.id !== actionId)),
          )
        : s,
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
  moveAction: (sequenceId, actionId, to) =>
    set((s) =>
      s.project
        ? withProject(
            s,
            mapActions(s.project, sequenceId, (a) =>
              moveItem(
                a,
                a.findIndex((x) => x.id === actionId),
                to,
              ),
            ),
          )
        : s,
    ),
  setPreviewMode: (previewMode) => set({ previewMode }),
  markSaved: (fileId) =>
    set((s) => ({
      dirty: false,
      saved: s.project,
      fileId: fileId ?? s.fileId,
    })),
  library: {},
  setLibrary: (library) => set({ library }),
  hotspotEditor: null,
  openHotspotEditor: (opts = {}) => set({ hotspotEditor: opts }),
  closeHotspotEditor: () => set({ hotspotEditor: null }),
}));

export const selectedSequenceIndex = (s: Pick<EditorState, 'project' | 'selectedSequenceId'>) =>
  s.project
    ? Math.max(
        0,
        s.project.sequences.findIndex((q) => q.id === s.selectedSequenceId),
      )
    : 0;
