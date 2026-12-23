import { useMemo, useState } from 'react';
import { countWords } from '../word-counter/process';
import { countLetters } from '../letter-counter/process';

export type CounterVariant = 'character' | 'sentence' | 'paragraph' | 'line' | 'letter';

const VARIANTS: Record<CounterVariant, { title: string; stats: { key: string; label: string }[] }> = {
  character: {
    title: 'Character Counter',
    stats: [
      { key: 'characters', label: 'Characters' },
      { key: 'charactersWithoutSpaces', label: 'Characters without spaces' },
      { key: 'words', label: 'Words' },
      { key: 'lines', label: 'Lines' },
    ],
  },
  sentence: {
    title: 'Sentence Counter',
    stats: [
      { key: 'sentences', label: 'Sentences' },
      { key: 'words', label: 'Words' },
      { key: 'characters', label: 'Characters' },
      { key: 'paragraphs', label: 'Paragraphs' },
    ],
  },
  paragraph: {
    title: 'Paragraph Counter',
    stats: [
      { key: 'paragraphs', label: 'Paragraphs' },
      { key: 'sentences', label: 'Sentences' },
      { key: 'words', label: 'Words' },
      { key: 'characters', label: 'Characters' },
    ],
  },
  line: {
    title: 'Line Counter',
    stats: [
      { key: 'lines', label: 'Lines' },
      { key: 'paragraphs', label: 'Paragraphs' },
      { key: 'words', label: 'Words' },
      { key: 'characters', label: 'Characters' },
    ],
  },
  letter: {
    title: 'Letter Counter',
    stats: [
      { key: 'letters', label: 'Letters' },
      { key: 'characters', label: 'Characters' },
      { key: 'words', label: 'Words' },
      { key: 'sentences', label: 'Sentences' },
    ],
  },
};

export default function CounterTool({ variant }: { variant: CounterVariant }) {
  const config = VARIANTS[variant];
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const result = useMemo<Record<string, number>>(
    () => ({ ...countWords(text), letters: countLetters(text) }),
    [text],
  );

  async function copyResult() {
    const summary = config.stats.map((stat) => `${stat.label}: ${result[stat.key]}`).join('\n');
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
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${config.title} input`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your text</h2>
          <div className="flex gap-2">
            <button type="button" onClick={copyResult} className="inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted">
              {copied ? 'Copied' : 'Copy result'}
            </button>
            <button type="button" onClick={() => setText('')} className="inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted">
              Clear
            </button>
          </div>
        </div>
        <label className="sr-only" htmlFor={`${variant}-counter-input`}>Enter or paste your text</label>
        <textarea
          id={`${variant}-counter-input`}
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

      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${config.title} result`} aria-live="polite">
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
        <dl className="mt-4 grid gap-3">
          {config.stats.map((stat) => (
            <div key={stat.key} className="flex items-center justify-between gap-4 rounded-card bg-surface-muted px-4 py-3">
              <dt className="text-sm font-medium text-ink-secondary">{stat.label}</dt>
              <dd className="text-lg font-extrabold text-ink">{result[stat.key]}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
