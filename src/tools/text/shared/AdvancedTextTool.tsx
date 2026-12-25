import { useMemo, useState } from 'react';
import { countWords } from '../word-counter/process';
import {
  duplicateWords, findAndReplace, generateLorem, joinLines, morseToText,
  repeatText, splitText, textToMorse,
} from './textTools';

export type AdvancedVariant =
  | 'find-and-replace' | 'text-compare' | 'duplicate-word-finder' | 'text-splitter'
  | 'text-joiner' | 'text-repeater' | 'morse-code-converter' | 'lorem-ipsum-generator';

const TITLES: Record<AdvancedVariant, string> = {
  'find-and-replace': 'Find and Replace',
  'text-compare': 'Text Compare',
  'duplicate-word-finder': 'Duplicate Word Finder',
  'text-splitter': 'Text Splitter',
  'text-joiner': 'Text Joiner',
  'text-repeater': 'Text Repeater',
  'morse-code-converter': 'Morse Code Converter',
  'lorem-ipsum-generator': 'Lorem Ipsum Generator',
};

const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const inputClass = 'w-full rounded-card border border-line bg-background px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted';
const outputClass = 'w-full rounded-card border border-line bg-surface-muted px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted';
const smallInputClass = 'min-h-11 rounded-button border border-line bg-background px-3 text-sm text-ink';

export default function AdvancedTextTool({ variant }: { variant: AdvancedVariant }) {
  const [text, setText] = useState('');
  const [second, setSecond] = useState('');
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [delimiter, setDelimiter] = useState(',');
  const [times, setTimes] = useState(3);
  const [morseDirection, setMorseDirection] = useState<'to' | 'from'>('to');
  const [paragraphs, setParagraphs] = useState(3);
  const [sentences, setSentences] = useState(4);
  const [seed, setSeed] = useState(42);
  const [copied, setCopied] = useState(false);
  const title = TITLES[variant];

  const { output, note } = useMemo(() => {
    switch (variant) {
      case 'find-and-replace': {
        const result = findAndReplace(text, find, replace, caseSensitive, wholeWord);
        return { output: result.output, note: find ? `${result.count} replacement${result.count === 1 ? '' : 's'} made.` : 'Enter the text to find.' };
      }
      case 'text-compare': {
        if (!text && !second) return { output: '', note: 'Enter both texts to compare them.' };
        const a = countWords(text); const b = countWords(second);
        const identical = text === second;
        const linesA = new Set(text.split(/\r\n|\r|\n/));
        const onlyB = second.split(/\r\n|\r|\n/).filter((line) => line.trim() && !linesA.has(line));
        return {
          output: identical ? 'The two texts are identical.' : `The texts are different.\n\nFirst text: ${a.words} words, ${a.characters} characters, ${a.lines} lines.\nSecond text: ${b.words} words, ${b.characters} characters, ${b.lines} lines.\n\nLines only in the second text:\n${onlyB.length ? onlyB.join('\n') : 'None'}`,
          note: identical ? 'No differences found.' : 'Differences found.',
        };
      }
      case 'duplicate-word-finder': {
        const dupes = duplicateWords(text);
        return {
          output: dupes.map((d) => `${d.word}: ${d.count}`).join('\n'),
          note: text ? `${dupes.length} duplicated word${dupes.length === 1 ? '' : 's'} found.` : 'Enter text to find duplicated words.',
        };
      }
      case 'text-splitter': {
        const parts = splitText(text, delimiter);
        return { output: parts.map((part, i) => `${i + 1}. ${part}`).join('\n'), note: text ? `${parts.length} part${parts.length === 1 ? '' : 's'}.` : 'Enter text and a separator.' };
      }
      case 'text-joiner':
        return { output: joinLines(text, delimiter), note: 'Lines are joined with your separator.' };
      case 'text-repeater':
        return { output: repeatText(text, times, delimiter === ',' ? '\n' : delimiter), note: `Repeated ${Math.max(0, Math.min(1000, times || 0))} times.` };
      case 'morse-code-converter':
        return { output: morseDirection === 'to' ? textToMorse(text) : morseToText(text), note: morseDirection === 'to' ? 'Letters and numbers become Morse code.' : 'Morse code becomes text. Use / between words.' };
      case 'lorem-ipsum-generator':
        return { output: generateLorem(paragraphs, sentences, seed), note: 'Use Generate again for a different sample.' };
    }
  }, [variant, text, second, find, replace, caseSensitive, wholeWord, delimiter, times, morseDirection, paragraphs, sentences, seed]);

  async function copy() {
    if (!output) return;
    try { await navigator.clipboard.writeText(output); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }
    catch { setCopied(false); }
  }
  function download() {
    if (!output) return;
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = `nexusedia-${variant}.txt`; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">{variant === 'lorem-ipsum-generator' ? 'Options' : 'Your text'}</h2>
          {variant !== 'lorem-ipsum-generator' && (
            <button type="button" onClick={() => { setText(''); setSecond(''); }} className={buttonClass}>Clear</button>
          )}
        </div>

        {variant === 'find-and-replace' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-ink">Find
              <input value={find} onChange={(e) => setFind(e.target.value)} className={smallInputClass} placeholder="Text to find" />
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink">Replace with
              <input value={replace} onChange={(e) => setReplace(e.target.value)} className={smallInputClass} placeholder="New text" />
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} /> Match case
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={wholeWord} onChange={(e) => setWholeWord(e.target.checked)} /> Whole word only
            </label>
          </div>
        )}
        {(variant === 'text-splitter' || variant === 'text-joiner') && (
          <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Separator
            <input value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className={smallInputClass} placeholder="For example , or |" />
          </label>
        )}
        {variant === 'text-repeater' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-ink">Repeat times
              <input type="number" min={0} max={1000} value={times} onChange={(e) => setTimes(Number(e.target.value))} className={smallInputClass} />
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink">Separator between repeats
              <input value={delimiter === ',' ? '' : delimiter} onChange={(e) => setDelimiter(e.target.value)} className={smallInputClass} placeholder="Leave empty for a new line" />
            </label>
          </div>
        )}
        {variant === 'morse-code-converter' && (
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Direction">
            <button type="button" aria-pressed={morseDirection === 'to'} onClick={() => setMorseDirection('to')} className={morseDirection === 'to' ? activeClass : buttonClass}>Text to Morse</button>
            <button type="button" aria-pressed={morseDirection === 'from'} onClick={() => setMorseDirection('from')} className={morseDirection === 'from' ? activeClass : buttonClass}>Morse to Text</button>
          </div>
        )}
        {variant === 'lorem-ipsum-generator' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-ink">Paragraphs
              <input type="number" min={1} max={50} value={paragraphs} onChange={(e) => setParagraphs(Number(e.target.value))} className={smallInputClass} />
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink">Sentences per paragraph
              <input type="number" min={1} max={20} value={sentences} onChange={(e) => setSentences(Number(e.target.value))} className={smallInputClass} />
            </label>
            <button type="button" onClick={() => setSeed(Math.floor(Math.random() * 1000000))} className={activeClass}>Generate again</button>
          </div>
        )}

        {variant !== 'lorem-ipsum-generator' && (
          <>
            <label className="sr-only" htmlFor="advanced-input">Enter or paste your text</label>
            <textarea id="advanced-input" dir="auto" value={text} onChange={(e) => setText(e.target.value)}
              placeholder={variant === 'text-compare' ? 'First text' : 'Type or paste your text here.'} rows={variant === 'text-compare' ? 7 : 12}
              className={`mt-4 ${inputClass}`} />
          </>
        )}
        {variant === 'text-compare' && (
          <>
            <label className="sr-only" htmlFor="advanced-second">Second text</label>
            <textarea id="advanced-second" dir="auto" value={second} onChange={(e) => setSecond(e.target.value)}
              placeholder="Second text" rows={7} className={`mt-4 ${inputClass}`} />
          </>
        )}
        <p className="mt-3 text-sm text-ink-secondary">Processing happens in your browser. Your text is not sent anywhere by this tool.</p>
      </section>

      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          <div className="flex gap-2">
            <button type="button" onClick={copy} disabled={!output} className={buttonClass}>{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={download} disabled={!output} className={buttonClass}>Download .txt</button>
          </div>
        </div>
        <label className="sr-only" htmlFor="advanced-output">Result</label>
        <textarea id="advanced-output" dir="auto" value={output} readOnly
          placeholder="Your result will appear here." rows={14} className={`mt-4 ${outputClass}`} />
        <p className="mt-3 text-sm text-ink-secondary" aria-live="polite">{note}</p>
      </section>
    </div>
  );
}
