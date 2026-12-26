import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import {
  UNIT_CATEGORIES, convertUnit, generatePassword, passwordStrength,
  percentChange, percentOf, percentRatio,
} from './utilityTools';

export type UtilityVariant =
  | 'qr-code-generator' | 'barcode-generator' | 'password-generator'
  | 'percentage-calculator' | 'unit-converter';

const TITLES: Record<UtilityVariant, string> = {
  'qr-code-generator': 'QR Code Generator',
  'barcode-generator': 'Barcode Generator',
  'password-generator': 'Password Generator',
  'percentage-calculator': 'Percentage Calculator',
  'unit-converter': 'Unit Converter',
};
const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const inputClass = 'w-full rounded-card border border-line bg-background px-4 py-3 text-base leading-7 text-ink placeholder:text-ink-muted';
const smallClass = 'min-h-11 rounded-button border border-line bg-background px-3 text-sm text-ink';

export default function UtilityTool({ variant }: { variant: UtilityVariant }) {
  const [text, setText] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [qrSize, setQrSize] = useState(512);
  const [barcodeFormat, setBarcodeFormat] = useState('CODE128');
  const [barcodeError, setBarcodeError] = useState('');
  const barcodeRef = useRef<SVGSVGElement | null>(null);
  const [length, setLength] = useState(16);
  const [lower, setLower] = useState(true);
  const [upper, setUpper] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [passwordSeed, setPasswordSeed] = useState(0);
  const [percentMode, setPercentMode] = useState<'of' | 'ratio' | 'change'>('of');
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [category, setCategory] = useState('Length');
  const [fromUnit, setFromUnit] = useState('Kilometers');
  const [toUnit, setToUnit] = useState('Miles');
  const [value, setValue] = useState('1');
  const [copied, setCopied] = useState(false);
  const title = TITLES[variant];

  useEffect(() => {
    let live = true;
    if (variant === 'qr-code-generator' && text.trim()) {
      QRCode.toDataURL(text, { width: qrSize, margin: 2, errorCorrectionLevel: 'M' })
        .then((url) => { if (live) setQrUrl(url); })
        .catch(() => { if (live) setQrUrl(''); });
    } else setQrUrl('');
    return () => { live = false; };
  }, [variant, text, qrSize]);

  useEffect(() => {
    if (variant !== 'barcode-generator' || !barcodeRef.current) return;
    if (!text.trim()) { barcodeRef.current.innerHTML = ''; setBarcodeError(''); return; }
    try {
      JsBarcode(barcodeRef.current, text.trim(), { format: barcodeFormat, displayValue: true, height: 90, margin: 12 });
      setBarcodeError('');
    } catch {
      barcodeRef.current.innerHTML = '';
      setBarcodeError('This value is not valid for the selected barcode format.');
    }
  }, [variant, text, barcodeFormat]);

  const [password, setPassword] = useState('');
  useEffect(() => {
    if (variant === 'password-generator') {
      setPassword(generatePassword(length, lower, upper, digits, symbols));
    }
    // passwordSeed forces regeneration
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, length, lower, upper, digits, symbols, passwordSeed]);

  const percentResult = useMemo(() => {
    const a = Number(first); const b = Number(second);
    if (first === '' || second === '' || Number.isNaN(a) || Number.isNaN(b)) return '';
    const result = percentMode === 'of' ? percentOf(a, b) : percentMode === 'ratio' ? percentRatio(a, b) : percentChange(a, b);
    if (!Number.isFinite(result)) return 'Cannot calculate with zero as the second value.';
    const shown = Math.round(result * 10000) / 10000;
    return percentMode === 'of' ? `${a}% of ${b} = ${shown}` : `${shown}%`;
  }, [percentMode, first, second]);

  const units = category === 'Temperature' ? ['Celsius', 'Fahrenheit', 'Kelvin'] : Object.keys(UNIT_CATEGORIES[category]);
  const unitResult = useMemo(() => {
    const amount = Number(value);
    if (value === '' || Number.isNaN(amount)) return '';
    const result = convertUnit(amount, category, fromUnit, toUnit);
    return `${amount} ${fromUnit} = ${Math.round(result * 1000000) / 1000000} ${toUnit}`;
  }, [value, category, fromUnit, toUnit]);

  const textOutput = variant === 'password-generator' ? password
    : variant === 'percentage-calculator' ? percentResult
    : variant === 'unit-converter' ? unitResult : '';

  async function copy() {
    if (!textOutput) return;
    try { await navigator.clipboard.writeText(textOutput); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }
    catch { setCopied(false); }
  }
  function downloadQr() {
    if (!qrUrl) return;
    const link = document.createElement('a');
    link.href = qrUrl; link.download = 'nexusedia-qr-code.png'; link.click();
  }
  function downloadBarcode() {
    if (!barcodeRef.current || barcodeError || !text.trim()) return;
    const svg = new XMLSerializer().serializeToString(barcodeRef.current);
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const link = document.createElement('a');
    link.href = url; link.download = 'nexusedia-barcode.svg'; link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} options`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Options</h2>
        {(variant === 'qr-code-generator' || variant === 'barcode-generator') && (
          <>
            <label className="mt-4 grid gap-1 text-sm font-medium text-ink">
              {variant === 'qr-code-generator' ? 'Text or link' : 'Barcode value'}
              <textarea dir="auto" value={text} onChange={(e) => setText(e.target.value)} rows={4}
                placeholder={variant === 'qr-code-generator' ? 'Type text or paste a link' : 'Type the barcode value'}
                className={inputClass} />
            </label>
            {variant === 'qr-code-generator' ? (
              <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Image size
                <select value={qrSize} onChange={(e) => setQrSize(Number(e.target.value))} className={smallClass}>
                  <option value={256}>256 x 256</option><option value={512}>512 x 512</option><option value={1024}>1024 x 1024</option>
                </select>
              </label>
            ) : (
              <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Format
                <select value={barcodeFormat} onChange={(e) => setBarcodeFormat(e.target.value)} className={smallClass}>
                  <option>CODE128</option><option>CODE39</option><option>EAN13</option><option>UPC</option>
                </select>
              </label>
            )}
          </>
        )}
        {variant === 'password-generator' && (
          <div className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm font-medium text-ink">Length: {length}
              <input type="range" min={8} max={64} value={length} onChange={(e) => setLength(Number(e.target.value))} />
            </label>
            {([['Lowercase letters', lower, setLower], ['Uppercase letters', upper, setUpper], ['Numbers', digits, setDigits], ['Symbols', symbols, setSymbols]] as const).map(([label, checked, setter]) => (
              <label key={label} className="flex min-h-11 items-center gap-2 text-sm text-ink">
                <input type="checkbox" checked={checked} onChange={(e) => setter(e.target.checked)} /> {label}
              </label>
            ))}
            <button type="button" onClick={() => setPasswordSeed((s) => s + 1)} className={activeClass}>Generate new password</button>
          </div>
        )}
        {variant === 'percentage-calculator' && (
          <div className="mt-4 grid gap-3">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Calculation type">
              {([['of', 'Percent of a number'], ['ratio', 'What percent'], ['change', 'Percent change']] as const).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={percentMode === id} onClick={() => setPercentMode(id)} className={percentMode === id ? activeClass : buttonClass}>{label}</button>
              ))}
            </div>
            <label className="grid gap-1 text-sm font-medium text-ink">{percentMode === 'of' ? 'Percent' : percentMode === 'ratio' ? 'Part' : 'From'}
              <input type="number" value={first} onChange={(e) => setFirst(e.target.value)} className={smallClass} />
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink">{percentMode === 'of' ? 'Of number' : percentMode === 'ratio' ? 'Whole' : 'To'}
              <input type="number" value={second} onChange={(e) => setSecond(e.target.value)} className={smallClass} />
            </label>
          </div>
        )}
        {variant === 'unit-converter' && (
          <div className="mt-4 grid gap-3">
            <label className="grid gap-1 text-sm font-medium text-ink">Category
              <select value={category} onChange={(e) => {
                const next = e.target.value; setCategory(next);
                const nextUnits = next === 'Temperature' ? ['Celsius', 'Fahrenheit', 'Kelvin'] : Object.keys(UNIT_CATEGORIES[next]);
                setFromUnit(nextUnits[0]); setToUnit(nextUnits[1] ?? nextUnits[0]);
              }} className={smallClass}>
                {[...Object.keys(UNIT_CATEGORIES), 'Temperature'].map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium text-ink">Value
              <input type="number" value={value} onChange={(e) => setValue(e.target.value)} className={smallClass} />
            </label>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
              <label className="grid gap-1 text-sm font-medium text-ink">From
                <select value={fromUnit} onChange={(e) => setFromUnit(e.target.value)} className={smallClass}>
                  {units.map((name) => <option key={name}>{name}</option>)}
                </select>
              </label>
              <button type="button" className={buttonClass} onClick={() => { setFromUnit(toUnit); setToUnit(fromUnit); }}>Swap</button>
              <label className="grid gap-1 text-sm font-medium text-ink">To
                <select value={toUnit} onChange={(e) => setToUnit(e.target.value)} className={smallClass}>
                  {units.map((name) => <option key={name}>{name}</option>)}
                </select>
              </label>
            </div>
          </div>
        )}
        <p className="mt-4 text-sm text-ink-secondary">Everything happens in your browser. Nothing is sent anywhere by this tool.</p>
      </section>

      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
          {variant === 'qr-code-generator' && <button type="button" onClick={downloadQr} disabled={!qrUrl} className={buttonClass}>Download PNG</button>}
          {variant === 'barcode-generator' && <button type="button" onClick={downloadBarcode} disabled={!text.trim() || Boolean(barcodeError)} className={buttonClass}>Download SVG</button>}
          {textOutput && <button type="button" onClick={copy} className={buttonClass}>{copied ? 'Copied' : 'Copy'}</button>}
        </div>
        {variant === 'qr-code-generator' && (
          qrUrl
            ? <img src={qrUrl} alt="Generated QR code" className="mx-auto mt-6 w-full max-w-xs rounded-card border border-line" />
            : <p className="mt-6 text-sm text-ink-secondary">Your QR code will appear here.</p>
        )}
        {variant === 'barcode-generator' && (
          <>
            <div className="mt-6 overflow-x-auto rounded-card bg-white p-4">
              <svg ref={barcodeRef} role="img" aria-label="Generated barcode" />
            </div>
            {barcodeError && <p role="alert" className="mt-3 text-sm font-medium text-ink">{barcodeError}</p>}
            {!text.trim() && <p className="mt-3 text-sm text-ink-secondary">Your barcode will appear here.</p>}
          </>
        )}
        {textOutput && (
          <>
            <p dir="auto" className="mt-6 break-all rounded-card bg-surface-muted px-4 py-4 text-lg font-bold text-ink">{textOutput}</p>
            {variant === 'password-generator' && (
              <p className="mt-3 text-sm text-ink-secondary">Strength: {passwordStrength(password)}. Generated with your browser secure random generator.</p>
            )}
          </>
        )}
        {!textOutput && variant !== 'qr-code-generator' && variant !== 'barcode-generator' && (
          <p className="mt-6 text-sm text-ink-secondary">Your result will appear here.</p>
        )}
      </section>
    </div>
  );
}
