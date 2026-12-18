export type AiChatPalette = {
  bg: string;
  sidebar: string;
  sidebarText: string;
  sidebarMuted: string;
  sidebarActive: string;
  text: string;
  muted: string;
  border: string;
  inputBg: string;
  inputBorder: string;
  focusRing: string;
  userBubble: string;
  userText: string;
  accent: string;
  accentText: string;
  sendDisabled: string;
  chip: string;
};

export const PALETTES: Record<string, AiChatPalette> = {
  light: {
    bg: '#ffffff',
    sidebar: '#f6f6f8',
    sidebarText: '#27272a',
    sidebarMuted: '#8a8a93',
    sidebarActive: '#e9e9ee',
    text: '#1f1f23',
    muted: '#8a8a93',
    border: '#ececf0',
    inputBg: '#ffffff',
    inputBorder: '#dcdce2',
    focusRing: 'rgba(99, 102, 241, 0.35)',
    userBubble: '#f0f0f4',
    userText: '#1f1f23',
    accent: '#5b5bd6',
    accentText: '#ffffff',
    sendDisabled: '#d4d4dc',
    chip: '#f3f3f6',
  },
  dark: {
    bg: '#1c1c21',
    sidebar: '#16161a',
    sidebarText: '#e4e4e7',
    sidebarMuted: '#7c7c86',
    sidebarActive: '#26262d',
    text: '#ececf1',
    muted: '#8b8b96',
    border: '#2a2a31',
    inputBg: '#25252c',
    inputBorder: '#34343d',
    focusRing: 'rgba(129, 140, 248, 0.4)',
    userBubble: '#2d2d35',
    userText: '#ececf1',
    accent: '#8b8cf6',
    accentText: '#111114',
    sendDisabled: '#3a3a44',
    chip: '#2a2a31',
  },
};
