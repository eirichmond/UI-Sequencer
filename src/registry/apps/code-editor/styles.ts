export type CodeEditorPalette = {
  bg: string;
  sidebar: string;
  activity: string;
  border: string;
  text: string;
  muted: string;
  activeRow: string;
  tabBar: string;
  tab: string;
  tabActive: string;
  gutter: string;
  lineNo: string;
  lineNoActive: string;
  currentLine: string;
  terminal: string;
  terminalText: string;
  promptColour: string;
  status: string;
  statusText: string;
  caret: string;
};

export const PALETTES: Record<string, CodeEditorPalette> = {
  light: {
    bg: '#ffffff',
    sidebar: '#f6f7f9',
    activity: '#eceef2',
    border: '#e3e5ea',
    text: '#24292e',
    muted: '#6a737d',
    activeRow: '#e3e8f4',
    tabBar: '#f3f4f6',
    tab: '#eceef2',
    tabActive: '#ffffff',
    gutter: '#ffffff',
    lineNo: '#a0a7b1',
    lineNoActive: '#24292e',
    currentLine: '#f6f8fb',
    terminal: '#fafbfc',
    terminalText: '#24292e',
    promptColour: '#22863a',
    status: '#3b6fd8',
    statusText: '#ffffff',
    caret: '#3b6fd8',
  },
  dark: {
    bg: '#1e2228',
    sidebar: '#191c21',
    activity: '#15171b',
    border: '#2c3038',
    text: '#e1e4e8',
    muted: '#8b929c',
    activeRow: '#2a3040',
    tabBar: '#191c21',
    tab: '#1b1e23',
    tabActive: '#1e2228',
    gutter: '#1e2228',
    lineNo: '#5c636e',
    lineNoActive: '#d1d5da',
    currentLine: '#242932',
    terminal: '#191c21',
    terminalText: '#d1d5da',
    promptColour: '#85e89d',
    status: '#2b4f9e',
    statusText: '#e8eefc',
    caret: '#79b8ff',
  },
};
