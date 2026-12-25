import { useMemo, useState } from 'react';
import {
  binaryToText, decodeBase64, decodeHtmlEntities, decodeUrl, encodeBase64,
  encodeHtmlEntities, encodeUrl, slugToText, textToBinary, textToSlug, trimText,
} from './textTools';

export type SimpleVariant =
  | 'text-to-slug' | 'slug-to-text' | 'text-trimmer' | 'url-encoder' | 'url-decoder'
  | 'html-entity-encoder' | 'html-entity-decoder' | 'base64-encoder' | 'base64-decoder'
  | 'binary-to-text' | 'text-to-binary';

const CONFIG: Record<SimpleVariant, { title: string; run: (text: string) => string }> = {
  'text-to-slug': { title: 'Text to Slug', run: textToSlug },
  'slug-to-text': { title: 'Slug to Text', run: slugToText },
  'text-trimmer': { title: 'Text Trimmer', run: trimText },
  'url-encoder': { title: 'URL Encoder', run: encodeUrl },
  'url-decoder': { title: 'URL Decoder', run: decodeUrl },
  'html-entity-encoder': { title: 'HTML Entity Encoder', run: encodeHtmlEntities },
  'html-entity-decoder': { title: 'HTML Entity Decoder', run: decodeHtmlEntities },
  'base64-encoder': { title: 'Base64 Encoder', run: encodeBase64 },
  'base64-decoder': { title: 'Base64 Decoder', run: decodeBase64 },
  'binary-to-text': { title: 'Binary to Text', run: binaryToText },
  'text-to-binary': { title: 'Text to Binary', run: textToBinary },
};

const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const inputClass = 'w-full rounded-card border border-line bg-background px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted';
function useCopyDownload(output: string, filename: string) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    if (!output) return;
    try { await navigator.clipboard.writeText(output); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }
    catch { setCopied(false); }
  }
  function download() {
    if (!output) return;
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url; link.download = filename; link.click();
    URL.revokeObjectURL(url);
  }
  return { copied, copy, download };
}

export default function SimpleTextTool({ variant }: { variant: SimpleVariant }) {
  const config = CONFIG[variant];
  const [text, setText] = useState('');
  const { output, error } = useMemo(() => {
    if (!text) return { output: '', error: '' };
    try { return { output: config.run(text), error: '' }; }
    catch { return { output: '', error: 'This input could not be decoded. Please check it and try again.' }; }
  }, [text, config]);
  const { copied, copy, download } = useCopyDownload(output, `nexusedia-${variant}.txt`);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${config.title} input`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your text</h2>
          <button type="button" onClick={() => setText('')} className={buttonClass}>Clear</button>
        </div>
        <label className="sr-only" htmlFor="simple-input">Enter or paste your text</label>
        <textarea id="simple-input" dir="auto" value={text} onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste your text here." rows={14} className={`mt-4 ${inputClass}`} />
        <p className="mt-3 text-sm text-ink-secondary">Processing happens in your browser as you type. Your text is not sent anywhere by this tool.</p>
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${config.title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          <div className="flex gap-2">
            <button type="button" onClick={copy} disabled={!output} className={buttonClass}>{copied ? 'Copied' : 'Copy'}</button>
            <button type="button" onClick={download} disabled={!output} className={buttonClass}>Download .txt</button>
          </div>
        </div>
        {error ? (
          <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>
        ) : (
          <>
            <label className="sr-only" htmlFor="simple-output">Result</label>
            <textarea id="simple-output" dir="auto" value={output} readOnly
              placeholder="Your result will appear here." rows={14}
              className="mt-4 w-full rounded-card border border-line bg-surface-muted px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted" />
          </>
        )}
      </section>
    </div>
  );
}
