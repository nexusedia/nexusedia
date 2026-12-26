import { useEffect, useState } from 'react';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { Document, Packer, Paragraph, TextRun } from 'docx';

export type OcrVariant =
  | 'image-to-text' | 'pdf-to-text' | 'scanned-pdf-ocr' | 'urdu-ocr' | 'arabic-ocr'
  | 'hindi-ocr' | 'multi-page-ocr' | 'ocr-to-word' | 'ocr-to-searchable-pdf' | 'ocr-text-export';

const TITLES: Record<OcrVariant, string> = {
  'image-to-text': 'Image to Text', 'pdf-to-text': 'PDF to Text', 'scanned-pdf-ocr': 'Scanned PDF OCR',
  'urdu-ocr': 'Urdu OCR', 'arabic-ocr': 'Arabic OCR', 'hindi-ocr': 'Hindi OCR',
  'multi-page-ocr': 'Multi Page OCR', 'ocr-to-word': 'OCR to Word',
  'ocr-to-searchable-pdf': 'OCR to Searchable PDF', 'ocr-text-export': 'OCR Text Export',
};
const DEFAULT_LANG: Partial<Record<OcrVariant, string>> = {
  'urdu-ocr': 'urd', 'arabic-ocr': 'ara', 'hindi-ocr': 'hin',
};
const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const smallClass = 'min-h-11 w-full rounded-button border border-line bg-background px-3 text-sm text-ink';
const MAX_BYTES = 50 * 1024 * 1024;

interface PageResult { text: string; canvas: HTMLCanvasElement | null }

async function fileToCanvases(file: File): Promise<HTMLCanvasElement[]> {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const pdfjs = await import('pdfjs-dist');
    const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const canvases: HTMLCanvasElement[] = [];
    for (let number = 1; number <= doc.numPages; number += 1) {
      const page = await doc.getPage(number);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is not available in this browser.');
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      canvases.push(canvas);
    }
    return canvases;
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('This image could not be opened.'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    canvas.getContext('2d')?.drawImage(image, 0, 0);
    return [canvas];
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}

export default function OcrTool({ variant }: { variant: OcrVariant }) {
  const [files, setFiles] = useState<File[]>([]);
  const [language, setLanguage] = useState(DEFAULT_LANG[variant] ?? 'eng');
  const [results, setResults] = useState<PageResult[]>([]);
  const [progress, setProgress] = useState('');
  const [download, setDownload] = useState<{ name: string; url: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [previews, setPreviews] = useState<string[]>([]);
  useEffect(() => {
    const urls = files.filter((f) => f.type.startsWith('image/')).map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);
  const title = TITLES[variant];
  const pdfInput = ['pdf-to-text', 'scanned-pdf-ocr', 'multi-page-ocr', 'ocr-to-searchable-pdf'].includes(variant);
  const fullText = results.map((page, i) => results.length > 1 ? `--- Page ${i + 1} ---\n${page.text}` : page.text).join('\n\n');

  async function process() {
    if (!files.length) return;
    setBusy(true); setError(''); setResults([]); setDownload(null);
    try {
      const { createWorker } = await import('tesseract.js');
      setProgress('Loading OCR engine and language data...');
      const localLanguages = ['eng', 'urd', 'ara', 'hin'];
      const useLocalLanguageData = language.split('+').every((code) => localLanguages.includes(code));
      const worker = await createWorker(language, undefined, {
        workerPath: `${window.location.origin}/ocr/worker.js`,
        corePath: `${window.location.origin}/ocr`,
        ...(useLocalLanguageData ? { langPath: `${window.location.origin}/ocr/lang` } : {}),
        logger: (message: { status: string; progress: number }) => {
          if (message.status === 'recognizing text') {
            setProgress(`Recognizing text: ${Math.round(message.progress * 100)}%`);
          }
        },
      });
      const pages: PageResult[] = [];
      try {
        for (const file of files) {
          const canvases = await fileToCanvases(file);
          for (let i = 0; i < canvases.length; i += 1) {
            setProgress(`Reading page ${pages.length + 1}...`);
            const { data } = await worker.recognize(canvases[i]);
            pages.push({ text: data.text.trim(), canvas: canvases[i] });
            setResults([...pages]);
          }
        }
      } finally {
        await worker.terminate();
      }
      setProgress('');
      const text = pages.map((page, i) => pages.length > 1 ? `--- Page ${i + 1} ---\n${page.text}` : page.text).join('\n\n');
      if (variant === 'ocr-to-word') {
        const doc = new Document({
          sections: [{
            children: text.split(/\n\s*\n/).map((part) =>
              new Paragraph({ children: [new TextRun(part.replace(/\n/g, ' '))] })),
          }],
        });
        const blob = await Packer.toBlob(doc);
        setDownload({ name: 'nexusedia-ocr.docx', url: URL.createObjectURL(blob) });
      } else if (variant === 'ocr-to-searchable-pdf') {
        const pdf = await PDFDocument.create();
        const font = await pdf.embedFont(StandardFonts.Helvetica);
        for (const page of pages) {
          if (!page.canvas) continue;
          const png = await new Promise<Blob | null>((resolve) => page.canvas?.toBlob(resolve, 'image/png'));
          if (!png) continue;
          const embedded = await pdf.embedPng(new Uint8Array(await png.arrayBuffer()));
          const pdfPage = pdf.addPage([page.canvas.width / 2, page.canvas.height / 2]);
          pdfPage.drawImage(embedded, { x: 0, y: 0, width: pdfPage.getWidth(), height: pdfPage.getHeight() });
          // Invisible text layer so the PDF becomes searchable and copyable.
          const words = page.text.split(/\s+/).filter(Boolean);
          let x = 24; let y = pdfPage.getHeight() - 24;
          for (const word of words) {
            const safe = word.replace(/[^\x20-\x7E]/g, '');
            if (!safe) continue;
            const width = font.widthOfTextAtSize(safe + ' ', 10);
            if (x + width > pdfPage.getWidth() - 24) { x = 24; y -= 14; }
            if (y < 24) break;
            pdfPage.drawText(safe, { x, y, size: 10, font, opacity: 0 });
            x += width;
          }
        }
        const bytes = await pdf.save();
        setDownload({
          name: 'nexusedia-searchable.pdf',
          url: URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' })),
        });
      } else {
        setDownload({
          name: 'nexusedia-ocr.txt',
          url: URL.createObjectURL(new Blob([text], { type: 'text/plain' })),
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'OCR failed. Please try a clearer image.');
      setProgress('');
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your file</h2>
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
          <span>{pdfInput ? 'Choose a PDF or image, or drop it here' : 'Choose an image or PDF, or drop it here'}</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
          <span className="text-xs">Maximum 50 MB. OCR runs in your browser.</span>
          <input type="file" multiple={variant === 'multi-page-ocr'} accept="image/*,application/pdf,.pdf" className="sr-only"
            onChange={(e) => {
              const chosen = e.target.files ? [...e.target.files] : [];
              if (chosen.some((f) => f.size > MAX_BYTES)) { setError('Each file must be 50 MB or smaller.'); return; }
              setFiles(chosen); setError(''); setResults([]); setDownload(null);
            }} />
        </label>
        {files.length > 0 && <p className="mt-3 text-sm text-ink-secondary">{files.map((f) => f.name).join(', ')}</p>}
        {previews.length > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            {previews.map((url, index) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={url} src={url} alt={`Selected image ${index + 1} preview`}
                className="max-h-64 w-full rounded-card border border-line object-contain" />
            ))}
          </div>
        )}
        <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Document language
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={smallClass}>
            <option value="eng">English</option>
            <option value="urd">Urdu</option>
            <option value="ara">Arabic</option>
            <option value="hin">Hindi</option>
            <option value="fas">Persian</option>
            <option value="ben">Bengali</option>
            <option value="tam">Tamil</option>
            <option value="tel">Telugu</option>
            <option value="spa">Spanish</option>
            <option value="fra">French</option>
            <option value="deu">German</option>
            <option value="por">Portuguese</option>
            <option value="ita">Italian</option>
            <option value="nld">Dutch</option>
            <option value="tur">Turkish</option>
            <option value="rus">Russian</option>
            <option value="chi_sim">Chinese (Simplified)</option>
            <option value="jpn">Japanese</option>
            <option value="kor">Korean</option>
            <option value="eng+urd">English + Urdu</option>
            <option value="eng+ara">English + Arabic</option>
            <option value="eng+hin">English + Hindi</option>
          </select>
        </label>
        <p className="mt-3 rounded-card bg-surface-muted px-4 py-3 text-sm leading-6 text-ink-secondary">
          Clear printed text works best. Urdu, Arabic and Hindi joined letters and handwriting
          can produce errors, so please check the result. Language data downloads once in your browser.
        </p>
        <button type="button" onClick={() => void process()} disabled={!files.length || busy} className={`${activeClass} mt-5`}>
          {busy ? 'Reading text...' : 'Start OCR'}
        </button>
        {progress && <p className="mt-3 text-sm font-medium text-ink" aria-live="polite">{progress}</p>}
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Extracted text</h2>
          {download && <a href={download.url} download={download.name} className={activeClass}>Download {download.name}</a>}
        </div>
        {fullText ? (
          <>
            <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Result
              <textarea value={fullText} readOnly rows={14} dir="auto"
                className="w-full rounded-card border border-line bg-surface-muted px-4 py-3 text-base leading-7 text-ink" />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={buttonClass} onClick={() => void navigator.clipboard.writeText(fullText)}>Copy text</button>
              {variant === 'ocr-text-export' && (
                <>
                  <a className={buttonClass} download="nexusedia-ocr.md"
                    href={URL.createObjectURL(new Blob([fullText], { type: 'text/markdown' }))}>Download Markdown</a>
                  <a className={buttonClass} download="nexusedia-ocr.json"
                    href={URL.createObjectURL(new Blob([JSON.stringify({ pages: results.map((p) => p.text) }, null, 2)], { type: 'application/json' }))}>Download JSON</a>
                </>
              )}
            </div>
          </>
        ) : (
          <p className="mt-4 text-sm text-ink-secondary">Extracted text will appear here.</p>
        )}
      </section>
    </div>
  );
}
