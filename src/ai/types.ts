import type { Sequence } from '../schema/project';

/** Shared by the render server and the editor's Generate dialog. */

export type AiBackend = 'claude-code' | 'api';

export type AiStatus = {
  backend: AiBackend;
  claudeCode: {
    installed: boolean;
    version?: string;
    /** null when the CLI is too old to say. */
    signedIn: boolean | null;
  };
  api: {
    /** Where the key comes from. The key itself never leaves the server. */
    keySource: 'env' | 'settings' | null;
    /** Last four characters, so you can tell which key it is. */
    keyHint?: string;
    model: string;
  };
};

export type GenerateResult = { sequences: Sequence[]; notes?: string; attempts: number };
