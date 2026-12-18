import { z } from 'zod';
import { LANGUAGES } from '../../../text/highlight';

export const codeEditorSchema = z.object({
  appName: z.string().meta({ title: 'App name' }),
  projectName: z.string().meta({ title: 'Project folder name' }),
  files: z.array(z.string()).meta({ title: 'Files in the tree (use / for folders)' }),
  openFiles: z.array(z.string()).meta({ title: 'Open tabs' }),
  activeFile: z.string().meta({ title: 'Active file' }),
  language: z.enum(LANGUAGES).meta({ title: 'Language' }),
  code: z.string().meta({ title: 'Code already in the file (typing adds to the end)', multiline: true }),
  terminalPrompt: z.string().meta({ title: 'Terminal prompt' }),
  terminalHistory: z.string().meta({ title: 'Terminal lines already shown', multiline: true }),
  branch: z.string().meta({ title: 'Git branch in the status bar' }),
});
export type CodeEditorProps = z.infer<typeof codeEditorSchema>;
