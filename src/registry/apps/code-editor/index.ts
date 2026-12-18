import { defineApp } from '../../types';
import { codeEditorSchema, type CodeEditorProps } from './schema';
import { codeEditorLayout } from './layout';
import { CodeEditor } from './CodeEditor';
import { PALETTES } from './styles';

export default defineApp<CodeEditorProps>({
  id: 'code-editor',
  label: 'Code editor',
  modes: ['perfect'],
  styles: [
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
  ],
  schema: codeEditorSchema,
  defaultProps: {
    appName: 'Lathe',
    projectName: 'social-scheduler',
    files: ['social-scheduler.php', 'includes/class-scheduler.php', 'includes/class-settings.php', 'assets/admin.css', 'readme.txt'],
    openFiles: ['social-scheduler.php', 'includes/class-scheduler.php'],
    activeFile: 'social-scheduler.php',
    language: 'php',
    code: "<?php\n/**\n * Plugin Name: Social Scheduler\n * Description: Schedule social posts from the editor.\n * Version: 0.1.0\n */\n\ndefined( 'ABSPATH' ) || exit;\n\n",
    terminalPrompt: '~/social-scheduler $',
    terminalHistory: '',
    branch: 'main',
  },
  targets: [
    { name: 'editor', kind: 'text-input', label: 'Editor' },
    { name: 'terminal', kind: 'text-input', label: 'Terminal' },
    { name: 'terminalPanel', kind: 'region', label: 'Terminal panel' },
    { name: 'fileTree', kind: 'region', label: 'File tree' },
  ],
  layout: codeEditorLayout,
  // Code starts in the file before anything is typed.
  initialState: (props) => ({ inputs: { editor: props.code.replace(/\t/g, '    ') } }),
  caretColour: (style) => PALETTES[style]?.caret ?? PALETTES.light.caret,
  Component: CodeEditor,
});
