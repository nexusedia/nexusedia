import { useMemo, useState } from 'react';
import { CASE_MODES, convertCase, type CaseMode } from './case';
import { countWords } from '../word-counter/process';

export default function CaseTool({ title, fixedMode }: { title: string; fixedMode?: CaseMode }) {
  const [text, setText] = useState('');
  const [mode, setMode] = useState<CaseMode>(fixedMode ?? 'title');
  const [copied, setCopied] = useState(false);
  const output = useMemo(() => convertCase(text, fixedMode ?? mode), [text, mode, fixedMode]);
  const counts = useMemo(() => countWords(text), [text]);

  async function copyOutput() {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  function downloadOutput() {
    if (!output) return;
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nexusedia-converted-text.txt';
    link.click();
    URL.revokeObjectURL(url);
  }

  const buttonClass =
    'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your text</h2>
          <button type="button" onClick={() => setText('')} className={buttonClass}>Clear</button>
        </div>
        {!fixedMode && (
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Choose case">
            {CASE_MODES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                aria-pressed={mode === item.id}
                className={mode === item.id
                  ? 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition'
                  : buttonClass}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
        <label className="sr-only" htmlFor="case-tool-input">Enter or paste your text</label>
        <textarea
          id="case-tool-input"
          dir="auto"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type or paste your text here."
          rows={14}
          className="mt-4 w-full rounded-card border border-line bg-background px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted"
        />
        <p className="mt-3 text-sm text-ink-secondary">
          {counts.words} words, {counts.characters} characters. Conversion happens in your browser as you type. Your text is not sent anywhere by this tool.
        </p>
      </section>

      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          <div className="flex gap-2">
            <button type="button" onClick={copyOutput} disabled={!output} className={buttonClass}>
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button type="button" onClick={downloadOutput} disabled={!output} className={buttonClass}>
              Download .txt
            </button>
          </div>
        </div>
        <label className="sr-only" htmlFor="case-tool-output">Converted text</label>
        <textarea
          id="case-tool-output"
          dir="auto"
          value={output}
          readOnly
          placeholder="Your converted text will appear here."
          rows={14}
          className="mt-4 w-full rounded-card border border-line bg-surface-muted px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted"
        />
        <button
          type="button"
          onClick={() => setText(output)}
          disabled={!output}
          className={`${buttonClass} mt-4`}
        >
          Use result as input
        </button>
      </section>
    </div>
  );
}
