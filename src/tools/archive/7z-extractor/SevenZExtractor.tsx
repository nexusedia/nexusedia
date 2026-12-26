import { useState } from 'react';

const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const MAX_BYTES = 100 * 1024 * 1024;

export default function SevenZExtractor() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [downloads, setDownloads] = useState<{ name: string; url: string; size: number }[]>([]);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function process() {
    if (!file) return;
    setBusy(true); setError(''); setDownloads([]); setInfo('');
    try {
      const { Archive } = await import('libarchive.js');
      Archive.init({ workerUrl: '/libarchive/worker-bundle.js' });
      const archive = await Archive.open(file);
      if (password) await archive.usePassword(password);
      const extracted = await archive.extractFiles();
      const results: { name: string; url: string; size: number }[] = [];
      const walk = (node: Record<string, unknown>) => {
        for (const value of Object.values(node)) {
          if (value instanceof File) {
            results.push({ name: value.name, url: URL.createObjectURL(value), size: value.size });
          } else if (value && typeof value === 'object') {
            walk(value as Record<string, unknown>);
          }
        }
      };
      walk(extracted as Record<string, unknown>);
      if (!results.length) throw new Error('No files were found inside this archive.');
      setDownloads(results);
      setInfo(`${results.length} file${results.length === 1 ? '' : 's'} extracted and ready to download.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'This 7Z archive could not be opened.');
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label="7Z Extractor input">
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your archive</h2>
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
          <span>Choose a 7Z file or drop it here</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
          <span className="text-xs">Maximum 100 MB. Extraction stays in your browser.</span>
          <input type="file" accept=".7z,application/x-7z-compressed" className="sr-only"
            onChange={(e) => {
              const chosen = e.target.files?.[0] ?? null;
              if (chosen && chosen.size > MAX_BYTES) { setError('The file must be 100 MB or smaller.'); return; }
              setFile(chosen); setError(''); setDownloads([]); setInfo('');
            }} />
        </label>
        {file && <p className="mt-3 text-sm text-ink-secondary">{file.name}, {(file.size / 1024 / 1024).toFixed(2)} MB</p>}
        <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Password, if the archive has one
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off"
            className="min-h-11 w-full rounded-button border border-line bg-background px-3 text-sm text-ink" />
        </label>
        <button type="button" onClick={() => void process()} disabled={!file || busy} className={`${activeClass} mt-5`}>
          {busy ? 'Extracting...' : 'Extract 7Z'}
        </button>
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label="7Z Extractor result">
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
        {info && <p className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{info}</p>}
        {downloads.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {downloads.map((item, i) => (
              <a key={`${item.name}-${i}`} href={item.url} download={item.name} className={activeClass}>
                Download {item.name}
              </a>
            ))}
          </div>
        )}
        {!info && downloads.length === 0 && (
          <p className="mt-4 text-sm text-ink-secondary">Extracted files will appear here.</p>
        )}
      </section>
    </div>
  );
}
