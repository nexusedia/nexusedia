import { useEffect, useMemo, useState } from 'react';
import {
  formatCss, formatHtml, formatJs, formatJson, formatSql, formatXml, generateUuids,
  hashText, minifyCss, minifyHtml, minifyJs, minifySql, testRegex, validateJson, validateXml,
} from './devTools';

export type DevVariant =
  | 'json-formatter' | 'json-validator' | 'xml-formatter' | 'xml-validator'
  | 'html-formatter' | 'html-minifier' | 'css-formatter' | 'css-minifier'
  | 'javascript-formatter' | 'javascript-minifier' | 'sql-formatter' | 'sql-minifier'
  | 'regex-tester' | 'uuid-generator' | 'hash-generator';

const TITLES: Record<DevVariant, string> = {
  'json-formatter': 'JSON Formatter', 'json-validator': 'JSON Validator',
  'xml-formatter': 'XML Formatter', 'xml-validator': 'XML Validator',
  'html-formatter': 'HTML Formatter', 'html-minifier': 'HTML Minifier',
  'css-formatter': 'CSS Formatter', 'css-minifier': 'CSS Minifier',
  'javascript-formatter': 'JavaScript Formatter', 'javascript-minifier': 'JavaScript Minifier',
  'sql-formatter': 'SQL Formatter', 'sql-minifier': 'SQL Minifier',
  'regex-tester': 'Regex Tester', 'uuid-generator': 'UUID Generator', 'hash-generator': 'Hash Generator',
};
const RUNNERS: Partial<Record<DevVariant, (text: string) => string>> = {
  'xml-formatter': formatXml, 'xml-validator': validateXml,
  'html-formatter': formatHtml, 'html-minifier': minifyHtml,
  'css-formatter': formatCss, 'css-minifier': minifyCss,
  'javascript-formatter': formatJs, 'javascript-minifier': minifyJs,
  'sql-formatter': formatSql, 'sql-minifier': minifySql,
  'json-validator': validateJson,
};
const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const inputClass = 'w-full rounded-card border border-line bg-background px-4 py-3 font-mono text-sm leading-6 text-ink placeholder:text-ink-muted';
const outputClass = 'w-full rounded-card border border-line bg-surface-muted px-4 py-3 font-mono text-sm leading-6 text-ink placeholder:text-ink-muted';
const smallClass = 'min-h-11 rounded-button border border-line bg-background px-3 text-sm text-ink';

export default function DevTool({ variant }: { variant: DevVariant }) {
  const [text, setText] = useState('');
  const [indent, setIndent] = useState('2');
  const [sortKeys, setSortKeys] = useState(false);
  const [pattern, setPattern] = useState('');
  const [flags, setFlags] = useState('gi');
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [uuidSeed, setUuidSeed] = useState(0);
  const [algorithm, setAlgorithm] = useState('SHA-256');
  const [hash, setHash] = useState('');
  const [copied, setCopied] = useState(false);
  const title = TITLES[variant];

  useEffect(() => {
    let live = true;
    if (variant === 'hash-generator' && text) {
      hashText(text, algorithm).then((value) => { if (live) setHash(value); }).catch(() => { if (live) setHash(''); });
    } else setHash('');
    return () => { live = false; };
  }, [variant, text, algorithm]);

  const { output, error } = useMemo(() => {
    try {
      if (variant === 'uuid-generator') return { output: generateUuids(count, uppercase), error: '' };
      if (variant === 'hash-generator') return { output: hash, error: '' };
      if (!text) return { output: '', error: '' };
      if (variant === 'json-formatter') {
        return { output: formatJson(text, indent === 'tab' ? '\t' : Number(indent), sortKeys), error: '' };
      }
      if (variant === 'regex-tester') {
        if (!pattern) return { output: '', error: '' };
        return { output: testRegex(pattern, flags, text), error: '' };
      }
      const runner = RUNNERS[variant];
      return { output: runner ? runner(text) : '', error: '' };
    } catch (e) {
      return { output: '', error: e instanceof Error ? e.message : 'This input could not be processed.' };
    }
    // uuidSeed forces regeneration
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, text, indent, sortKeys, pattern, flags, count, uppercase, hash, uuidSeed]);

  async function copy() {
    if (!output) return;
    try { await navigator.clipboard.writeText(output); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }
    catch { setCopied(false); }
  }
  function download() {
    if (!output) return;
    const ext = variant.startsWith('json') ? 'json' : variant.startsWith('xml') ? 'xml' : variant.startsWith('html') ? 'html' : variant.startsWith('css') ? 'css' : variant.startsWith('javascript') ? 'js' : variant.startsWith('sql') ? 'sql' : 'txt';
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = `nexusedia-${variant}.${ext}`; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">{variant === 'uuid-generator' ? 'Options' : 'Your input'}</h2>
          {variant !== 'uuid-generator' && <button type="button" onClick={() => setText('')} className={buttonClass}>Clear</button>}
        </div>
        {variant === 'json-formatter' && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-ink">Indent
              <select value={indent} onChange={(e) => setIndent(e.target.value)} className={smallClass}>
                <option value="2">2 spaces</option><option value="4">4 spaces</option><option value="tab">Tab</option>
              </select>
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={sortKeys} onChange={(e) => setSortKeys(e.target.checked)} /> Sort keys A-Z
            </label>
          </div>
        )}
        {variant === 'regex-tester' && (
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
            <label className="grid gap-1 text-sm font-medium text-ink">Pattern
              <input value={pattern} onChange={(e) => setPattern(e.target.value)} className={`${smallClass} font-mono`} placeholder="For example \\d+" />
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink">Flags
              <input value={flags} onChange={(e) => setFlags(e.target.value.replace(/[^gimsuy]/g, ''))} className={`${smallClass} w-24 font-mono`} placeholder="gi" />
            </label>
          </div>
        )}
        {variant === 'uuid-generator' && (
          <div className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm font-medium text-ink">How many
              <input type="number" min={1} max={100} value={count} onChange={(e) => setCount(Number(e.target.value))} className={smallClass} />
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} /> Uppercase
            </label>
            <button type="button" onClick={() => setUuidSeed((s) => s + 1)} className={activeClass}>Generate new UUIDs</button>
          </div>
        )}
        {variant === 'hash-generator' && (
          <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Algorithm
            <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value)} className={smallClass}>
              <option>SHA-1</option><option>SHA-256</option><option>SHA-384</option><option>SHA-512</option>
            </select>
          </label>
        )}
        {variant !== 'uuid-generator' && (
          <>
            <label className="sr-only" htmlFor="dev-input">Enter or paste your input</label>
            <textarea id="dev-input" dir="auto" value={text} onChange={(e) => setText(e.target.value)}
              placeholder={variant === 'regex-tester' ? 'Test text' : 'Paste your code or text here.'} rows={14}
              className={`mt-4 ${inputClass}`} />
          </>
        )}
        <p className="mt-3 text-sm text-ink-secondary">Processing happens in your browser. Your input is not sent anywhere by this tool.</p>
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          <div className="flex gap-2">
            <button type="button" onClick={copy} disabled={!output} className={buttonClass}>{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={download} disabled={!output} className={buttonClass}>Download</button>
          </div>
        </div>
        {error ? (
          <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>
        ) : (
          <>
            <label className="sr-only" htmlFor="dev-output">Result</label>
            <textarea id="dev-output" dir="auto" value={output} readOnly placeholder="Your result will appear here." rows={14} className={`mt-4 ${outputClass}`} />
          </>
        )}
      </section>
    </div>
  );
}
