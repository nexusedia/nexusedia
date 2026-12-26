import { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import exifr from 'exifr';
import { canvasToBlob, createIcoFromPng, detectImageFormat, formatBytes, loadImage } from './imageTools';

export type ImageVariant =
  | 'image-compressor' | 'image-resizer' | 'image-cropper' | 'image-rotator' | 'image-flipper'
  | 'image-converter' | 'jpg-to-png' | 'png-to-jpg' | 'jpg-to-webp' | 'webp-to-jpg'
  | 'png-to-webp' | 'webp-to-png' | 'image-to-pdf' | 'image-border-maker' | 'image-watermark'
  | 'image-metadata-viewer' | 'image-metadata-remover' | 'image-color-picker'
  | 'image-pixel-counter' | 'image-dimension-checker' | 'image-base64-converter'
  | 'svg-to-png' | 'png-to-ico' | 'image-format-detector';

const TITLES: Record<ImageVariant, string> = {
  'image-compressor': 'Image Compressor', 'image-resizer': 'Image Resizer',
  'image-cropper': 'Image Cropper', 'image-rotator': 'Image Rotator', 'image-flipper': 'Image Flipper',
  'image-converter': 'Image Converter', 'jpg-to-png': 'JPG to PNG', 'png-to-jpg': 'PNG to JPG',
  'jpg-to-webp': 'JPG to WEBP', 'webp-to-jpg': 'WEBP to JPG', 'png-to-webp': 'PNG to WEBP',
  'webp-to-png': 'WEBP to PNG', 'image-to-pdf': 'Image to PDF', 'image-border-maker': 'Image Border Maker',
  'image-watermark': 'Image Watermark', 'image-metadata-viewer': 'Image Metadata Viewer',
  'image-metadata-remover': 'Image Metadata Remover', 'image-color-picker': 'Image Color Picker',
  'image-pixel-counter': 'Image Pixel Counter', 'image-dimension-checker': 'Image Dimension Checker',
  'image-base64-converter': 'Image Base64 Converter', 'svg-to-png': 'SVG to PNG',
  'png-to-ico': 'PNG to ICO', 'image-format-detector': 'Image Format Detector',
};
const FIXED_FORMAT: Partial<Record<ImageVariant, string>> = {
  'jpg-to-png': 'image/png', 'png-to-jpg': 'image/jpeg', 'jpg-to-webp': 'image/webp',
  'webp-to-jpg': 'image/jpeg', 'png-to-webp': 'image/webp', 'webp-to-png': 'image/png',
  'svg-to-png': 'image/png',
};
const INFO_ONLY: ImageVariant[] = ['image-metadata-viewer', 'image-color-picker', 'image-pixel-counter', 'image-dimension-checker', 'image-format-detector'];
const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const smallClass = 'min-h-11 rounded-button border border-line bg-background px-3 text-sm text-ink';
const MAX_BYTES = 25 * 1024 * 1024;

interface Output { url: string; blob: Blob; name: string }

export default function ImageTool({ variant }: { variant: ImageVariant }) {
  const [file, setFile] = useState<File | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [preview, setPreview] = useState('');
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [output, setOutput] = useState<Output | null>(null);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [quality, setQuality] = useState(80);
  const [format, setFormat] = useState('image/jpeg');
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(600);
  const [lockRatio, setLockRatio] = useState(true);
  const [crop, setCrop] = useState(10);
  const [degrees, setDegrees] = useState(90);
  const [flip, setFlip] = useState<'horizontal' | 'vertical'>('horizontal');
  const [borderSize, setBorderSize] = useState(24);
  const [borderColor, setBorderColor] = useState('#1d4ed8');
  const [watermark, setWatermark] = useState('Nexusedia');
  const [opacity, setOpacity] = useState(45);
  const [pickedColor, setPickedColor] = useState('');
  const [base64Text, setBase64Text] = useState('');
  const imageRef = useRef<HTMLImageElement | null>(null);
  const title = TITLES[variant];
  const multiple = variant === 'image-to-pdf';

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => { if (output) URL.revokeObjectURL(output.url); }, [output]);

  async function acceptFiles(list: FileList | null) {
    setError(''); setOutput(null); setInfo(''); setPickedColor('');
    if (!list || list.length === 0) return;
    const chosen = [...list];
    for (const item of chosen) {
      if (item.size > MAX_BYTES) { setError('Each image must be 25 MB or smaller.'); return; }
      if (!item.type.startsWith('image/') && variant !== 'image-format-detector') {
        setError('Please choose an image file.'); return;
      }
    }
    setFiles(chosen);
    const first = chosen[0];
    setFile(first);
    const url = URL.createObjectURL(first);
    setPreview(url);
    try {
      const image = await loadImage(first);
      imageRef.current = image;
      setDims({ w: image.naturalWidth, h: image.naturalHeight });
      setWidth(image.naturalWidth); setHeight(image.naturalHeight);
      if (variant === 'image-pixel-counter') {
        setInfo(`Width: ${image.naturalWidth} px\nHeight: ${image.naturalHeight} px\nTotal pixels: ${(image.naturalWidth * image.naturalHeight).toLocaleString()}\nMegapixels: ${(image.naturalWidth * image.naturalHeight / 1000000).toFixed(2)} MP\nFile size: ${formatBytes(first.size)}`);
      }
      if (variant === 'image-dimension-checker') {
        const ratio = image.naturalWidth / image.naturalHeight;
        setInfo(`Width: ${image.naturalWidth} px\nHeight: ${image.naturalHeight} px\nAspect ratio: ${ratio.toFixed(3)} : 1\nOrientation: ${image.naturalWidth > image.naturalHeight ? 'Landscape' : image.naturalWidth < image.naturalHeight ? 'Portrait' : 'Square'}\nFile size: ${formatBytes(first.size)}`);
      }
      if (variant === 'image-format-detector') {
        const bytes = new Uint8Array(await first.arrayBuffer());
        setInfo(`Detected format: ${detectImageFormat(bytes)}\nFile name: ${first.name}\nReported type: ${first.type || 'Unknown'}\nDimensions: ${image.naturalWidth} x ${image.naturalHeight} px\nFile size: ${formatBytes(first.size)}`);
      }
      if (variant === 'image-metadata-viewer') {
        const data = await exifr.parse(first, true).catch(() => null) as Record<string, unknown> | null;
        const lines = [`File name: ${first.name}`, `Type: ${first.type || 'Unknown'}`, `Size: ${formatBytes(first.size)}`, `Dimensions: ${image.naturalWidth} x ${image.naturalHeight} px`];
        if (data) {
          for (const [key, value] of Object.entries(data)) {
            if (value === undefined || value === null || typeof value === 'object') continue;
            lines.push(`${key}: ${String(value)}`);
          }
        } else lines.push('No EXIF metadata found in this image.');
        setInfo(lines.join('\n'));
      }
      if (variant === 'image-base64-converter') {
        const bytes = new Uint8Array(await first.arrayBuffer());
        let binary = '';
        bytes.forEach((b) => { binary += String.fromCharCode(b); });
        setBase64Text(`data:${first.type || 'image/png'};base64,${btoa(binary)}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This image could not be opened.');
    }
  }

  function pickColor(event: React.MouseEvent<HTMLImageElement>) {
    const image = imageRef.current;
    if (!image) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) / rect.width * image.naturalWidth);
    const y = Math.floor((event.clientY - rect.top) / rect.height * image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(image, 0, 0);
    const [r, g, b, a] = ctx.getImageData(Math.max(0, x), Math.max(0, y), 1, 1).data;
    const hex = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
    setPickedColor(`${hex}\nRGB: rgb(${r}, ${g}, ${b})\nAlpha: ${Math.round(a / 255 * 100)}%\nPosition: ${x}, ${y}`);
  }

  async function process() {
    if (!file || !imageRef.current) return;
    setBusy(true); setError('');
    try {
      const image = imageRef.current;
      if (variant === 'image-to-pdf') {
        const pdf = await PDFDocument.create();
        for (const item of files) {
          const img = await loadImage(item);
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
          canvas.getContext('2d')?.drawImage(img, 0, 0);
          const png = new Uint8Array(await (await canvasToBlob(canvas, 'image/png')).arrayBuffer());
          const embedded = await pdf.embedPng(png);
          const page = pdf.addPage([img.naturalWidth, img.naturalHeight]);
          page.drawImage(embedded, { x: 0, y: 0, width: img.naturalWidth, height: img.naturalHeight });
        }
        const bytes = await pdf.save();
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
        setOutput({ url: URL.createObjectURL(blob), blob, name: 'nexusedia-images.pdf' });
        return;
      }
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas is not available in this browser.');
      const outFormat = FIXED_FORMAT[variant] ?? (variant === 'image-metadata-remover' ? (file.type === 'image/png' ? 'image/png' : 'image/jpeg') : format);
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';

      if (variant === 'image-resizer' || variant === 'svg-to-png') {
        canvas.width = Math.max(1, width); canvas.height = Math.max(1, height);
        if (outFormat === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      } else if (variant === 'image-cropper') {
        const insetX = Math.floor(image.naturalWidth * crop / 100);
        const insetY = Math.floor(image.naturalHeight * crop / 100);
        canvas.width = Math.max(1, image.naturalWidth - insetX * 2);
        canvas.height = Math.max(1, image.naturalHeight - insetY * 2);
        ctx.drawImage(image, insetX, insetY, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
      } else if (variant === 'image-rotator') {
        const radians = degrees * Math.PI / 180;
        const cos = Math.abs(Math.cos(radians)); const sin = Math.abs(Math.sin(radians));
        canvas.width = Math.round(image.naturalWidth * cos + image.naturalHeight * sin);
        canvas.height = Math.round(image.naturalWidth * sin + image.naturalHeight * cos);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(radians);
        ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
      } else if (variant === 'image-flipper') {
        canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        ctx.translate(flip === 'horizontal' ? canvas.width : 0, flip === 'vertical' ? canvas.height : 0);
        ctx.scale(flip === 'horizontal' ? -1 : 1, flip === 'vertical' ? -1 : 1);
        ctx.drawImage(image, 0, 0);
      } else if (variant === 'image-border-maker') {
        canvas.width = image.naturalWidth + borderSize * 2;
        canvas.height = image.naturalHeight + borderSize * 2;
        ctx.fillStyle = borderColor; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, borderSize, borderSize);
      } else if (variant === 'png-to-ico') {
        const size = Math.min(256, Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = size; canvas.height = size;
        ctx.drawImage(image, 0, 0, size, size);
        const png = new Uint8Array(await (await canvasToBlob(canvas, 'image/png')).arrayBuffer());
        const blob = createIcoFromPng(png, size, size);
        setOutput({ url: URL.createObjectURL(blob), blob, name: `${baseName}.ico` });
        return;
      } else {
        canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        if (outFormat === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
        ctx.drawImage(image, 0, 0);
        if (variant === 'image-watermark' && watermark.trim()) {
          const fontSize = Math.max(18, Math.round(canvas.width / 18));
          ctx.font = `bold ${fontSize}px Arial, sans-serif`;
          ctx.globalAlpha = opacity / 100;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = 'rgba(0,0,0,0.55)';
          ctx.lineWidth = Math.max(2, fontSize / 14);
          ctx.textAlign = 'center';
          const y = canvas.height - fontSize;
          ctx.strokeText(watermark.trim(), canvas.width / 2, y);
          ctx.fillText(watermark.trim(), canvas.width / 2, y);
          ctx.globalAlpha = 1;
        }
      }
      const blob = await canvasToBlob(canvas, outFormat, quality / 100);
      const ext = outFormat === 'image/jpeg' ? 'jpg' : outFormat.split('/')[1];
      setOutput({ url: URL.createObjectURL(blob), blob, name: `${baseName}-nexusedia.${ext}` });
      setInfo(`Original: ${formatBytes(file.size)}\nResult: ${formatBytes(blob.size)}\nDimensions: ${canvas.width} x ${canvas.height} px`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Processing failed.');
    } finally { setBusy(false); }
  }

  function onWidth(value: number) {
    setWidth(value);
    if (lockRatio && dims && dims.w > 0) setHeight(Math.max(1, Math.round(value * dims.h / dims.w)));
  }
  function onHeight(value: number) {
    setHeight(value);
    if (lockRatio && dims && dims.h > 0) setWidth(Math.max(1, Math.round(value * dims.w / dims.h)));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">{multiple ? 'Your images' : 'Your image'}</h2>
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
          <span>{multiple ? 'Choose images or drop them here' : 'Choose an image or drop it here'}</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
          <span className="text-xs">Maximum 25 MB each. Processing stays in your browser.</span>
          <input type="file" accept="image/*" multiple={multiple} className="sr-only"
            onChange={(e) => void acceptFiles(e.target.files)} />
        </label>
        {file && (
          <p className="mt-3 text-sm text-ink-secondary">
            {multiple ? `${files.length} image${files.length === 1 ? '' : 's'} selected` : file.name}
            {dims ? `, ${dims.w} x ${dims.h} px, ${formatBytes(file.size)}` : ''}
          </p>
        )}
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Selected image preview" onClick={variant === 'image-color-picker' ? pickColor : undefined}
            className={`mt-4 max-h-96 w-full rounded-card border border-line object-contain ${variant === 'image-color-picker' ? 'cursor-crosshair' : ''}`} />
        )}
        {variant === 'image-color-picker' && file && <p className="mt-2 text-sm text-ink-secondary">Click anywhere on the image to pick its color.</p>}

        <div className="mt-4 grid gap-3">
          {(variant === 'image-compressor' || variant === 'image-converter') && (
            <>
              <label className="grid gap-1 text-sm font-medium text-ink">Output format
                <select value={format} onChange={(e) => setFormat(e.target.value)} className={smallClass}>
                  <option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WEBP</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium text-ink">Quality: {quality}%
                <input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
              </label>
            </>
          )}
          {(variant === 'image-resizer' || variant === 'svg-to-png') && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-medium text-ink">Width (px)
                  <input type="number" min={1} max={10000} value={width} onChange={(e) => onWidth(Number(e.target.value))} className={smallClass} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-ink">Height (px)
                  <input type="number" min={1} max={10000} value={height} onChange={(e) => onHeight(Number(e.target.value))} className={smallClass} />
                </label>
              </div>
              <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
                <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} /> Keep aspect ratio
              </label>
            </>
          )}
          {variant === 'image-cropper' && (
            <label className="grid gap-1 text-sm font-medium text-ink">Crop from each side: {crop}%
              <input type="range" min={0} max={40} value={crop} onChange={(e) => setCrop(Number(e.target.value))} />
            </label>
          )}
          {variant === 'image-rotator' && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Rotation">
              {[90, 180, 270].map((value) => (
                <button key={value} type="button" aria-pressed={degrees === value} onClick={() => setDegrees(value)} className={degrees === value ? activeClass : buttonClass}>{value} degrees</button>
              ))}
            </div>
          )}
          {variant === 'image-flipper' && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Flip direction">
              {(['horizontal', 'vertical'] as const).map((value) => (
                <button key={value} type="button" aria-pressed={flip === value} onClick={() => setFlip(value)} className={flip === value ? activeClass : buttonClass}>{value === 'horizontal' ? 'Flip horizontal' : 'Flip vertical'}</button>
              ))}
            </div>
          )}
          {variant === 'image-border-maker' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium text-ink">Border size: {borderSize}px
                <input type="range" min={1} max={200} value={borderSize} onChange={(e) => setBorderSize(Number(e.target.value))} />
              </label>
              <label className="grid gap-1 text-sm font-medium text-ink">Border color
                <input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} className="min-h-11 w-full rounded-button border border-line bg-background px-2" />
              </label>
            </div>
          )}
          {variant === 'image-watermark' && (
            <>
              <label className="grid gap-1 text-sm font-medium text-ink">Watermark text
                <input value={watermark} onChange={(e) => setWatermark(e.target.value)} className={smallClass} />
              </label>
              <label className="grid gap-1 text-sm font-medium text-ink">Opacity: {opacity}%
                <input type="range" min={10} max={100} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
              </label>
            </>
          )}
          {variant === 'image-metadata-remover' && (
            <p className="text-sm text-ink-secondary">The image is rebuilt in your browser, which removes EXIF and location metadata.</p>
          )}
        </div>

        {!INFO_ONLY.includes(variant) && variant !== 'image-base64-converter' && (
          <button type="button" onClick={() => void process()} disabled={!file || busy} className={`${activeClass} mt-5`}>
            {busy ? 'Processing...' : `Process image`}
          </button>
        )}
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>

      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          {output && <a href={output.url} download={output.name} className={activeClass}>Download</a>}
        </div>
        {output && output.blob.type.startsWith('image/') && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={output.url} alt="Processed image result" className="mt-4 max-h-96 w-full rounded-card border border-line object-contain" />
        )}
        {output && !output.blob.type.startsWith('image/') && (
          <p className="mt-4 text-sm text-ink-secondary">Your file is ready: {output.name} ({formatBytes(output.blob.size)})</p>
        )}
        {variant === 'image-base64-converter' && (
          <>
            <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Base64 result
              <textarea value={base64Text} onChange={(e) => setBase64Text(e.target.value)} rows={10}
                placeholder="Choose an image to create Base64, or paste a Base64 data URL to preview it."
                className="w-full rounded-card border border-line bg-surface-muted px-4 py-3 font-mono text-xs leading-5 text-ink" />
            </label>
            {base64Text.startsWith('data:image/') && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={base64Text} alt="Base64 image preview" className="mt-4 max-h-72 w-full rounded-card border border-line object-contain" />
            )}
            <button type="button" disabled={!base64Text}
              onClick={() => void navigator.clipboard.writeText(base64Text)} className={`${buttonClass} mt-4`}>
              Copy Base64
            </button>
          </>
        )}
        {pickedColor && (
          <div className="mt-4 flex items-start gap-4">
            <span className="h-14 w-14 shrink-0 rounded-card border border-line" style={{ backgroundColor: pickedColor.split('\n')[0] }} />
            <pre className="whitespace-pre-wrap text-sm font-medium text-ink">{pickedColor}</pre>
          </div>
        )}
        {info && <pre className="mt-4 whitespace-pre-wrap rounded-card bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">{info}</pre>}
        {!output && !info && !pickedColor && variant !== 'image-base64-converter' && (
          <p className="mt-4 text-sm text-ink-secondary">Your result will appear here.</p>
        )}
      </section>
    </div>
  );
}
