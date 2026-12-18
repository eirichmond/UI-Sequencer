export type SheetPalette = {
  bg: string;
  chrome: string;
  border: string;
  grid: string;
  header: string;
  headerText: string;
  headerActive: string;
  text: string;
  muted: string;
  accent: string;
  selectFill: string;
  tab: string;
};

export const PALETTES: Record<string, SheetPalette> = {
  light: {
    bg: '#ffffff',
    chrome: '#f6f7f8',
    border: '#dfe1e5',
    grid: '#e6e8eb',
    header: '#f3f4f6',
    headerText: '#5f6368',
    headerActive: '#d7e6dc',
    text: '#1f2124',
    muted: '#80868b',
    accent: '#1e8e4e',
    selectFill: 'rgba(30, 142, 78, 0.07)',
    tab: '#ffffff',
  },
  dark: {
    bg: '#1d1f22',
    chrome: '#18191c',
    border: '#33363b',
    grid: '#2b2e33',
    header: '#232529',
    headerText: '#9aa0a6',
    headerActive: '#24402f',
    text: '#e6e7e9',
    muted: '#8f949a',
    accent: '#3dbb72',
    selectFill: 'rgba(61, 187, 114, 0.1)',
    tab: '#2a2c30',
  },
};
