import { useMemo, useState } from 'react';
import { countWords } from './process';

const stats = [
  { key: 'words', label: 'Words' },
  { key: 'characters', label: 'Characters' },
  { key: 'charactersWithoutSpaces', label: 'Characters without spaces' },
  { key: 'sentences', label: 'Sentences' },
  { key: 'paragraphs', label: 'Paragraphs' },
  { key: 'lines', label: 'Lines' },
  { key: 'readingTimeMinutes', label: 'Reading time (minutes)' },
] as const;

export default function WordCounter() {
  const [text, setText] = useState('');
  const result = useMemo(() => countWords(text), [text]);
  const [copied, setCopied] = useState(false);

  async function copyResult() {
    const summary = stats.map((stat) => `${stat.label}: ${result[stat.key]}`).join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section
        className="rounded-panel border border-line bg-surface p-5 shadow-card"
        aria-label="Word Counter input"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your text</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={copyResult}
              className="inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted"
            >
              {copied ? 'Copied' : 'Copy result'}
            </button>
            <button
              type="button"
              onClick={() => setText('')}
              className="inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted"
            >
              Clear
            </button>
          </div>
        </div>
        <label className="sr-only" htmlFor="word-counter-input">
          Enter or paste your text
        </label>
        <textarea
          id="word-counter-input"
          dir="auto"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type or paste your text here. Urdu, Arabic, Hindi, and emoji are supported."
          rows={14}
          className="mt-4 w-full rounded-card border border-line bg-background px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted"
        />
        <p className="mt-3 text-sm text-ink-secondary">
          Counting happens in your browser as you type. Your text is not sent anywhere by this tool.
        </p>
      </section>

      <section
        className="rounded-panel border border-line bg-surface p-5 shadow-card"
        aria-label="Word Counter result"
        aria-live="polite"
      >
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
        <dl className="mt-4 grid gap-3">
          {stats.map((stat) => (
            <div
              key={stat.key}
              className="flex items-center justify-between gap-4 rounded-card bg-surface-muted px-4 py-3"
            >
              <dt className="text-sm font-medium text-ink-secondary">{stat.label}</dt>
              <dd className="text-lg font-extrabold text-ink">{result[stat.key]}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
