import { useMemo, useState } from 'react';
import JSZip from 'jszip';

export type ArchiveVariant =
  | 'zip-creator' | 'zip-extractor' | 'file-compressor'
  | 'file-extension-checker' | 'file-mime-type-checker' | 'file-size-converter';

const TITLES: Record<ArchiveVariant, string> = {
  'zip-creator': 'ZIP Creator', 'zip-extractor': 'ZIP Extractor', 'file-compressor': 'File Compressor',
  'file-extension-checker': 'File Extension Checker', 'file-mime-type-checker': 'File MIME Type Checker',
  'file-size-converter': 'File Size Converter',
};
const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const smallClass = 'min-h-11 w-full rounded-button border border-line bg-background px-3 text-sm text-ink';
const MAX_TOTAL = 100 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}
const MAGIC: [string, string][] = [
  ['ffd8ff', 'JPEG image'], ['89504e47', 'PNG image'], ['47494638', 'GIF image'],
  ['25504446', 'PDF document'], ['504b0304', 'ZIP archive (also DOCX, XLSX, PPTX)'],
  ['52617221', 'RAR archive'], ['377abcaf271c', '7Z archive'], ['1f8b', 'GZIP archive'],
  ['494433', 'MP3 audio'], ['fffb', 'MP3 audio'], ['52494646', 'WAV or WEBP (RIFF)'],
  ['000000', 'MP4 or similar video (check bytes 4-8 for ftyp)'],
];

export default function ArchiveTool({ variant }: { variant: ArchiveVariant }) {
  const [files, setFiles] = useState<File[]>([]);
  const [downloads, setDownloads] = useState<{ name: string; url: string; size: number }[]>([]);
  const [entries, setEntries] = useState<string[]>([]);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [level, setLevel] = useState(6);
  const [sizeValue, setSizeValue] = useState('1');
  const [sizeUnit, setSizeUnit] = useState('MB');
  const title = TITLES[variant];
  const multiple = ['zip-creator', 'file-compressor', 'file-extension-checker', 'file-mime-type-checker'].includes(variant);

  const sizeResult = useMemo(() => {
    const units: Record<string, number> = { B: 1, KB: 1000, MB: 1000 ** 2, GB: 1000 ** 3, TB: 1000 ** 4, KiB: 1024, MiB: 1024 ** 2, GiB: 1024 ** 3, TiB: 1024 ** 4 };
    const amount = Number(sizeValue);
    if (sizeValue === '' || Number.isNaN(amount)) return '';
    const bytes = amount * units[sizeUnit];
    return Object.entries(units).map(([unit, factor]) =>
      `${unit}: ${(bytes / factor).toLocaleString(undefined, { maximumFractionDigits: 6 })}`).join('\n');
  }, [sizeValue, sizeUnit]);

  async function acceptFiles(list: FileList | null) {
    setError(''); setDownloads([]); setEntries([]); setInfo('');
    if (!list || list.length === 0) return;
    const chosen = [...list];
    if (chosen.reduce((sum, f) => sum + f.size, 0) > MAX_TOTAL) {
      setError('Total file size must be 100 MB or smaller.'); return;
    }
    setFiles(chosen);
    if (variant === 'file-extension-checker') {
      setInfo(chosen.map((f) => {
        const dot = f.name.lastIndexOf('.');
        const ext = dot > 0 ? f.name.slice(dot + 1).toLowerCase() : '(none)';
        return `${f.name}\n  Extension: ${ext}\n  Size: ${formatBytes(f.size)}`;
      }).join('\n\n'));
    }
    if (variant === 'file-mime-type-checker') {
      const lines: string[] = [];
      for (const f of chosen) {
        const bytes = new Uint8Array(await f.slice(0, 12).arrayBuffer());
        const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
        const detected = MAGIC.find(([prefix]) => hex.startsWith(prefix))?.[1] ?? 'Unknown from file signature';
        lines.push(`${f.name}\n  Reported MIME type: ${f.type || 'Unknown'}\n  Detected from signature: ${detected}\n  Size: ${formatBytes(f.size)}`);
      }
      setInfo(lines.join('\n\n'));
    }
    if (variant === 'zip-extractor') {
      try {
        const zip = await JSZip.loadAsync(await chosen[0].arrayBuffer());
        const names = Object.values(zip.files).filter((entry) => !entry.dir).map((entry) => entry.name);
        setEntries(names);
        setInfo(`${names.length} file${names.length === 1 ? '' : 's'} inside this ZIP.`);
      } catch {
        setError('This ZIP file could not be opened.');
      }
    }
  }

  async function process() {
    if (!files.length) return;
    setBusy(true); setError(''); setDownloads([]);
    try {
      if (variant === 'zip-creator' || variant === 'file-compressor') {
        const zip = new JSZip();
        for (const file of files) zip.file(file.name, await file.arrayBuffer());
        const blob = await zip.generateAsync({
          type: 'blob',
          compression: variant === 'file-compressor' ? 'DEFLATE' : 'STORE',
          compressionOptions: { level },
        });
        const original = files.reduce((sum, f) => sum + f.size, 0);
        setDownloads([{ name: 'nexusedia-archive.zip', url: URL.createObjectURL(blob), size: blob.size }]);
        setInfo(`Original: ${formatBytes(original)}\nZIP: ${formatBytes(blob.size)}${original ? `\nSaved: ${Math.max(0, Math.round((1 - blob.size / original) * 100))}%` : ''}`);
      } else if (variant === 'zip-extractor') {
        const zip = await JSZip.loadAsync(await files[0].arrayBuffer());
        const results: { name: string; url: string; size: number }[] = [];
        for (const entry of Object.values(zip.files)) {
          if (entry.dir) continue;
          // Safe extraction: never use archive paths as filesystem paths; download by base name only.
          const safeName = entry.name.split('/').pop() || 'file';
          const blob = await entry.async('blob');
          results.push({ name: safeName, url: URL.createObjectURL(blob), size: blob.size });
        }
        setDownloads(results);
        setInfo(`${results.length} file${results.length === 1 ? '' : 's'} extracted and ready to download.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Processing failed.');
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your files</h2>
        {variant === 'file-size-converter' ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium text-ink">Value
              <input type="number" value={sizeValue} onChange={(e) => setSizeValue(e.target.value)} className={smallClass} />
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink">Unit
              <select value={sizeUnit} onChange={(e) => setSizeUnit(e.target.value)} className={smallClass}>
                {['B', 'KB', 'MB', 'GB', 'TB', 'KiB', 'MiB', 'GiB', 'TiB'].map((unit) => <option key={unit}>{unit}</option>)}
              </select>
            </label>
          </div>
        ) : (
          <>
            <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
              <span>{multiple ? 'Choose files or drop them here' : 'Choose a ZIP file or drop it here'}</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
              <span className="text-xs">Total maximum 100 MB. Processing stays in your browser.</span>
              <input type="file" multiple={multiple} accept={variant === 'zip-extractor' ? '.zip,application/zip' : undefined}
                className="sr-only" onChange={(e) => void acceptFiles(e.target.files)} />
            </label>
            {files.length > 0 && (
              <ul className="mt-3 grid gap-1 text-sm text-ink-secondary">
                {files.map((f, i) => <li key={i}>{f.name}, {formatBytes(f.size)}</li>)}
              </ul>
            )}
            {variant === 'file-compressor' && (
              <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Compression level: {level}
                <input type="range" min={1} max={9} value={level} onChange={(e) => setLevel(Number(e.target.value))} />
              </label>
            )}
            {['zip-creator', 'zip-extractor', 'file-compressor'].includes(variant) && (
              <button type="button" onClick={() => void process()} disabled={!files.length || busy} className={`${activeClass} mt-5`}>
                {busy ? 'Processing...' : variant === 'zip-extractor' ? 'Extract ZIP' : 'Create ZIP'}
              </button>
            )}
          </>
        )}
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
        {variant === 'file-size-converter' && sizeResult && (
          <pre className="mt-4 whitespace-pre-wrap rounded-card bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">{sizeResult}</pre>
        )}
        {info && <pre className="mt-4 whitespace-pre-wrap rounded-card bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">{info}</pre>}
        {entries.length > 0 && downloads.length === 0 && (
          <ul className="mt-4 grid max-h-64 gap-1 overflow-y-auto text-sm text-ink-secondary">
            {entries.map((name) => <li key={name}>{name}</li>)}
          </ul>
        )}
        {downloads.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {downloads.map((item, i) => (
              <a key={`${item.name}-${i}`} href={item.url} download={item.name} className={activeClass}>
                Download {item.name} ({formatBytes(item.size)})
              </a>
            ))}
          </div>
        )}
        {!info && downloads.length === 0 && variant !== 'file-size-converter' && (
          <p className="mt-4 text-sm text-ink-secondary">Your result will appear here.</p>
        )}
      </section>
    </div>
  );
}
