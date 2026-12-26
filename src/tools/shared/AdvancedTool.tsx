import { useState } from 'react';
import { PDFDocument as SecurePdfDocument } from '@cantoo/pdf-lib';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import mammoth from 'mammoth';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';

export type AdvancedVariant =
  | 'pdf-compressor' | 'pdf-protect' | 'pdf-unlock' | 'pdf-compare' | 'pdf-flatten'
  | 'pdf-grayscale' | 'document-merger' | 'document-splitter' | 'docx-to-pdf'
  | 'excel-to-pdf' | 'ppt-to-pdf' | 'docx-to-rtf' | 'rtf-to-docx' | 'odt-to-docx'
  | 'docx-to-odt' | 'doc-to-docx' | 'docx-to-doc';

const TITLES: Record<AdvancedVariant, string> = {
  'pdf-compressor': 'PDF Compressor', 'pdf-protect': 'PDF Protect', 'pdf-unlock': 'PDF Unlock',
  'pdf-compare': 'PDF Compare', 'pdf-flatten': 'PDF Flatten', 'pdf-grayscale': 'PDF Grayscale',
  'document-merger': 'Document Merger', 'document-splitter': 'Document Splitter',
  'docx-to-pdf': 'DOCX to PDF', 'excel-to-pdf': 'Excel to PDF', 'ppt-to-pdf': 'PPT to PDF',
  'docx-to-rtf': 'DOCX to RTF', 'rtf-to-docx': 'RTF to DOCX', 'odt-to-docx': 'ODT to DOCX',
  'docx-to-odt': 'DOCX to ODT', 'doc-to-docx': 'DOC to DOCX', 'docx-to-doc': 'DOCX to DOC',
};
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const smallClass = 'min-h-11 w-full rounded-button border border-line bg-background px-3 text-sm text-ink';
const MAX_BYTES = 50 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
}
function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
async function textToDocxBlob(text: string): Promise<Blob> {
  const doc = new Document({
    sections: [{
      children: text.split(/\n\s*\n/).filter((p) => p.trim()).map((part) =>
        new Paragraph({ children: [new TextRun(part.replace(/\n/g, ' '))] })),
    }],
  });
  return Packer.toBlob(doc);
}
async function linesToPdf(lines: string[], title: string): Promise<Blob> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595, 842]);
  let y = 790;
  page.drawText(title.slice(0, 70), { x: 48, y, size: 16, font: bold, color: rgb(0.06, 0.09, 0.16) });
  y -= 34;
  for (const rawLine of lines) {
    const words = rawLine.split(/\s+/).filter(Boolean);
    if (!words.length) { y -= 12; continue; }
    let line = '';
    const wrapped: string[] = [];
    for (const word of words) {
      const safeWord = word.replace(/[^\x20-\x7E]/g, '');
      if (!safeWord) continue;
      if (font.widthOfTextAtSize(line + safeWord, 11) > 499 && line) { wrapped.push(line); line = ''; }
      line += safeWord + ' ';
    }
    if (line.trim()) wrapped.push(line.trim());
    for (const part of wrapped) {
      if (y < 56) { page = pdf.addPage([595, 842]); y = 790; }
      page.drawText(part, { x: 48, y, size: 11, font, color: rgb(0.12, 0.16, 0.22) });
      y -= 16;
    }
    y -= 6;
  }
  const bytes = await pdf.save();
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
}
async function pdfPageTexts(file: File): Promise<string[]> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const texts: string[] = [];
  for (let number = 1; number <= doc.numPages; number += 1) {
    const page = await doc.getPage(number);
    const content = await page.getTextContent();
    texts.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' '));
  }
  return texts;
}
async function renderPdfCanvases(file: File, scale: number): Promise<HTMLCanvasElement[]> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const canvases: HTMLCanvasElement[] = [];
  for (let number = 1; number <= doc.numPages; number += 1) {
    const page = await doc.getPage(number);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available in this browser.');
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    canvases.push(canvas);
  }
  return canvases;
}

export default function AdvancedTool({ variant }: { variant: AdvancedVariant }) {
  const [files, setFiles] = useState<File[]>([]);
  const [password, setPassword] = useState('');
  const [parts, setParts] = useState(2);
  const [downloads, setDownloads] = useState<{ name: string; url: string; size: number }[]>([]);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const title = TITLES[variant];
  const multiple = ['pdf-compare', 'document-merger'].includes(variant);
  const accept = variant.startsWith('pdf-') ? 'application/pdf,.pdf'
    : variant === 'excel-to-pdf' ? '.xlsx'
    : variant === 'ppt-to-pdf' ? '.pptx'
    : variant === 'rtf-to-docx' ? '.rtf'
    : variant === 'odt-to-docx' ? '.odt'
    : variant === 'doc-to-docx' ? '.doc'
    : '.docx';

  function addDownload(name: string, blob: Blob) {
    setDownloads((current) => [...current, { name, url: URL.createObjectURL(blob), size: blob.size }]);
  }

  async function process() {
    if (!files.length) return;
    setBusy(true); setError(''); setDownloads([]); setInfo('');
    try {
      const file = files[0];
      const base = file.name.replace(/\.[^.]+$/, '') || 'document';
      if (variant === 'pdf-protect') {
        if (password.length < 4) throw new Error('Enter a password of at least 4 characters.');
        const doc = await SecurePdfDocument.load(await file.arrayBuffer());
        doc.encrypt({ userPassword: password, ownerPassword: password });
        const bytes = await doc.save();
        addDownload(`${base}-protected.pdf`, new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }));
        setInfo('Password protection added with AES-256 encryption. Keep your password safe, it cannot be recovered.');
      } else if (variant === 'pdf-unlock') {
        const doc = await SecurePdfDocument.load(await file.arrayBuffer(), { password });
        const bytes = await doc.save();
        addDownload(`${base}-unlocked.pdf`, new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }));
        setInfo('Password removed using the password you entered.');
      } else if (variant === 'pdf-flatten') {
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        const form = doc.getForm();
        const count = form.getFields().length;
        form.flatten();
        const bytes = await doc.save();
        addDownload(`${base}-flattened.pdf`, new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }));
        setInfo(count ? `${count} form field${count === 1 ? '' : 's'} flattened into the page.` : 'No form fields were found. The PDF was re-saved unchanged in content.');
      } else if (variant === 'pdf-compressor') {
        const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
        doc.setProducer('Nexusedia');
        const bytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        addDownload(`${base}-compressed.pdf`, blob);
        const saved = Math.max(0, Math.round((1 - blob.size / file.size) * 100));
        setInfo(`Original: ${formatBytes(file.size)}\nCompressed: ${formatBytes(blob.size)}\nSaved: ${saved}%\nCompression result depends on the file. Already optimized PDFs may not shrink much.`);
      } else if (variant === 'pdf-grayscale') {
        const canvases = await renderPdfCanvases(file, 1.6);
        const pdf = await PDFDocument.create();
        for (const canvas of canvases) {
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;
          for (let i = 0; i < data.length; i += 4) {
            const gray = Math.round(data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
            data[i] = gray; data[i + 1] = gray; data[i + 2] = gray;
          }
          ctx.putImageData(imageData, 0, 0);
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
          if (!blob) continue;
          const embedded = await pdf.embedJpg(new Uint8Array(await blob.arrayBuffer()));
          const page = pdf.addPage([canvas.width / 1.6, canvas.height / 1.6]);
          page.drawImage(embedded, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
        }
        const bytes = await pdf.save();
        addDownload(`${base}-grayscale.pdf`, new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }));
        setInfo(`${canvases.length} page${canvases.length === 1 ? '' : 's'} converted to grayscale.`);
      } else if (variant === 'pdf-compare') {
        if (files.length < 2) throw new Error('Choose two PDF files to compare.');
        const [first, second] = await Promise.all([pdfPageTexts(files[0]), pdfPageTexts(files[1])]);
        const lines = [
          `First PDF: ${files[0].name}, ${first.length} pages, ${formatBytes(files[0].size)}`,
          `Second PDF: ${files[1].name}, ${second.length} pages, ${formatBytes(files[1].size)}`,
          '',
        ];
        const total = Math.max(first.length, second.length);
        let identical = 0;
        for (let i = 0; i < total; i += 1) {
          const a = (first[i] ?? '').replace(/\s+/g, ' ').trim();
          const b = (second[i] ?? '').replace(/\s+/g, ' ').trim();
          if (a === b) { identical += 1; lines.push(`Page ${i + 1}: identical text`); }
          else {
            lines.push(`Page ${i + 1}: different text`);
            lines.push(`  First: ${a.slice(0, 160)}${a.length > 160 ? '...' : ''}`);
            lines.push(`  Second: ${b.slice(0, 160)}${b.length > 160 ? '...' : ''}`);
          }
        }
        lines.push('', `${identical} of ${total} pages have identical text.`);
        setInfo(lines.join('\n'));
      } else if (variant === 'document-merger') {
        const texts: string[] = [];
        for (const item of files) {
          texts.push((await mammoth.extractRawText({ arrayBuffer: await item.arrayBuffer() })).value.trim());
        }
        addDownload('nexusedia-merged.docx', await textToDocxBlob(texts.join('\n\n')));
        setInfo(`${files.length} documents merged into one DOCX. Text and paragraphs are preserved; complex styling may change.`);
      } else if (variant === 'document-splitter') {
        const text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
        const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim());
        const count = Math.max(2, Math.min(20, parts));
        const perPart = Math.ceil(paragraphs.length / count);
        for (let i = 0; i < count; i += 1) {
          const slice = paragraphs.slice(i * perPart, (i + 1) * perPart);
          if (!slice.length) break;
          addDownload(`${base}-part-${i + 1}.docx`, await textToDocxBlob(slice.join('\n\n')));
        }
        setInfo(`Document split into ${Math.ceil(paragraphs.length / perPart)} parts by paragraphs.`);
      } else if (variant === 'docx-to-pdf') {
        const text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
        addDownload(`${base}.pdf`, await linesToPdf(text.split('\n'), base));
        setInfo('PDF created from the document text. Complex layout and images may differ from the original.');
      } else if (variant === 'excel-to-pdf') {
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(await file.arrayBuffer());
        const lines: string[] = [];
        workbook.worksheets.forEach((sheet) => {
          lines.push(`Sheet: ${sheet.name}`, '');
          sheet.eachRow({ includeEmpty: false }, (row) => {
            const values: string[] = [];
            row.eachCell({ includeEmpty: true }, (cell) => { values.push(String(cell.value ?? '')); });
            lines.push(values.join('   |   '));
          });
          lines.push('');
        });
        addDownload(`${base}.pdf`, await linesToPdf(lines, base));
        setInfo('PDF created from the spreadsheet values.');
      } else if (variant === 'ppt-to-pdf') {
        const zip = await JSZip.loadAsync(await file.arrayBuffer());
        const slideFiles = Object.keys(zip.files)
          .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
          .sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]));
        const lines: string[] = [];
        for (let i = 0; i < slideFiles.length; i += 1) {
          const xml = await zip.file(slideFiles[i])?.async('text') ?? '';
          const doc = new DOMParser().parseFromString(xml, 'application/xml');
          lines.push(`Slide ${i + 1}`, '');
          [...doc.getElementsByTagNameNS('*', 't')].forEach((node) => {
            const text = node.textContent?.trim();
            if (text) lines.push(text);
          });
          lines.push('');
        }
        addDownload(`${base}.pdf`, await linesToPdf(lines, base));
        setInfo(`PDF created from ${slideFiles.length} slides. Slide text is preserved; exact layout and animations are not reproduced.`);
      } else if (variant === 'docx-to-rtf' || variant === 'docx-to-doc') {
        const text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
        const escaped = text.replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}')
          .replace(/[^\x00-\x7F]/g, (ch) => `\\u${ch.charCodeAt(0)}?`)
          .split('\n').join('\\par\n');
        const rtf = `{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Arial;}}\\f0\\fs24 ${escaped}}`;
        const isDoc = variant === 'docx-to-doc';
        addDownload(`${base}.${isDoc ? 'doc' : 'rtf'}`, new Blob([rtf], { type: 'application/rtf' }));
        setInfo(isDoc
          ? 'DOC file created in RTF format, which Microsoft Word opens as a document. Text and paragraphs are preserved.'
          : 'RTF file created. Text and paragraphs are preserved.');
      } else if (variant === 'rtf-to-docx') {
        const rtf = await file.text();
        const text = rtf
          .replace(/\\par[d]?\b/g, '\n\n')
          .replace(/\\'[0-9a-fA-F]{2}/g, ' ')
          .replace(/\\u(-?\d+)\??/g, (_, code) => String.fromCharCode(Number(code) < 0 ? Number(code) + 65536 : Number(code)))
          .replace(/\{\\\*[^}]*\}/g, '')
          .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
          .replace(/[{}]/g, '')
          .replace(/\n{3,}/g, '\n\n')
          .trim();
        if (!text) throw new Error('No readable text was found in this RTF file.');
        addDownload(`${base}.docx`, await textToDocxBlob(text));
        setInfo('DOCX created from the RTF text.');
      } else if (variant === 'odt-to-docx') {
        const zip = await JSZip.loadAsync(await file.arrayBuffer());
        const content = zip.file('content.xml');
        if (!content) throw new Error('This ODT file could not be read.');
        const doc = new DOMParser().parseFromString(await content.async('text'), 'application/xml');
        const paragraphs = [...doc.getElementsByTagNameNS('*', 'p')]
          .map((node) => node.textContent?.trim() ?? '').filter(Boolean);
        addDownload(`${base}.docx`, await textToDocxBlob(paragraphs.join('\n\n')));
        setInfo('DOCX created from the ODT text and paragraphs.');
      } else if (variant === 'docx-to-odt') {
        const text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
        const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim())
          .map((part) => `<text:p>${escapeXml(part.replace(/\n/g, ' '))}</text:p>`).join('');
        const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2">
<office:body><office:text>${paragraphs}</office:text></office:body></office:document-content>`;
        const manifest = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
<manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/>
<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
</manifest:manifest>`;
        const zip = new JSZip();
        zip.file('mimetype', 'application/vnd.oasis.opendocument.text', { compression: 'STORE' });
        zip.file('content.xml', contentXml);
        zip.file('META-INF/manifest.xml', manifest);
        const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.oasis.opendocument.text' });
        addDownload(`${base}.odt`, blob);
        setInfo('ODT file created. Text and paragraphs are preserved.');
      } else if (variant === 'doc-to-docx') {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const chunks: string[] = [];
        let current = '';
        for (let i = 0; i < bytes.length - 1; i += 2) {
          const code = bytes[i] | (bytes[i + 1] << 8);
          if (code >= 32 && code < 0xd800) current += String.fromCharCode(code);
          else {
            if (current.trim().length >= 4) chunks.push(current.trim());
            current = '';
          }
        }
        if (current.trim().length >= 4) chunks.push(current.trim());
        const text = chunks.filter((chunk) => /[A-Za-z]{3,}/.test(chunk)).join('\n\n');
        if (!text) throw new Error('No readable text could be extracted from this old DOC file.');
        addDownload(`${base}.docx`, await textToDocxBlob(text));
        setInfo('DOCX created from the text inside the old DOC file. Formatting and images from the legacy format cannot be recovered in the browser.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Processing failed.');
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">{multiple ? 'Your files' : 'Your file'}</h2>
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
          <span>{multiple ? 'Choose files or drop them here' : 'Choose a file or drop it here'}</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
          <span className="text-xs">Maximum 50 MB each. Processing stays in your browser.</span>
          <input type="file" multiple={multiple} accept={accept} className="sr-only"
            onChange={(e) => {
              const chosen = e.target.files ? [...e.target.files] : [];
              if (chosen.some((f) => f.size > MAX_BYTES)) { setError('Each file must be 50 MB or smaller.'); return; }
              setFiles(chosen); setError(''); setDownloads([]); setInfo('');
            }} />
        </label>
        {files.length > 0 && <p className="mt-3 text-sm text-ink-secondary">{files.map((f) => f.name).join(', ')}</p>}
        {(variant === 'pdf-protect' || variant === 'pdf-unlock') && (
          <label className="mt-4 grid gap-1 text-sm font-medium text-ink">
            {variant === 'pdf-protect' ? 'New password' : 'Current PDF password'}
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={smallClass}
              autoComplete="off" placeholder="Enter password" />
            <span className="text-xs font-normal text-ink-secondary">
              {variant === 'pdf-unlock'
                ? 'Only unlock PDFs you own or have permission to open, using their correct password.'
                : 'The password is used only in your browser and is never sent anywhere.'}
            </span>
          </label>
        )}
        {variant === 'document-splitter' && (
          <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Number of parts
            <input type="number" min={2} max={20} value={parts} onChange={(e) => setParts(Number(e.target.value))} className={smallClass} />
          </label>
        )}
        <button type="button" onClick={() => void process()} disabled={!files.length || busy} className={`${activeClass} mt-5`}>
          {busy ? 'Processing...' : 'Process file'}
        </button>
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
        {info && <pre className="mt-4 whitespace-pre-wrap rounded-card bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">{info}</pre>}
        {downloads.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {downloads.map((item) => (
              <a key={item.name} href={item.url} download={item.name} className={activeClass}>
                Download {item.name} ({formatBytes(item.size)})
              </a>
            ))}
          </div>
        )}
        {!info && downloads.length === 0 && (
          <p className="mt-4 text-sm text-ink-secondary">Your result will appear here.</p>
        )}
      </section>
    </div>
  );
}
