import { useMemo, useState } from 'react';
import { countWords } from '../word-counter/process';
import {
  cleanText, formatText, removeDuplicateLines, removeEmptyLines, removeExtraSpaces,
  reverseText, reverseWords, sortTextLines, type SortMode,
} from './transforms';

export type TransformVariant =
  | 'remove-extra-spaces' | 'remove-duplicate-lines' | 'remove-empty-lines'
  | 'sort-text-lines' | 'reverse-text' | 'reverse-words' | 'text-formatter' | 'text-cleaner';

const TITLES: Record<TransformVariant, string> = {
  'remove-extra-spaces': 'Remove Extra Spaces',
  'remove-duplicate-lines': 'Remove Duplicate Lines',
  'remove-empty-lines': 'Remove Empty Lines',
  'sort-text-lines': 'Sort Text Lines',
  'reverse-text': 'Reverse Text',
  'reverse-words': 'Reverse Words',
  'text-formatter': 'Text Formatter',
  'text-cleaner': 'Text Cleaner',
};

const SORT_MODES: { id: SortMode; label: string }[] = [
  { id: 'az', label: 'A to Z' },
  { id: 'za', label: 'Z to A' },
  { id: 'shortest', label: 'Shortest first' },
  { id: 'longest', label: 'Longest first' },
  { id: 'reverse', label: 'Reverse order' },
];

export default function TransformTool({ variant }: { variant: TransformVariant }) {
  const [text, setText] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('az');
  const [copied, setCopied] = useState(false);
  const output = useMemo(() => {
    switch (variant) {
      case 'remove-extra-spaces': return removeExtraSpaces(text);
      case 'remove-duplicate-lines': return removeDuplicateLines(text);
      case 'remove-empty-lines': return removeEmptyLines(text);
      case 'sort-text-lines': return sortTextLines(text, sortMode);
      case 'reverse-text': return reverseText(text);
      case 'reverse-words': return reverseWords(text);
      case 'text-formatter': return formatText(text);
      case 'text-cleaner': return cleanText(text);
    }
  }, [text, variant, sortMode]);
  const counts = useMemo(() => countWords(text), [text]);
  const outCounts = useMemo(() => countWords(output), [output]);

  async function copyOutput() {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch { setCopied(false); }
  }
  function downloadOutput() {
    if (!output) return;
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `nexusedia-${variant}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }
  const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
  const title = TITLES[variant];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your text</h2>
          <button type="button" onClick={() => setText('')} className={buttonClass}>Clear</button>
        </div>
        {variant === 'sort-text-lines' && (
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Sort order">
            {SORT_MODES.map((item) => (
              <button key={item.id} type="button" onClick={() => setSortMode(item.id)} aria-pressed={sortMode === item.id}
                className={sortMode === item.id ? 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition' : buttonClass}>
                {item.label}
              </button>
            ))}
          </div>
        )}
        <label className="sr-only" htmlFor="transform-input">Enter or paste your text</label>
        <textarea id="transform-input" dir="auto" value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste your text here." rows={14}
          className="mt-4 w-full rounded-card border border-line bg-background px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted" />
        <p className="mt-3 text-sm text-ink-secondary">
          {counts.words} words, {counts.lines} lines. Processing happens in your browser as you type. Your text is not sent anywhere by this tool.
        </p>
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          <div className="flex gap-2">
            <button type="button" onClick={copyOutput} disabled={!output} className={buttonClass}>{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={downloadOutput} disabled={!output} className={buttonClass}>Download .txt</button>
          </div>
        </div>
        <label className="sr-only" htmlFor="transform-output">Processed text</label>
        <textarea id="transform-output" dir="auto" value={output} readOnly
          placeholder="Your processed text will appear here." rows={14}
          className="mt-4 w-full rounded-card border border-line bg-surface-muted px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted" />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setText(output)} disabled={!output} className={buttonClass}>Use result as input</button>
          <p className="text-sm text-ink-secondary">{outCounts.words} words, {outCounts.lines} lines in result.</p>
        </div>
      </section>
    </div>
  );
}
