import type { AppModule } from '../types';
import aiChat from './ai-chat';

/**
 * Every coded (Perfect) app. To add one: add a folder and one line here.
 * Screenshot (Simple) apps are data and get merged in by appRegistry() in phase 5.
 */
export const codedApps: AppModule[] = [
  aiChat,
];

const coded: Record<string, AppModule> = Object.fromEntries(codedApps.map((a) => [a.id, a]));

export const appRegistry = (): Record<string, AppModule> => coded;
export const appList = (): AppModule[] => Object.values(appRegistry());
