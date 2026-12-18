import { describe, expect, it } from 'vitest';
import { clipFileName, combinedFileName, slugify } from './export';

describe('export file names', () => {
  it('numbers clips so they sort in order', () => {
    expect(clipFileName(0, 'AI chat: prompt')).toBe('01-ai-chat-prompt.mp4');
    expect(clipFileName(11, 'Spreadsheet')).toBe('12-spreadsheet.mp4');
  });
  it('slugifies accents and symbols', () => {
    expect(slugify('Café  & Crème!')).toBe('cafe-creme');
    expect(slugify('***')).toBe('untitled');
  });
  it('names the combined file after the project', () => {
    expect(combinedFileName('Demo project')).toBe('demo-project-combined.mp4');
  });
});
