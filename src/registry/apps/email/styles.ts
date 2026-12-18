export type EmailPalette = {
  bg: string;
  sidebar: string;
  list: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  selected: string;
  unreadDot: string;
  composeHead: string;
  composeHeadText: string;
  field: string;
  toast: string;
  toastText: string;
  avatar: string;
};

export const PALETTES: Record<string, EmailPalette> = {
  light: {
    bg: '#ffffff',
    sidebar: '#f5f6f8',
    list: '#fbfbfc',
    border: '#e6e7eb',
    text: '#1d1d22',
    muted: '#7a7b85',
    accent: '#2f6fe4',
    accentText: '#ffffff',
    selected: '#e7eefc',
    unreadDot: '#2f6fe4',
    composeHead: '#2a2c33',
    composeHeadText: '#f4f4f6',
    field: '#ffffff',
    toast: '#2a2c33',
    toastText: '#f4f4f6',
    avatar: '#d8c4f0',
  },
  dark: {
    bg: '#1d1e23',
    sidebar: '#17181c',
    list: '#1a1b20',
    border: '#2d2e35',
    text: '#ececf0',
    muted: '#8d8e98',
    accent: '#5b8ff0',
    accentText: '#0f1420',
    selected: '#26324a',
    unreadDot: '#5b8ff0',
    composeHead: '#33353d',
    composeHeadText: '#f4f4f6',
    field: '#24252b',
    toast: '#e9e9ee',
    toastText: '#1d1d22',
    avatar: '#6b4e95',
  },
};
