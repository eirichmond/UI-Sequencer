import { create } from 'zustand';
import { projectSchema, type Project, type Sequence } from '../schema/project';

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
  setPreviewMode: (mode: PreviewMode) => void;
  markSaved: () => void;
};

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
  selectSequence: (id) => set({ selectedSequenceId: id }),
  setPreviewMode: (previewMode) => set({ previewMode }),
  markSaved: () => set({ dirty: false }),
}));

export const selectedSequenceIndex = (s: Pick<EditorState, 'project' | 'selectedSequenceId'>) =>
  s.project ? Math.max(0, s.project.sequences.findIndex((q) => q.id === s.selectedSequenceId)) : 0;
