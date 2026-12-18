import type { Project } from '../schema/project';

export type ExportScope = 'separate' | 'selected' | 'combined';

export type ExportRequest = {
  project: Project;
  scope: ExportScope;
  /** Required when scope is "selected". */
  sequenceId?: string;
};

/** Filesystem-safe slug for folder and file names. */
export const slugify = (s: string): string =>
  s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled';

/** `01-<sequence-name>.mp4`, numbered by position in the project so files sort
 *  in order. The number is the sequence's position even when exporting one. */
export const clipFileName = (index: number, sequenceName: string): string =>
  `${String(index + 1).padStart(2, '0')}-${slugify(sequenceName)}.mp4`;

export const combinedFileName = (projectName: string): string => `${slugify(projectName)}-combined.mp4`;

export type ExportEvent =
  | { type: 'queued'; clips: { index: number; file: string }[] }
  | { type: 'bundling' }
  | { type: 'clip-start'; index: number; file: string }
  | { type: 'progress'; index: number; progress: number }
  | { type: 'clip-done'; index: number; file: string; path: string }
  | { type: 'done'; outDir: string }
  | { type: 'error'; message: string };
