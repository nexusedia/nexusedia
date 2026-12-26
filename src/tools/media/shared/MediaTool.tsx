import { useState } from 'react';
import {
  ALL_FORMATS, AudioSample, AudioSampleSink, AudioSampleSource, BlobSource, BufferTarget, Conversion,
  Input, Mp3OutputFormat, Mp4OutputFormat, Output, Quality, VideoSampleSink,
  VideoSampleSource, WavOutputFormat,
} from 'mediabunny';
import { registerMp3Encoder } from '@mediabunny/mp3-encoder';

export type MediaVariant =
  | 'mp3-converter' | 'wav-converter' | 'audio-compressor' | 'audio-cutter' | 'audio-merger'
  | 'mp4-converter' | 'video-compressor' | 'video-to-mp3' | 'video-cutter' | 'video-merger'
  | 'video-resizer';

const TITLES: Record<MediaVariant, string> = {
  'mp3-converter': 'MP3 Converter', 'wav-converter': 'WAV Converter',
  'audio-compressor': 'Audio Compressor', 'audio-cutter': 'Audio Cutter',
  'audio-merger': 'Audio Merger', 'mp4-converter': 'MP4 Converter',
  'video-compressor': 'Video Compressor', 'video-to-mp3': 'Video to MP3',
  'video-cutter': 'Video Cutter', 'video-merger': 'Video Merger', 'video-resizer': 'Video Resizer',
};
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const smallClass = 'min-h-11 w-full rounded-button border border-line bg-background px-3 text-sm text-ink';
const MAX_BYTES = 200 * 1024 * 1024;
let mp3Registered = false;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
}

export default function MediaTool({ variant }: { variant: MediaVariant }) {
  const [files, setFiles] = useState<File[]>([]);
  const [duration, setDuration] = useState(0);
  const [download, setDownload] = useState<{ name: string; url: string; size: number } | null>(null);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(10);
  const [quality, setQuality] = useState<'very-low' | 'low' | 'medium' | 'high'>('low');
  const [width, setWidth] = useState(1280);
  const title = TITLES[variant];
  const multiple = variant === 'audio-merger' || variant === 'video-merger';
  const videoInput = ['mp4-converter', 'video-compressor', 'video-to-mp3', 'video-cutter', 'video-merger', 'video-resizer'].includes(variant);

  async function acceptFiles(list: FileList | null) {
    setError(''); setDownload(null); setInfo(''); setDuration(0);
    if (!list || list.length === 0) return;
    const chosen = [...list];
    if (chosen.some((f) => f.size > MAX_BYTES)) { setError('Each file must be 200 MB or smaller.'); return; }
    setFiles(chosen);
    try {
      const input = new Input({ source: new BlobSource(chosen[0]), formats: ALL_FORMATS });
      const seconds = await input.computeDuration();
      setDuration(seconds);
      setEnd(Math.max(1, Math.floor(seconds)));
    } catch { /* duration is optional */ }
  }

  async function convert(file: File): Promise<Blob> {
    if (!mp3Registered) { registerMp3Encoder(); mp3Registered = true; }
    const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
    const toMp3 = ['mp3-converter', 'audio-compressor', 'audio-cutter', 'video-to-mp3'].includes(variant);
    const toWav = variant === 'wav-converter';
    const format = toMp3 ? new Mp3OutputFormat() : toWav ? new WavOutputFormat() : new Mp4OutputFormat();
    const output = new Output({ format, target: new BufferTarget() });
    const conversion = await Conversion.init({
      input,
      output,
      tracks: 'primary',
      trim: variant === 'audio-cutter' || variant === 'video-cutter'
        ? { start: Math.max(0, start), end: Math.max(start + 0.1, end) } : undefined,
      video: toMp3 || toWav ? { discard: true } : {
        codec: 'avc',
        width: variant === 'video-resizer' ? Math.max(16, width) : undefined,
        quality: variant === 'video-compressor' ? new Quality(quality) : undefined,
        forceTranscode: variant === 'video-compressor' || variant === 'video-resizer' || variant === 'video-cutter',
      },
      audio: {
        codec: toMp3 ? 'mp3' : toWav ? 'pcm-s16' : 'aac',
        quality: variant === 'audio-compressor' ? new Quality(quality) : undefined,
        forceTranscode: true,
      },
      showWarnings: false,
    });
    if (!conversion.isValid) {
      throw new Error('This file cannot be converted in this browser. Its codec may not be supported here.');
    }
    await conversion.execute();
    const buffer = output.target.buffer;
    if (!buffer) throw new Error('Conversion produced no file.');
    return new Blob([buffer], { type: toMp3 ? 'audio/mpeg' : toWav ? 'audio/wav' : 'video/mp4' });
  }

  async function merge(audioCodec: 'aac' | 'opus' = 'aac'): Promise<Blob> {
    if (!mp3Registered) { registerMp3Encoder(); mp3Registered = true; }
    const isVideo = variant === 'video-merger';
    const output = new Output({
      format: isVideo ? new Mp4OutputFormat() : new Mp3OutputFormat(),
      target: new BufferTarget(),
    });
    const videoSource = isVideo ? new VideoSampleSource({ codec: 'avc', quality: new Quality('medium') }) : null;
    const audioSource = new AudioSampleSource({ codec: isVideo ? audioCodec : 'mp3', quality: new Quality('medium') });
    if (videoSource) output.addVideoTrack(videoSource);
    output.addAudioTrack(audioSource);
    await output.start();
    let offset = 0;
    for (const file of files) {
      const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
      const seconds = await input.computeDuration();
      if (isVideo && videoSource) {
        const track = await input.getPrimaryVideoTrack();
        if (track) {
          const sink = new VideoSampleSink(track);
          for await (const sample of sink.samples()) {
            sample.setTimestamp(sample.timestamp + offset);
            await videoSource.add(sample);
            sample.close();
          }
        }
      }
      const audioTrack = await input.getPrimaryAudioTrack();
      if (audioTrack) {
        const sink = new AudioSampleSink(audioTrack);
        for await (const sample of sink.samples()) {
          // Normalize every file to stereo 44100 Hz so files with different
          // channel counts or sample rates can merge into one track.
          const frames = sample.numberOfFrames;
          const channels: Float32Array[] = [];
          for (let ch = 0; ch < sample.numberOfChannels; ch += 1) {
            const data = new Float32Array(frames);
            sample.copyTo(data, { planeIndex: ch, format: 'f32-planar' });
            channels.push(data);
          }
          const targetRate = 44100;
          const targetFrames = Math.max(1, Math.round((frames / sample.sampleRate) * targetRate));
          const interleaved = new Float32Array(targetFrames * 2);
          for (let i = 0; i < targetFrames; i += 1) {
            const pos = (i / targetRate) * sample.sampleRate;
            const index = Math.min(frames - 1, Math.floor(pos));
            const next = Math.min(frames - 1, index + 1);
            const frac = pos - index;
            for (let ch = 0; ch < 2; ch += 1) {
              const source = channels[Math.min(ch, channels.length - 1)];
              interleaved[i * 2 + ch] = source[index] * (1 - frac) + source[next] * frac;
            }
          }
          const normalized = new AudioSample({
            data: interleaved,
            format: 'f32',
            numberOfChannels: 2,
            sampleRate: targetRate,
            timestamp: sample.timestamp + offset,
          });
          await audioSource.add(normalized);
          normalized.close();
          sample.close();
        }
      }
      offset += seconds;
    }
    await output.finalize();
    const buffer = output.target.buffer;
    if (!buffer) throw new Error('Merging produced no file.');
    return new Blob([buffer], { type: isVideo ? 'video/mp4' : 'audio/mpeg' });
  }

  async function process() {
    if (!files.length) return;
    setBusy(true); setError(''); setDownload(null);
    try {
      let blob: Blob;
      if (multiple) {
        try {
          blob = await merge();
        } catch (mergeError) {
          // Some browsers cannot encode AAC; retry video merging with Opus audio.
          if (variant !== 'video-merger') throw mergeError;
          blob = await merge('opus');
        }
      } else {
        blob = await convert(files[0]);
      }
      const ext = blob.type === 'audio/mpeg' ? 'mp3' : blob.type === 'audio/wav' ? 'wav' : 'mp4';
      const base = files[0].name.replace(/\.[^.]+$/, '') || 'media';
      setDownload({ name: `${base}-nexusedia.${ext}`, url: URL.createObjectURL(blob), size: blob.size });
      const original = files.reduce((sum, f) => sum + f.size, 0);
      setInfo(`Original: ${formatBytes(original)}\nResult: ${formatBytes(blob.size)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Processing failed in this browser.');
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">{multiple ? 'Your files' : 'Your file'}</h2>
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
          <span>{multiple ? 'Choose files in order, or drop them here' : 'Choose a file or drop it here'}</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
          <span className="text-xs">{videoInput ? 'Video files' : 'Audio files'}, maximum 200 MB each. Processing stays in your browser.</span>
          <input type="file" multiple={multiple} accept={videoInput ? 'video/*' : 'audio/*'} className="sr-only"
            onChange={(e) => void acceptFiles(e.target.files)} />
        </label>
        {files.length > 0 && (
          <p className="mt-3 text-sm text-ink-secondary">
            {files.map((f) => f.name).join(', ')}
            {duration ? `, ${duration.toFixed(1)} seconds` : ''}
          </p>
        )}
        <div className="mt-4 grid gap-3">
          {(variant === 'audio-cutter' || variant === 'video-cutter') && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-sm font-medium text-ink">Start (seconds)
                <input type="number" min={0} step={0.1} value={start} onChange={(e) => setStart(Number(e.target.value))} className={smallClass} />
              </label>
              <label className="grid gap-1 text-sm font-medium text-ink">End (seconds)
                <input type="number" min={0} step={0.1} value={end} onChange={(e) => setEnd(Number(e.target.value))} className={smallClass} />
              </label>
            </div>
          )}
          {(variant === 'audio-compressor' || variant === 'video-compressor') && (
            <label className="grid gap-1 text-sm font-medium text-ink">Quality
              <select value={quality} onChange={(e) => setQuality(e.target.value as typeof quality)} className={smallClass}>
                <option value="very-low">Very low, smallest file</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
          )}
          {variant === 'video-resizer' && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Video width">
              {[426, 640, 854, 1280, 1920].map((value) => (
                <button key={value} type="button" aria-pressed={width === value} onClick={() => setWidth(value)}
                  className={width === value ? activeClass : buttonClass}>{value}px wide</button>
              ))}
            </div>
          )}
        </div>
        <button type="button" onClick={() => void process()} disabled={!files.length || busy} className={`${activeClass} mt-5`}>
          {busy ? 'Processing, please wait...' : 'Process file'}
        </button>
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          {download && <a href={download.url} download={download.name} className={activeClass}>Download {download.name}</a>}
        </div>
        {info && <pre className="mt-4 whitespace-pre-wrap rounded-card bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">{info}</pre>}
        {download && download.name.endsWith('.mp4') && (
          <video src={download.url} controls className="mt-4 w-full rounded-card border border-line" />
        )}
        {download && (download.name.endsWith('.mp3') || download.name.endsWith('.wav')) && (
          <audio src={download.url} controls className="mt-4 w-full" />
        )}
        {!download && !info && <p className="mt-4 text-sm text-ink-secondary">Your result will appear here with a preview player.</p>}
      </section>
    </div>
  );
}
