import React, { useEffect, useState } from 'react';
import type { AiBackend, AiStatus } from '../ai/types';
import { api } from './api';
import { useEditor } from './store';

const btn = 'rounded-md border border-zinc-700 px-3 py-1 hover:bg-zinc-800 disabled:opacity-40';
const field = 'w-full rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1';

/** One line saying whether the chosen backend is ready, or what to do about it. */
const readiness = (s: AiStatus): { ready: boolean; text: string } => {
  if (s.backend === 'claude-code') {
    if (!s.claudeCode.installed)
      return { ready: false, text: "Claude Code isn't installed, or the server can't find it. Install it, run claude once to sign in, then reopen this." };
    if (s.claudeCode.signedIn === false)
      return { ready: false, text: "Claude Code is installed but not signed in. Run claude in Terminal and type /login." };
    return { ready: true, text: `Using Claude Code ${s.claudeCode.version ?? ''} and your Claude plan.` };
  }
  if (!s.api.keySource) return { ready: false, text: 'Add an Anthropic API key below.' };
  return {
    ready: true,
    text: `Using the Claude API (${s.api.model}) with the key ending ${s.api.keyHint}${s.api.keySource === 'env' ? ' from ANTHROPIC_API_KEY' : ''}.`,
  };
};

/**
 * Describe a clip, get sequences. Claude writes them through the local render
 * server, which checks them against the schema, the apps' targets and the
 * timing before they're added here (as one undo step).
 */
export const GenerateDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const project = useEditor((s) => s.project);
  const addSequences = useEditor((s) => s.addSequences);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [statusError, setStatusError] = useState('');
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');

  useEffect(() => {
    api.aiStatus().then(setStatus, (e: unknown) => setStatusError(e instanceof Error ? e.message : String(e)));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, busy]);

  const update = async (patch: { backend?: AiBackend; apiKey?: string }) => {
    try {
      setStatus(await api.updateAi(patch));
      setStatusError('');
      setKeyDraft('');
    } catch (e) {
      setStatusError(e instanceof Error ? e.message : String(e));
    }
  };

  const generate = async () => {
    setBusy(true);
    setError('');
    setResult('');
    try {
      const r = await api.generate(prompt, project);
      addSequences(r.sequences);
      const names = r.sequences.map((s) => `"${s.name}"`).join(', ');
      setResult(
        `Added ${r.sequences.length === 1 ? 'a sequence' : `${r.sequences.length} sequences`}: ${names}.` +
          (r.notes ? ` ${r.notes}` : '') +
          ' Undo removes it.',
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const ready = status ? readiness(status) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-[560px] rounded-xl border border-zinc-700 bg-zinc-900 p-5 text-sm text-zinc-200 shadow-2xl">
        <h2 className="mb-1 text-base font-semibold">Generate sequences</h2>
        <p className="mb-3 text-xs text-zinc-400">
          Describe what should happen on screen. New sequences go after the selected one.
        </p>
        <textarea
          className={`${field} h-32 resize-y`}
          placeholder="e.g. In Parley, dark style: ask how to register a custom post type, then show a short reply with a code sample. Zoom in while typing."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && prompt.trim() && ready?.ready && !busy) generate();
          }}
          disabled={busy}
          autoFocus
        />
        {ready ? (
          <div className={`mt-2 text-xs ${ready.ready ? 'text-zinc-400' : 'text-amber-300'}`}>{ready.text}</div>
        ) : (
          <div className="mt-2 text-xs text-zinc-500">{statusError || 'Checking for Claude…'}</div>
        )}
        {busy ? <div className="mt-3 text-xs text-sky-300">Writing and checking the sequence. This can take a minute…</div> : null}
        {error ? (
          <div className="mt-3 rounded-md border border-rose-800 bg-rose-950/60 p-2 text-xs text-rose-200">{error}</div>
        ) : null}
        {result ? (
          <div className="mt-3 rounded-md border border-emerald-800 bg-emerald-950/50 p-2 text-xs text-emerald-200">{result}</div>
        ) : null}

        <div className="mt-4 flex items-center gap-2">
          <button className={btn} onClick={() => setSettingsOpen((o) => !o)} disabled={!status}>
            {settingsOpen ? 'Hide settings' : 'Settings'}
          </button>
          <div className="ml-auto flex gap-2">
            <button className={btn} onClick={onClose} disabled={busy}>
              Close
            </button>
            <button
              className="rounded-md bg-sky-600 px-3 py-1 font-medium text-white disabled:opacity-50"
              onClick={generate}
              disabled={busy || !prompt.trim() || !ready?.ready}
              title="Generate (⌘↩)"
            >
              {busy ? 'Generating…' : 'Generate'}
            </button>
          </div>
        </div>

        {settingsOpen && status ? (
          <div className="mt-4 space-y-3 border-t border-zinc-800 pt-4 text-xs">
            <fieldset className="space-y-1">
              <legend className="mb-1 text-zinc-400">Use</legend>
              <label className="flex items-start gap-2">
                <input
                  type="radio"
                  checked={status.backend === 'claude-code'}
                  onChange={() => update({ backend: 'claude-code' })}
                />
                <span>
                  Claude Code on this Mac (your Claude plan). Runs <code>claude -p</code> in the background; sign in to
                  Claude Code itself, not here.
                </span>
              </label>
              <label className="flex items-start gap-2">
                <input type="radio" checked={status.backend === 'api'} onChange={() => update({ backend: 'api' })} />
                <span>Claude API with an Anthropic API key (billed to your API account).</span>
              </label>
            </fieldset>
            {status.backend === 'api' ? (
              <div className="space-y-1">
                <div className="text-zinc-400">
                  {status.api.keySource === 'env'
                    ? `Key ending ${status.api.keyHint} comes from ANTHROPIC_API_KEY, which wins over a saved key.`
                    : status.api.keySource === 'settings'
                      ? `Saved key ending ${status.api.keyHint}. It's kept in ai-settings.local.json, which git ignores.`
                      : 'No key yet. It is saved by the local server in ai-settings.local.json (git ignores it) and never sent to the browser again.'}
                </div>
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (keyDraft.trim()) update({ apiKey: keyDraft.trim() });
                  }}
                >
                  <input
                    type="password"
                    className={field}
                    placeholder="sk-ant-…"
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    autoComplete="off"
                  />
                  <button type="submit" className={btn} disabled={!keyDraft.trim()}>
                    Save key
                  </button>
                  {status.api.keySource === 'settings' ? (
                    <button type="button" className={btn} onClick={() => update({ apiKey: '' })}>
                      Remove
                    </button>
                  ) : null}
                </form>
              </div>
            ) : null}
            {statusError ? <div className="text-rose-300">{statusError}</div> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
};
