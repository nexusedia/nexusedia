import { useState } from 'react';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import { readPptContent, writePptContent } from 'ppt-codec';

const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const MAX_BYTES = 50 * 1024 * 1024;

interface ShapeInput {
  frame: { xPt: number; yPt: number; widthPt: number; heightPt: number };
  blocks: unknown[];
}

export default function LegacyPptTool({ variant }: { variant: 'ppt-to-pptx' | 'pptx-to-ppt' }) {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [download, setDownload] = useState<{ name: string; url: string; size: number } | null>(null);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const toPptx = variant === 'ppt-to-pptx';

  async function convertToPptx(selected: File): Promise<Blob> {
    const bytes = new Uint8Array(await selected.arrayBuffer());
    const { metadata, slides } = readPptContent(bytes, password || undefined) as unknown as {
      metadata: { title?: string; author?: string };
      slides: {
        size: { widthPt: number; heightPt: number };
        notes?: string;
        shapes: {
          frame: { xPt: number; yPt: number; widthPt: number; heightPt: number };
          blocks: {
            kind?: string; format?: string; base64?: string;
            runs?: { text?: string; bold?: boolean; italic?: boolean; sizePt?: number }[];
          }[];
        }[];
      }[];
    };
    if (!slides.length) throw new Error('No slides were found in this PPT file.');
    const pptx = new PptxGenJS();
    const widthIn = Math.max(4, (slides[0].size?.widthPt ?? 960) / 72);
    const heightIn = Math.max(3, (slides[0].size?.heightPt ?? 540) / 72);
    pptx.defineLayout({ name: 'LEGACY', width: widthIn, height: heightIn });
    pptx.layout = 'LEGACY';
    if (metadata?.title) pptx.title = metadata.title;
    if (metadata?.author) pptx.author = metadata.author;
    for (const sourceSlide of slides) {
      const slide = pptx.addSlide();
      for (const shape of sourceSlide.shapes ?? []) {
        const frame = shape.frame ?? { xPt: 48, yPt: 48, widthPt: 864, heightPt: 120 };
        const x = frame.xPt / 72; const y = frame.yPt / 72;
        const w = Math.max(0.5, frame.widthPt / 72); const h = Math.max(0.3, frame.heightPt / 72);
        for (const block of shape.blocks ?? []) {
          if (block.kind === 'image' && block.base64 && block.format) {
            slide.addImage({
              data: `data:image/${block.format === 'jpeg' ? 'jpeg' : block.format};base64,${block.base64}`,
              x, y, w, h,
            });
          }
        }
        const paragraphs = (shape.blocks ?? [])
          .filter((block) => block.runs?.length)
          .map((block) => ({
            text: (block.runs ?? []).map((run) => run.text ?? '').join(''),
            options: {
              bold: Boolean(block.runs?.[0]?.bold),
              italic: Boolean(block.runs?.[0]?.italic),
              fontSize: Math.min(54, Math.max(10, block.runs?.[0]?.sizePt ?? 18)),
              breakLine: true,
            },
          }))
          .filter((paragraph) => paragraph.text.trim());
        if (paragraphs.length) {
          slide.addText(paragraphs, { x, y, w, h, valign: 'top', wrap: true });
        }
      }
      if (sourceSlide.notes) slide.addNotes(sourceSlide.notes);
    }
    return await pptx.write({ outputType: 'blob' }) as Blob;
  }

  async function convertToPpt(selected: File): Promise<Blob> {
    const zip = await JSZip.loadAsync(await selected.arrayBuffer());
    const slideFiles = Object.keys(zip.files)
      .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
      .sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]));
    if (!slideFiles.length) throw new Error('No slides were found in this PPTX file.');
    const media: Record<string, { format: string; base64: string }> = {};
    for (const name of Object.keys(zip.files)) {
      const match = name.match(/^ppt\/media\/(.+\.(png|jpe?g))$/i);
      if (match) {
        const entry = zip.file(name);
        if (entry) {
          media[match[1]] = {
            format: match[2].toLowerCase().startsWith('jp') ? 'jpeg' : 'png',
            base64: await entry.async('base64'),
          };
        }
      }
    }
    const slides = [];
    for (const slideFile of slideFiles) {
      const xml = await zip.file(slideFile)?.async('text') ?? '';
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const texts = [...doc.getElementsByTagNameNS('*', 't')]
        .map((node) => node.textContent?.trim() ?? '').filter(Boolean);
      const shapes: ShapeInput[] = [];
      if (texts.length) {
        shapes.push({
          frame: { xPt: 48, yPt: 36, widthPt: 864, heightPt: 90 },
          blocks: [{ kind: 'paragraph', runs: [{ text: texts[0], bold: true, sizePt: 32 }] }],
        });
        if (texts.length > 1) {
          shapes.push({
            frame: { xPt: 48, yPt: 140, widthPt: 864, heightPt: 340 },
            blocks: texts.slice(1).map((text) => ({
              kind: 'paragraph', runs: [{ text, sizePt: 20 }],
            })),
          });
        }
      }
      const relsName = slideFile.replace('ppt/slides/', 'ppt/slides/_rels/') + '.rels';
      const relsXml = await zip.file(relsName)?.async('text') ?? '';
      let imageY = texts.length ? 300 : 48;
      for (const [name, image] of Object.entries(media)) {
        if (!relsXml.includes(name)) continue;
        shapes.push({
          frame: { xPt: 560, yPt: imageY, widthPt: 352, heightPt: 198 },
          blocks: [{ kind: 'image', format: image.format, base64: image.base64 }],
        });
        imageY += 210;
      }
      slides.push({ size: { widthPt: 960, heightPt: 540 }, notes: '', shapes });
    }
    const bytes = writePptContent({ metadata: {}, slides } as never);
    return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/vnd.ms-powerpoint' });
  }

  async function process() {
    if (!file) return;
    setBusy(true); setError(''); setDownload(null); setInfo('');
    try {
      const blob = toPptx ? await convertToPptx(file) : await convertToPpt(file);
      const base = file.name.replace(/\.[^.]+$/, '') || 'presentation';
      setDownload({
        name: `${base}.${toPptx ? 'pptx' : 'ppt'}`,
        url: URL.createObjectURL(blob),
        size: blob.size,
      });
      setInfo(toPptx
        ? 'PPTX created from the legacy PPT slides, text, pictures and notes. Complex animations and effects cannot be carried over.'
        : 'Legacy PPT created with slide text and pictures. Animations and complex effects are not carried into the old format.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This presentation could not be converted.');
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${toPptx ? 'PPT to PPTX' : 'PPTX to PPT'} input`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your presentation</h2>
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
          <span>Choose a {toPptx ? 'PPT' : 'PPTX'} file or drop it here</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
          <span className="text-xs">Maximum 50 MB. Conversion stays in your browser.</span>
          <input type="file" accept={toPptx ? '.ppt,application/vnd.ms-powerpoint' : '.pptx'} className="sr-only"
            onChange={(e) => {
              const chosen = e.target.files?.[0] ?? null;
              if (chosen && chosen.size > MAX_BYTES) { setError('The file must be 50 MB or smaller.'); return; }
              setFile(chosen); setError(''); setDownload(null); setInfo('');
            }} />
        </label>
        {file && <p className="mt-3 text-sm text-ink-secondary">{file.name}, {(file.size / 1024).toFixed(1)} KB</p>}
        {toPptx && (
          <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Password, if the PPT file has one
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off"
              className="min-h-11 w-full rounded-button border border-line bg-background px-3 text-sm text-ink" />
          </label>
        )}
        <button type="button" onClick={() => void process()} disabled={!file || busy} className={`${activeClass} mt-5`}>
          {busy ? 'Converting...' : `Convert to ${toPptx ? 'PPTX' : 'PPT'}`}
        </button>
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label="Conversion result">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          {download && <a href={download.url} download={download.name} className={activeClass}>Download {download.name}</a>}
        </div>
        {info && <p className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">{info}</p>}
        {!info && !download && <p className="mt-4 text-sm text-ink-secondary">Your converted presentation will appear here.</p>}
      </section>
    </div>
  );
}
