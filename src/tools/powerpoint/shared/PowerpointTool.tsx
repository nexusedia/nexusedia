import { useState } from 'react';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';

export type PptVariant = 'images-to-pptx' | 'ppt-metadata-viewer' | 'ppt-viewer' | 'pptx-to-images';

const TITLES: Record<PptVariant, string> = {
  'images-to-pptx': 'Images to PPTX', 'ppt-metadata-viewer': 'PPT Metadata Viewer',
  'ppt-viewer': 'PPT Viewer', 'pptx-to-images': 'PPTX to Images',
};
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const MAX_BYTES = 50 * 1024 * 1024;

interface Slide { number: number; texts: string[]; images: string[] }

async function readSlides(file: File): Promise<Slide[]> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]));
  const media: Record<string, string> = {};
  for (const name of Object.keys(zip.files)) {
    if (/^ppt\/media\//.test(name) && /\.(png|jpe?g|gif|webp)$/i.test(name)) {
      const blob = await zip.file(name)?.async('blob');
      if (blob) media[name.split('/').pop() ?? name] = URL.createObjectURL(blob);
    }
  }
  const slides: Slide[] = [];
  for (let i = 0; i < slideFiles.length; i += 1) {
    const xml = await zip.file(slideFiles[i])?.async('text') ?? '';
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const texts = [...doc.getElementsByTagNameNS('*', 't')]
      .map((node) => node.textContent?.trim() ?? '').filter(Boolean);
    const relsName = slideFiles[i].replace('ppt/slides/', 'ppt/slides/_rels/') + '.rels';
    const relsXml = await zip.file(relsName)?.async('text') ?? '';
    const images = Object.entries(media)
      .filter(([name]) => relsXml.includes(name)).map(([, url]) => url);
    slides.push({ number: i + 1, texts, images });
  }
  return slides;
}

export default function PowerpointTool({ variant }: { variant: PptVariant }) {
  const [files, setFiles] = useState<File[]>([]);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [info, setInfo] = useState('');
  const [download, setDownload] = useState<{ name: string; url: string } | null>(null);
  const [imageDownloads, setImageDownloads] = useState<{ name: string; url: string }[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const title = TITLES[variant];
  const imageInput = variant === 'images-to-pptx';

  async function process() {
    if (!files.length) return;
    setBusy(true); setError(''); setDownload(null); setImageDownloads([]);
    try {
      if (imageInput) {
        const pptx = new PptxGenJS();
        pptx.defineLayout({ name: 'WIDE', width: 13.33, height: 7.5 });
        pptx.layout = 'WIDE';
        for (const file of files) {
          const data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('An image could not be read.'));
            reader.readAsDataURL(file);
          });
          const slide = pptx.addSlide();
          slide.addImage({ data, x: 0, y: 0, w: 13.33, h: 7.5, sizing: { type: 'contain', w: 13.33, h: 7.5 } });
        }
        const blob = await pptx.write({ outputType: 'blob' }) as Blob;
        setDownload({ name: 'nexusedia-presentation.pptx', url: URL.createObjectURL(blob) });
        setInfo(`${files.length} slide${files.length === 1 ? '' : 's'} created, one image per slide.`);
        return;
      }
      const file = files[0];
      if (variant === 'ppt-metadata-viewer') {
        const zip = await JSZip.loadAsync(await file.arrayBuffer());
        const lines = [`File name: ${file.name}`, `Size: ${(file.size / 1024).toFixed(1)} KB`];
        const slideCount = Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length;
        lines.push(`Slides: ${slideCount}`);
        const core = zip.file('docProps/core.xml');
        if (core) {
          const doc = new DOMParser().parseFromString(await core.async('text'), 'application/xml');
          const labels: Record<string, string> = {
            title: 'Title', creator: 'Author', subject: 'Subject', keywords: 'Keywords',
            lastModifiedBy: 'Last modified by', created: 'Created', modified: 'Modified',
          };
          for (const [tag, label] of Object.entries(labels)) {
            const value = doc.getElementsByTagNameNS('*', tag)[0]?.textContent?.trim();
            if (value) lines.push(`${label}: ${value}`);
          }
        }
        setInfo(lines.join('\n'));
        return;
      }
      const parsed = await readSlides(file);
      setSlides(parsed);
      setInfo(`${parsed.length} slide${parsed.length === 1 ? '' : 's'} found. This viewer shows slide text and pictures; exact PowerPoint layout and animations are not reproduced.`);
      if (variant === 'pptx-to-images') {
        const results: { name: string; url: string }[] = [];
        for (const slide of parsed) {
          const canvas = document.createElement('canvas');
          canvas.width = 1280; canvas.height = 720;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 1280, 720);
          ctx.fillStyle = '#0f172a';
          let y = 90;
          slide.texts.forEach((text, index) => {
            ctx.font = index === 0 ? 'bold 44px Arial, sans-serif' : '30px Arial, sans-serif';
            const words = text.split(' ');
            let line = '';
            for (const word of words) {
              if (ctx.measureText(line + word).width > 1120 && line) {
                ctx.fillText(line, 80, y); y += index === 0 ? 56 : 42; line = '';
              }
              line += word + ' ';
            }
            if (line.trim()) { ctx.fillText(line.trim(), 80, y); y += index === 0 ? 64 : 48; }
          });
          for (const src of slide.images.slice(0, 2)) {
            const image = new Image();
            await new Promise<void>((resolve) => { image.onload = () => resolve(); image.onerror = () => resolve(); image.src = src; });
            if (image.naturalWidth) {
              const width = Math.min(520, image.naturalWidth);
              const height = width * image.naturalHeight / image.naturalWidth;
              ctx.drawImage(image, 80, Math.min(y + 10, 700 - height), width, height);
              y += height + 24;
            }
          }
          const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
          if (blob) results.push({ name: `slide-${slide.number}.png`, url: URL.createObjectURL(blob) });
        }
        setImageDownloads(results);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This presentation could not be processed.');
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your file</h2>
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
          <span>{imageInput ? 'Choose images or drop them here' : 'Choose a PPTX file or drop it here'}</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
          <span className="text-xs">Maximum 50 MB. Processing stays in your browser.</span>
          <input type="file" multiple={imageInput} accept={imageInput ? 'image/*' : '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation'}
            className="sr-only" onChange={(e) => {
              const chosen = e.target.files ? [...e.target.files] : [];
              if (chosen.some((f) => f.size > MAX_BYTES)) { setError('Each file must be 50 MB or smaller.'); return; }
              setFiles(chosen); setError(''); setSlides([]); setInfo('');
            }} />
        </label>
        {files.length > 0 && <p className="mt-3 text-sm text-ink-secondary">{files.map((f) => f.name).join(', ')}</p>}
        <button type="button" onClick={() => void process()} disabled={!files.length || busy} className={`${activeClass} mt-5`}>
          {busy ? 'Processing...' : 'Process presentation'}
        </button>
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          {download && <a href={download.url} download={download.name} className={activeClass}>Download {download.name}</a>}
        </div>
        {info && <pre className="mt-4 whitespace-pre-wrap rounded-card bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">{info}</pre>}
        {imageDownloads.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {imageDownloads.map((item) => (
              <a key={item.name} href={item.url} download={item.name} className={activeClass}>Download {item.name}</a>
            ))}
          </div>
        )}
        {slides.length > 0 && (
          <div className="mt-4 grid max-h-[42rem] gap-4 overflow-y-auto pr-1">
            {slides.map((slide) => (
              <article key={slide.number} className="rounded-card border border-line bg-white px-5 py-4 text-slate-900">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Slide {slide.number}</p>
                {slide.texts.map((text, i) => (
                  <p key={i} className={i === 0 ? 'mt-2 text-xl font-bold' : 'mt-1 text-base'}>{text}</p>
                ))}
                {slide.images.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={i} src={src} alt={`Slide ${slide.number} picture`} className="mt-3 max-h-64 rounded-card object-contain" />
                ))}
              </article>
            ))}
          </div>
        )}
        {!info && slides.length === 0 && !download && (
          <p className="mt-4 text-sm text-ink-secondary">Your result will appear here.</p>
        )}
      </section>
    </div>
  );
}
