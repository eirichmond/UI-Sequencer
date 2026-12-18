import { createHighlighterCoreSync, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import php from '@shikijs/langs/php';
import javascript from '@shikijs/langs/javascript';
import typescript from '@shikijs/langs/typescript';
import tsx from '@shikijs/langs/tsx';
import css from '@shikijs/langs/css';
import json from '@shikijs/langs/json';
import bash from '@shikijs/langs/bash';
import html from '@shikijs/langs/html';
import githubLight from '@shikijs/themes/github-light';
import githubDark from '@shikijs/themes/github-dark';

/**
 * Syntax highlighting at render time. Shiki with its JavaScript regex engine
 * runs synchronously, so a frame's code can be tokenised while it renders:
 * pure, the same in the Player and the renderer. Results are cached by text.
 */
export const LANGUAGES = ['php', 'javascript', 'typescript', 'tsx', 'css', 'json', 'bash', 'html'] as const;
export type Language = (typeof LANGUAGES)[number];

export type Token = { content: string; color: string };

let hl: HighlighterCore | null = null;
const highlighter = () =>
  (hl ??= createHighlighterCoreSync({
    themes: [githubLight, githubDark],
    langs: [php, javascript, typescript, tsx, css, json, bash, html],
    engine: createJavaScriptRegexEngine(),
  }));

const cache = new Map<string, Token[][]>();
const MAX = 300;

/** Tokens for each line of `code` (split on \n, same as the text layout). */
export const highlightLines = (code: string, lang: Language, dark: boolean): Token[][] => {
  const key = `${lang}|${dark ? 'd' : 'l'}|${code}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const theme = dark ? 'github-dark' : 'github-light';
  const { tokens, fg } = highlighter().codeToTokens(code, { lang, theme });
  const out = tokens.map((line) => line.map((t) => ({ content: t.content, color: t.color ?? fg ?? '#000' })));
  if (cache.size >= MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, out);
  return out;
};
