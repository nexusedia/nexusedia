import { useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { bookletOrder, parsePageRange } from './pdfTools';

export type PdfVariant =
  | 'pdf-merger' | 'pdf-splitter' | 'pdf-to-jpg' | 'pdf-to-png' | 'jpg-to-pdf' | 'png-to-pdf'
  | 'pdf-reader' | 'pdf-page-organizer' | 'pdf-rotate' | 'pdf-crop' | 'pdf-delete-pages'
  | 'pdf-extract-pages' | 'pdf-add-pages' | 'pdf-watermark' | 'pdf-page-number' | 'pdf-sign'
  | 'pdf-metadata-editor' | 'pdf-header-footer' | 'pdf-booklet-maker' | 'pdf-form-filler';

const TITLES: Record<PdfVariant, string> = {
  'pdf-merger': 'PDF Merger', 'pdf-splitter': 'PDF Splitter', 'pdf-to-jpg': 'PDF to JPG',
  'pdf-to-png': 'PDF to PNG', 'jpg-to-pdf': 'JPG to PDF', 'png-to-pdf': 'PNG to PDF',
  'pdf-reader': 'PDF Reader', 'pdf-page-organizer': 'PDF Page Organizer', 'pdf-rotate': 'PDF Rotate',
  'pdf-crop': 'PDF Crop', 'pdf-delete-pages': 'PDF Delete Pages', 'pdf-extract-pages': 'PDF Extract Pages',
  'pdf-add-pages': 'PDF Add Pages', 'pdf-watermark': 'PDF Watermark', 'pdf-page-number': 'PDF Page Number',
  'pdf-sign': 'PDF Sign', 'pdf-metadata-editor': 'PDF Metadata Editor',
  'pdf-header-footer': 'PDF Header Footer', 'pdf-booklet-maker': 'PDF Booklet Maker',
  'pdf-form-filler': 'PDF Form Filler',
};
const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const smallClass = 'min-h-11 w-full rounded-button border border-line bg-background px-3 text-sm text-ink';
const MAX_BYTES = 50 * 1024 * 1024;

interface Download { name: string; url: string; size: number }

async function renderPdfPages(file: File, scale: number): Promise<{ canvas: HTMLCanvasElement; text: string }[]> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages: { canvas: HTMLCanvasElement; text: string }[] = [];
  for (let number = 1; number <= doc.numPages; number += 1) {
    const page = await doc.getPage(number);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available in this browser.');
    await page.render({ canvas, canvasContext: context, viewport }).promise;
    const content = await page.getTextContent();
    const text = content.items.map((item) => ('str' in item ? item.str : '')).join(' ');
    pages.push({ canvas, text });
  }
  return pages;
}

export default function PdfTool({ variant }: { variant: PdfVariant }) {
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [downloads, setDownloads] = useState<Download[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [extractedText, setExtractedText] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [range, setRange] = useState('');
  const [order, setOrder] = useState('');
  const [angle, setAngle] = useState(90);
  const [cropPercent, setCropPercent] = useState(10);
  const [blankCount, setBlankCount] = useState(1);
  const [position, setPosition] = useState('end');
  const [overlayText, setOverlayText] = useState(variant === 'pdf-watermark' ? 'CONFIDENTIAL' : 'Nexusedia');
  const [headerText, setHeaderText] = useState('');
  const [footerText, setFooterText] = useState('');
  const [opacity, setOpacity] = useState(25);
  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [metaSubject, setMetaSubject] = useState('');
  const [metaKeywords, setMetaKeywords] = useState('');
  const [signName, setSignName] = useState('');
  const [signPage, setSignPage] = useState(1);
  const [formFields, setFormFields] = useState<{ name: string; type: string; value: string }[]>([]);
  const signCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const title = TITLES[variant];
  const imageInput = variant === 'jpg-to-pdf' || variant === 'png-to-pdf';
  const multiple = variant === 'pdf-merger' || imageInput;

  async function acceptFiles(list: FileList | null) {
    setError(''); setDownloads([]); setPreviews([]); setInfo(''); setExtractedText(''); setFormFields([]);
    if (!list || list.length === 0) return;
    const chosen = [...list];
    for (const item of chosen) {
      if (item.size > MAX_BYTES) { setError('Each file must be 50 MB or smaller.'); return; }
    }
    setFiles(chosen);
    if (!imageInput) {
      try {
        const doc = await PDFDocument.load(await chosen[0].arrayBuffer(), { ignoreEncryption: true });
        setPageCount(doc.getPageCount());
        setRange(`1-${doc.getPageCount()}`);
        setOrder(Array.from({ length: doc.getPageCount() }, (_, i) => i + 1).join(','));
        if (variant === 'pdf-metadata-editor') {
          setMetaTitle(doc.getTitle() ?? ''); setMetaAuthor(doc.getAuthor() ?? '');
          setMetaSubject(doc.getSubject() ?? ''); setMetaKeywords((doc.getKeywords() ?? '').toString());
        }
        if (variant === 'pdf-form-filler') {
          const fields = doc.getForm().getFields().map((field) => ({
            name: field.getName(),
            type: field.constructor.name.replace('PDF', '').replace('Field', ''),
            value: '',
          }));
          setFormFields(fields);
          setInfo(fields.length ? `${fields.length} form field${fields.length === 1 ? '' : 's'} found.` : 'No fillable form fields were found in this PDF.');
        }
      } catch {
        setError('This PDF could not be opened. It may be damaged or password protected.');
      }
    }
  }

  function addDownload(name: string, blob: Blob) {
    setDownloads((current) => [...current, { name, url: URL.createObjectURL(blob), size: blob.size }]);
  }
  async function savePdf(doc: PDFDocument, name: string) {
    const bytes = await doc.save();
    addDownload(name, new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }));
  }

  async function process() {
    if (!files.length) return;
    setBusy(true); setError(''); setDownloads([]); setPreviews([]);
    try {
      const base = files[0].name.replace(/\.[^.]+$/, '') || 'document';
      if (imageInput) {
        const pdf = await PDFDocument.create();
        for (const item of files) {
          const bytes = new Uint8Array(await item.arrayBuffer());
          const embedded = item.type === 'image/png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
          const page = pdf.addPage([embedded.width, embedded.height]);
          page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
        }
        await savePdf(pdf, 'nexusedia-images.pdf');
        setInfo(`${files.length} image${files.length === 1 ? '' : 's'} converted to PDF.`);
        return;
      }
      if (variant === 'pdf-reader' || variant === 'pdf-to-jpg' || variant === 'pdf-to-png') {
        const pages = await renderPdfPages(files[0], variant === 'pdf-reader' ? 1.4 : 2);
        setPreviews(pages.map((page) => page.canvas.toDataURL('image/png')));
        setExtractedText(pages.map((page, i) => `--- Page ${i + 1} ---\n${page.text}`).join('\n\n'));
        if (variant !== 'pdf-reader') {
          const type = variant === 'pdf-to-jpg' ? 'image/jpeg' : 'image/png';
          const ext = variant === 'pdf-to-jpg' ? 'jpg' : 'png';
          for (let i = 0; i < pages.length; i += 1) {
            const blob = await new Promise<Blob | null>((resolve) => pages[i].canvas.toBlob(resolve, type, 0.92));
            if (blob) addDownload(`${base}-page-${i + 1}.${ext}`, blob);
          }
        }
        setInfo(`${pages.length} page${pages.length === 1 ? '' : 's'} rendered.`);
        return;
      }
      if (variant === 'pdf-merger') {
        const merged = await PDFDocument.create();
        for (const item of files) {
          const source = await PDFDocument.load(await item.arrayBuffer(), { ignoreEncryption: true });
          const copied = await merged.copyPages(source, source.getPageIndices());
          copied.forEach((page) => merged.addPage(page));
        }
        await savePdf(merged, 'nexusedia-merged.pdf');
        setInfo(`${files.length} PDFs merged into ${merged.getPageCount()} pages.`);
        return;
      }

      const doc = await PDFDocument.load(await files[0].arrayBuffer(), { ignoreEncryption: true });
      const total = doc.getPageCount();

      if (variant === 'pdf-splitter') {
        const pages = parsePageRange(range, total);
        if (!pages.length) throw new Error('Enter a valid page range, for example 1-3,5.');
        for (const pageNumber of pages) {
          const part = await PDFDocument.create();
          const [copied] = await part.copyPages(doc, [pageNumber - 1]);
          part.addPage(copied);
          await savePdf(part, `${base}-page-${pageNumber}.pdf`);
        }
        setInfo(`${pages.length} separate PDF file${pages.length === 1 ? '' : 's'} created.`);
      } else if (variant === 'pdf-extract-pages' || variant === 'pdf-delete-pages') {
        const selected = parsePageRange(range, total);
        if (!selected.length) throw new Error('Enter valid pages, for example 1,3,5-7.');
        const keep = variant === 'pdf-extract-pages'
          ? selected
          : Array.from({ length: total }, (_, i) => i + 1).filter((page) => !selected.includes(page));
        if (!keep.length) throw new Error('At least one page must remain.');
        const result = await PDFDocument.create();
        const copied = await result.copyPages(doc, keep.map((page) => page - 1));
        copied.forEach((page) => result.addPage(page));
        await savePdf(result, `${base}-${variant === 'pdf-extract-pages' ? 'extracted' : 'edited'}.pdf`);
        setInfo(`Result has ${keep.length} page${keep.length === 1 ? '' : 's'}.`);
      } else if (variant === 'pdf-page-organizer') {
        const pages = order.split(',').map((p) => Number(p.trim())).filter((p) => p >= 1 && p <= total);
        if (!pages.length) throw new Error('Enter the new page order, for example 3,1,2.');
        const result = await PDFDocument.create();
        const copied = await result.copyPages(doc, pages.map((page) => page - 1));
        copied.forEach((page) => result.addPage(page));
        await savePdf(result, `${base}-organized.pdf`);
        setInfo(`Pages arranged in this order: ${pages.join(', ')}.`);
      } else if (variant === 'pdf-rotate') {
        const pages = parsePageRange(range, total);
        (pages.length ? pages : Array.from({ length: total }, (_, i) => i + 1)).forEach((pageNumber) => {
          const page = doc.getPage(pageNumber - 1);
          page.setRotation(degrees((page.getRotation().angle + angle) % 360));
        });
        await savePdf(doc, `${base}-rotated.pdf`);
        setInfo(`Rotated by ${angle} degrees.`);
      } else if (variant === 'pdf-crop') {
        doc.getPages().forEach((page) => {
          const { width, height } = page.getSize();
          const insetX = width * cropPercent / 100;
          const insetY = height * cropPercent / 100;
          page.setCropBox(insetX, insetY, width - insetX * 2, height - insetY * 2);
        });
        await savePdf(doc, `${base}-cropped.pdf`);
        setInfo(`Cropped ${cropPercent}% from each side of every page.`);
      } else if (variant === 'pdf-add-pages') {
        const size = doc.getPage(0).getSize();
        const count = Math.max(1, Math.min(100, blankCount));
        for (let i = 0; i < count; i += 1) {
          if (position === 'start') doc.insertPage(i, [size.width, size.height]);
          else doc.addPage([size.width, size.height]);
        }
        await savePdf(doc, `${base}-with-blank-pages.pdf`);
        setInfo(`${count} blank page${count === 1 ? '' : 's'} added at the ${position}.`);
      } else if (variant === 'pdf-watermark' || variant === 'pdf-page-number' || variant === 'pdf-header-footer') {
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        doc.getPages().forEach((page, index) => {
          const { width, height } = page.getSize();
          if (variant === 'pdf-watermark') {
            const size = Math.max(28, width / 10);
            const textWidth = font.widthOfTextAtSize(overlayText, size);
            page.drawText(overlayText, {
              x: (width - textWidth) / 2, y: height / 2, size, font,
              color: rgb(0.55, 0.55, 0.55), opacity: opacity / 100, rotate: degrees(35),
            });
          } else if (variant === 'pdf-page-number') {
            const label = `${index + 1} / ${total}`;
            const size = 11;
            page.drawText(label, {
              x: (width - font.widthOfTextAtSize(label, size)) / 2, y: 28, size, font,
              color: rgb(0.2, 0.2, 0.2),
            });
          } else {
            if (headerText.trim()) {
              page.drawText(headerText.trim(), {
                x: (width - font.widthOfTextAtSize(headerText.trim(), 11)) / 2,
                y: height - 32, size: 11, font, color: rgb(0.2, 0.2, 0.2),
              });
            }
            if (footerText.trim()) {
              page.drawText(footerText.trim(), {
                x: (width - font.widthOfTextAtSize(footerText.trim(), 11)) / 2,
                y: 28, size: 11, font, color: rgb(0.2, 0.2, 0.2),
              });
            }
          }
        });
        await savePdf(doc, `${base}-edited.pdf`);
        setInfo('Applied to every page.');
      } else if (variant === 'pdf-metadata-editor') {
        doc.setTitle(metaTitle); doc.setAuthor(metaAuthor); doc.setSubject(metaSubject);
        doc.setKeywords(metaKeywords.split(',').map((k) => k.trim()).filter(Boolean));
        doc.setProducer('Nexusedia'); doc.setCreator('Nexusedia');
        await savePdf(doc, `${base}-metadata.pdf`);
        setInfo('Metadata updated.');
      } else if (variant === 'pdf-sign') {
        const pageNumber = Math.max(1, Math.min(total, signPage));
        const page = doc.getPage(pageNumber - 1);
        const { width } = page.getSize();
        const canvas = signCanvasRef.current;
        let placed = false;
        if (canvas) {
          const blank = document.createElement('canvas');
          blank.width = canvas.width; blank.height = canvas.height;
          if (canvas.toDataURL() !== blank.toDataURL()) {
            const png = await doc.embedPng(canvas.toDataURL('image/png'));
            page.drawImage(png, { x: width - 230, y: 48, width: 180, height: 72 });
            placed = true;
          }
        }
        if (!placed) {
          if (!signName.trim()) throw new Error('Draw your signature or type your name first.');
          const font = await doc.embedFont(StandardFonts.TimesRomanItalic);
          page.drawText(signName.trim(), { x: width - 230, y: 64, size: 26, font, color: rgb(0.05, 0.1, 0.35) });
        }
        await savePdf(doc, `${base}-signed.pdf`);
        setInfo(`Signature placed on page ${pageNumber}.`);
      } else if (variant === 'pdf-booklet-maker') {
        const result = await PDFDocument.create();
        const orderPages = bookletOrder(total);
        for (let i = 0; i < orderPages.length; i += 2) {
          const left = orderPages[i]; const right = orderPages[i + 1];
          const reference = doc.getPage(((left ?? right ?? 1) - 1));
          const { width, height } = reference.getSize();
          const sheet = result.addPage([width * 2, height]);
          for (const [slot, pageNumber] of [[0, left], [1, right]] as const) {
            if (!pageNumber) continue;
            const embedded = await result.embedPage(doc.getPage(pageNumber - 1));
            sheet.drawPage(embedded, { x: slot * width, y: 0, width, height });
          }
        }
        await savePdf(result, `${base}-booklet.pdf`);
        setInfo('Booklet sheets created. Print double-sided, flip on short edge, then fold.');
      } else if (variant === 'pdf-form-filler') {
        const form = doc.getForm();
        for (const field of formFields) {
          if (!field.value) continue;
          try {
            const target = form.getField(field.name);
            if ('setText' in target) (target as { setText: (v: string) => void }).setText(field.value);
            else if ('check' in target && /^(yes|true|on|1)$/i.test(field.value)) (target as { check: () => void }).check();
            else if ('select' in target) (target as { select: (v: string) => void }).select(field.value);
          } catch { /* keep going with other fields */ }
        }
        await savePdf(doc, `${base}-filled.pdf`);
        setInfo('Form filled. Download your completed PDF.');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Processing failed.');
    } finally { setBusy(false); }
  }

  function signPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = signCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * canvas.width,
      y: (event.clientY - rect.top) / rect.height * canvas.height,
    };
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">{multiple ? 'Your files' : 'Your file'}</h2>
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
          <span>{imageInput ? 'Choose images or drop them here' : multiple ? 'Choose PDF files or drop them here' : 'Choose a PDF or drop it here'}</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
          <span className="text-xs">Maximum 50 MB each. Processing stays in your browser.</span>
          <input type="file" multiple={multiple} accept={imageInput ? 'image/*' : 'application/pdf,.pdf'} className="sr-only"
            onChange={(e) => void acceptFiles(e.target.files)} />
        </label>
        {files.length > 0 && (
          <p className="mt-3 text-sm text-ink-secondary">
            {files.map((f) => f.name).join(', ')}{pageCount ? `, ${pageCount} page${pageCount === 1 ? '' : 's'}` : ''}
          </p>
        )}
        <div className="mt-4 grid gap-3">
          {['pdf-splitter', 'pdf-extract-pages', 'pdf-delete-pages', 'pdf-rotate'].includes(variant) && (
            <label className="grid gap-1 text-sm font-medium text-ink">Pages (for example 1-3,5)
              <input value={range} onChange={(e) => setRange(e.target.value)} className={smallClass} />
            </label>
          )}
          {variant === 'pdf-page-organizer' && (
            <label className="grid gap-1 text-sm font-medium text-ink">New page order (for example 3,1,2)
              <input value={order} onChange={(e) => setOrder(e.target.value)} className={smallClass} />
            </label>
          )}
          {variant === 'pdf-rotate' && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Rotation angle">
              {[90, 180, 270].map((value) => (
                <button key={value} type="button" aria-pressed={angle === value} onClick={() => setAngle(value)}
                  className={angle === value ? activeClass : buttonClass}>{value} degrees</button>
              ))}
            </div>
          )}
          {variant === 'pdf-crop' && (
            <label className="grid gap-1 text-sm font-medium text-ink">Crop from each side: {cropPercent}%
              <input type="range" min={1} max={40} value={cropPercent} onChange={(e) => setCropPercent(Number(e.target.value))} />
            </label>
          )}
          {variant === 'pdf-add-pages' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium text-ink">Blank pages
                <input type="number" min={1} max={100} value={blankCount} onChange={(e) => setBlankCount(Number(e.target.value))} className={smallClass} />
              </label>
              <label className="grid gap-1 text-sm font-medium text-ink">Position
                <select value={position} onChange={(e) => setPosition(e.target.value)} className={smallClass}>
                  <option value="end">At the end</option><option value="start">At the start</option>
                </select>
              </label>
            </div>
          )}
          {variant === 'pdf-watermark' && (
            <>
              <label className="grid gap-1 text-sm font-medium text-ink">Watermark text
                <input value={overlayText} onChange={(e) => setOverlayText(e.target.value)} className={smallClass} />
              </label>
              <label className="grid gap-1 text-sm font-medium text-ink">Opacity: {opacity}%
                <input type="range" min={5} max={80} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
              </label>
            </>
          )}
          {variant === 'pdf-header-footer' && (
            <>
              <label className="grid gap-1 text-sm font-medium text-ink">Header text
                <input value={headerText} onChange={(e) => setHeaderText(e.target.value)} className={smallClass} />
              </label>
              <label className="grid gap-1 text-sm font-medium text-ink">Footer text
                <input value={footerText} onChange={(e) => setFooterText(e.target.value)} className={smallClass} />
              </label>
            </>
          )}
          {variant === 'pdf-metadata-editor' && (
            <>
              {([['Title', metaTitle, setMetaTitle], ['Author', metaAuthor, setMetaAuthor], ['Subject', metaSubject, setMetaSubject], ['Keywords (comma separated)', metaKeywords, setMetaKeywords]] as const).map(([label, value, setter]) => (
                <label key={label} className="grid gap-1 text-sm font-medium text-ink">{label}
                  <input value={value} onChange={(e) => setter(e.target.value)} className={smallClass} />
                </label>
              ))}
            </>
          )}
          {variant === 'pdf-sign' && (
            <>
              <p className="text-sm font-medium text-ink">Draw your signature</p>
              <canvas ref={signCanvasRef} width={560} height={220}
                className="w-full touch-none rounded-card border border-line bg-white"
                onPointerDown={(e) => { drawingRef.current = true; const p = signPoint(e); const ctx = signCanvasRef.current?.getContext('2d'); if (ctx && p) { ctx.beginPath(); ctx.moveTo(p.x, p.y); } }}
                onPointerMove={(e) => { if (!drawingRef.current) return; const p = signPoint(e); const ctx = signCanvasRef.current?.getContext('2d'); if (ctx && p) { ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = '#0d1a59'; ctx.lineTo(p.x, p.y); ctx.stroke(); } }}
                onPointerUp={() => { drawingRef.current = false; }} />
              <div className="flex flex-wrap gap-2">
                <button type="button" className={buttonClass} onClick={() => {
                  const canvas = signCanvasRef.current;
                  canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
                }}>Clear signature</button>
              </div>
              <label className="grid gap-1 text-sm font-medium text-ink">Or type your name
                <input value={signName} onChange={(e) => setSignName(e.target.value)} className={smallClass} placeholder="Your full name" />
              </label>
              <label className="grid gap-1 text-sm font-medium text-ink">Page number
                <input type="number" min={1} max={Math.max(1, pageCount)} value={signPage} onChange={(e) => setSignPage(Number(e.target.value))} className={smallClass} />
              </label>
            </>
          )}
          {variant === 'pdf-form-filler' && formFields.map((field, index) => (
            <label key={field.name} className="grid gap-1 text-sm font-medium text-ink">{field.name} ({field.type})
              <input value={field.value} className={smallClass}
                onChange={(e) => setFormFields(formFields.map((f, i) => (i === index ? { ...f, value: e.target.value } : f)))} />
            </label>
          ))}
        </div>
        <button type="button" onClick={() => void process()} disabled={!files.length || busy} className={`${activeClass} mt-5`}>
          {busy ? 'Processing...' : variant === 'pdf-reader' ? 'Open PDF' : 'Process PDF'}
        </button>
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>

      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
        {info && <p className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{info}</p>}
        {downloads.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {downloads.map((item) => (
              <a key={item.name} href={item.url} download={item.name} className={activeClass}>
                Download {item.name}
              </a>
            ))}
          </div>
        )}
        {previews.length > 0 && (
          <div className="mt-4 grid max-h-[42rem] gap-4 overflow-y-auto pr-1">
            {previews.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={src} alt={`PDF page ${i + 1}`} className="w-full rounded-card border border-line" />
            ))}
          </div>
        )}
        {extractedText && variant === 'pdf-reader' && (
          <>
            <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Extracted text
              <textarea value={extractedText} readOnly rows={10}
                className="w-full rounded-card border border-line bg-surface-muted px-4 py-3 text-sm leading-6 text-ink" />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={buttonClass} onClick={() => void navigator.clipboard.writeText(extractedText)}>Copy text</button>
              <a className={buttonClass} download="nexusedia-pdf-text.txt"
                href={URL.createObjectURL(new Blob([extractedText], { type: 'text/plain' }))}>Download text</a>
            </div>
          </>
        )}
        {!info && downloads.length === 0 && previews.length === 0 && (
          <p className="mt-4 text-sm text-ink-secondary">Your result will appear here.</p>
        )}
      </section>
    </div>
  );
}
