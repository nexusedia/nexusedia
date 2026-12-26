import { useState } from 'react';
import mammoth from 'mammoth';
import TurndownService from 'turndown';
import { marked } from 'marked';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import JSZip from 'jszip';
import { countWords } from '../../text/word-counter/process';

export type DocumentVariant =
  | 'docx-to-txt' | 'docx-to-html' | 'docx-to-markdown' | 'txt-to-docx' | 'html-to-docx'
  | 'markdown-to-docx' | 'document-page-counter' | 'document-word-counter'
  | 'document-metadata-viewer' | 'document-viewer';

const TITLES: Record<DocumentVariant, string> = {
  'docx-to-txt': 'DOCX to TXT', 'docx-to-html': 'DOCX to HTML', 'docx-to-markdown': 'DOCX to Markdown',
  'txt-to-docx': 'TXT to DOCX', 'html-to-docx': 'HTML to DOCX', 'markdown-to-docx': 'Markdown to DOCX',
  'document-page-counter': 'Document Page Counter', 'document-word-counter': 'Document Word Counter',
  'document-metadata-viewer': 'Document Metadata Viewer', 'document-viewer': 'Document Viewer',
};
const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const MAX_BYTES = 25 * 1024 * 1024;

function htmlToParagraphs(html: string): Paragraph[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const paragraphs: Paragraph[] = [];
  const blocks = doc.body.querySelectorAll('h1,h2,h3,h4,p,li,blockquote,pre');
  if (!blocks.length && doc.body.textContent?.trim()) {
    return [new Paragraph({ children: [new TextRun(doc.body.textContent.trim())] })];
  }
  blocks.forEach((block) => {
    const text = block.textContent?.trim() ?? '';
    if (!text) return;
    const tag = block.tagName.toLowerCase();
    const heading = tag === 'h1' ? HeadingLevel.HEADING_1
      : tag === 'h2' ? HeadingLevel.HEADING_2
      : tag === 'h3' ? HeadingLevel.HEADING_3
      : tag === 'h4' ? HeadingLevel.HEADING_4 : undefined;
    paragraphs.push(new Paragraph({
      heading,
      bullet: tag === 'li' ? { level: 0 } : undefined,
      children: [new TextRun({ text, bold: Boolean(heading), italics: tag === 'blockquote' })],
    }));
  });
  return paragraphs.length ? paragraphs : [new Paragraph('')];
}

async function makeDocx(paragraphs: Paragraph[]): Promise<Blob> {
  const doc = new Document({ sections: [{ children: paragraphs }] });
  return Packer.toBlob(doc);
}

export default function DocumentTool({ variant }: { variant: DocumentVariant }) {
  const [file, setFile] = useState<File | null>(null);
  const [textInput, setTextInput] = useState('');
  const [output, setOutput] = useState('');
  const [htmlPreview, setHtmlPreview] = useState('');
  const [download, setDownload] = useState<{ name: string; url: string } | null>(null);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const title = TITLES[variant];
  const textInputMode = ['txt-to-docx', 'html-to-docx', 'markdown-to-docx'].includes(variant);

  async function process() {
    setBusy(true); setError(''); setDownload(null); setOutput(''); setHtmlPreview(''); setInfo('');
    try {
      if (textInputMode) {
        let text = textInput;
        if (!text.trim() && file) text = await file.text();
        if (!text.trim()) throw new Error('Paste your content or choose a file first.');
        let paragraphs: Paragraph[];
        if (variant === 'txt-to-docx') {
          paragraphs = text.split(/\n\s*\n/).map((part) =>
            new Paragraph({ children: part.split('\n').map((line, i) =>
              new TextRun({ text: line, break: i > 0 ? 1 : undefined })) }));
        } else if (variant === 'html-to-docx') {
          paragraphs = htmlToParagraphs(text);
        } else {
          paragraphs = htmlToParagraphs(await marked.parse(text));
        }
        const blob = await makeDocx(paragraphs);
        setDownload({ name: 'nexusedia-document.docx', url: URL.createObjectURL(blob) });
        setInfo('Your DOCX document is ready.');
        return;
      }
      if (!file) return;
      const buffer = await file.arrayBuffer();
      const base = file.name.replace(/\.[^.]+$/, '') || 'document';
      if (variant === 'document-metadata-viewer') {
        const zip = await JSZip.loadAsync(buffer);
        const lines = [`File name: ${file.name}`, `Size: ${(file.size / 1024).toFixed(1)} KB`];
        const core = zip.file('docProps/core.xml');
        if (core) {
          const xml = await core.async('text');
          const doc = new DOMParser().parseFromString(xml, 'application/xml');
          const labels: Record<string, string> = {
            title: 'Title', creator: 'Author', subject: 'Subject', keywords: 'Keywords',
            description: 'Description', lastModifiedBy: 'Last modified by', created: 'Created', modified: 'Modified',
          };
          for (const [tag, label] of Object.entries(labels)) {
            const value = doc.getElementsByTagNameNS('*', tag)[0]?.textContent?.trim();
            if (value) lines.push(`${label}: ${value}`);
          }
        }
        const app = zip.file('docProps/app.xml');
        if (app) {
          const xml = await app.async('text');
          const doc = new DOMParser().parseFromString(xml, 'application/xml');
          for (const tag of ['Pages', 'Words', 'Characters', 'Paragraphs', 'Company']) {
            const value = doc.getElementsByTagNameNS('*', tag)[0]?.textContent?.trim();
            if (value) lines.push(`${tag}: ${value}`);
          }
        }
        setInfo(lines.join('\n'));
        return;
      }
      const raw = await mammoth.extractRawText({ arrayBuffer: buffer });
      const text = raw.value;
      if (variant === 'docx-to-txt') {
        setOutput(text);
        setDownload({ name: `${base}.txt`, url: URL.createObjectURL(new Blob([text], { type: 'text/plain' })) });
      } else if (variant === 'docx-to-html' || variant === 'document-viewer') {
        const html = (await mammoth.convertToHtml({ arrayBuffer: buffer })).value;
        setHtmlPreview(html);
        if (variant === 'docx-to-html') {
          const full = `<!DOCTYPE html>\n<html lang="en">\n<head><meta charset="utf-8"><title>${base}</title></head>\n<body>\n${html}\n</body>\n</html>`;
          setOutput(full);
          setDownload({ name: `${base}.html`, url: URL.createObjectURL(new Blob([full], { type: 'text/html' })) });
        }
      } else if (variant === 'docx-to-markdown') {
        const html = (await mammoth.convertToHtml({ arrayBuffer: buffer })).value;
        const markdown = new TurndownService({ headingStyle: 'atx' }).turndown(html);
        setOutput(markdown);
        setDownload({ name: `${base}.md`, url: URL.createObjectURL(new Blob([markdown], { type: 'text/markdown' })) });
      } else if (variant === 'document-word-counter') {
        const counts = countWords(text);
        setInfo(`Words: ${counts.words}\nCharacters: ${counts.characters}\nCharacters without spaces: ${counts.charactersWithoutSpaces}\nSentences: ${counts.sentences}\nParagraphs: ${counts.paragraphs}\nLines: ${counts.lines}\nReading time: ${counts.readingTimeMinutes} minute${counts.readingTimeMinutes === 1 ? '' : 's'}`);
        setOutput(text);
      } else if (variant === 'document-page-counter') {
        const zip = await JSZip.loadAsync(buffer);
        let pages = 0;
        const app = zip.file('docProps/app.xml');
        if (app) {
          const xml = await app.async('text');
          const match = xml.match(/<Pages>(\d+)<\/Pages>/);
          if (match) pages = Number(match[1]);
        }
        const counts = countWords(text);
        const estimated = Math.max(1, Math.ceil(counts.words / 500));
        setInfo(pages
          ? `Pages recorded in the document: ${pages}\nWords: ${counts.words}`
          : `This document does not record an exact page count.\nEstimated pages at about 500 words per page: ${estimated}\nWords: ${counts.words}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This document could not be processed.');
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your document</h2>
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
          <span>Choose a file or drop it here</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
          <span className="text-xs">{textInputMode ? 'Text, HTML or Markdown file, or paste below' : 'DOCX file'}, maximum 25 MB. Processing stays in your browser.</span>
          <input type="file" accept={textInputMode ? '.txt,.html,.htm,.md,text/plain,text/html,text/markdown' : '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document'}
            className="sr-only" onChange={(e) => {
              const chosen = e.target.files?.[0] ?? null;
              if (chosen && chosen.size > MAX_BYTES) { setError('The file must be 25 MB or smaller.'); return; }
              setFile(chosen); setError('');
            }} />
        </label>
        {file && <p className="mt-3 text-sm text-ink-secondary">{file.name}, {(file.size / 1024).toFixed(1)} KB</p>}
        {textInputMode && (
          <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Or paste your content
            <textarea value={textInput} onChange={(e) => setTextInput(e.target.value)} rows={10}
              placeholder={variant === 'markdown-to-docx' ? '# Heading\n\nYour text' : 'Type or paste your content here.'}
              className="w-full rounded-card border border-line bg-background px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted" />
          </label>
        )}
        <button type="button" onClick={() => void process()} disabled={busy || (!file && !textInput.trim())} className={`${activeClass} mt-5`}>
          {busy ? 'Processing...' : 'Process document'}
        </button>
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          {download && <a href={download.url} download={download.name} className={activeClass}>Download {download.name}</a>}
        </div>
        {info && <pre className="mt-4 whitespace-pre-wrap rounded-card bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">{info}</pre>}
        {htmlPreview && (
          <div className="mt-4 max-h-[36rem] overflow-y-auto rounded-card border border-line bg-white px-5 py-4 text-slate-900 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-bold [&_p]:my-2"
            dangerouslySetInnerHTML={{ __html: htmlPreview }} />
        )}
        {output && (
          <>
            <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Output
              <textarea value={output} readOnly rows={12}
                className="w-full rounded-card border border-line bg-surface-muted px-4 py-3 font-mono text-sm leading-6 text-ink" />
            </label>
            <button type="button" className={`${buttonClass} mt-3`} onClick={() => void navigator.clipboard.writeText(output)}>Copy output</button>
          </>
        )}
        {!info && !output && !htmlPreview && !download && (
          <p className="mt-4 text-sm text-ink-secondary">Your result will appear here.</p>
        )}
      </section>
    </div>
  );
}
