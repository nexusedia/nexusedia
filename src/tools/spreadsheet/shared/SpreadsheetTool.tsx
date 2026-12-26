import { useMemo, useState } from 'react';
import ExcelJS from 'exceljs';
import Papa from 'papaparse';
import { extractColumns, jsonToRows, removeDuplicateRows, rowsToCsv, rowsToJson, type Row } from './sheetTools';

export type SheetVariant =
  | 'excel-to-csv' | 'csv-to-excel' | 'csv-to-json' | 'json-to-csv' | 'excel-merger'
  | 'excel-splitter' | 'excel-viewer' | 'csv-viewer' | 'csv-formatter'
  | 'csv-column-extractor' | 'duplicate-row-remover' | 'excel-sheet-name-checker';

const TITLES: Record<SheetVariant, string> = {
  'excel-to-csv': 'Excel to CSV', 'csv-to-excel': 'CSV to Excel', 'csv-to-json': 'CSV to JSON',
  'json-to-csv': 'JSON to CSV', 'excel-merger': 'Excel Merger', 'excel-splitter': 'Excel Splitter',
  'excel-viewer': 'Excel Viewer', 'csv-viewer': 'CSV Viewer', 'csv-formatter': 'CSV Formatter',
  'csv-column-extractor': 'CSV Column Extractor', 'duplicate-row-remover': 'Duplicate Row Remover',
  'excel-sheet-name-checker': 'Excel Sheet Name Checker',
};
const buttonClass = 'inline-flex min-h-11 items-center rounded-button border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50';
const activeClass = 'inline-flex min-h-11 items-center rounded-button bg-primary px-4 text-sm font-semibold text-white transition';
const smallClass = 'min-h-11 rounded-button border border-line bg-background px-3 text-sm text-ink';
const MAX_BYTES = 25 * 1024 * 1024;

interface SheetData { name: string; rows: Row[] }
interface Download { name: string; blob: Blob }

function cellValue(value: ExcelJS.CellValue): string | number | boolean | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === 'object') {
    if ('result' in value) return cellValue(value.result as ExcelJS.CellValue);
    if ('text' in value) return String(value.text);
    if ('richText' in value) return value.richText.map((part) => part.text).join('');
    return String(value);
  }
  return value;
}

async function readWorkbook(file: File): Promise<SheetData[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  return workbook.worksheets.map((sheet) => {
    const rows: Row[] = [];
    sheet.eachRow({ includeEmpty: false }, (row) => {
      const values: Row = [];
      row.eachCell({ includeEmpty: true }, (cell) => { values[Number(cell.col) - 1] = cellValue(cell.value); });
      rows.push(values);
    });
    return { name: sheet.name, rows };
  });
}
async function makeWorkbook(sheets: SheetData[]): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  for (const sheet of sheets) {
    const ws = workbook.addWorksheet(sheet.name.slice(0, 31) || 'Sheet1');
    sheet.rows.forEach((row) => ws.addRow(row.map((c) => c ?? '')));
  }
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function parseCsv(text: string): Row[] {
  const result = Papa.parse<string[]>(text.trim(), { skipEmptyLines: true });
  return result.data as Row[];
}

export default function SpreadsheetTool({ variant }: { variant: SheetVariant }) {
  const [files, setFiles] = useState<File[]>([]);
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [downloads, setDownloads] = useState<Download[]>([]);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [delimiter, setDelimiter] = useState(',');
  const [selectedColumns, setSelectedColumns] = useState<number[]>([]);
  const title = TITLES[variant];
  const isExcelInput = ['excel-to-csv', 'excel-merger', 'excel-splitter', 'excel-viewer', 'excel-sheet-name-checker'].includes(variant);
  const isTextInput = variant === 'json-to-csv';
  const multiple = variant === 'excel-merger';
  const currentRows = useMemo(() => sheets[sheetIndex]?.rows ?? [], [sheets, sheetIndex]);

  async function acceptFiles(list: FileList | null) {
    setError(''); setDownloads([]); setInfo(''); setSelectedColumns([]);
    if (!list || list.length === 0) return;
    const chosen = [...list];
    for (const item of chosen) {
      if (item.size > MAX_BYTES) { setError('Each file must be 25 MB or smaller.'); return; }
    }
    setFiles(chosen);
    setBusy(true);
    try {
      if (isExcelInput) {
        const all: SheetData[] = [];
        for (const item of chosen) all.push(...await readWorkbook(item));
        setSheets(all); setSheetIndex(0);
        if (variant === 'excel-sheet-name-checker') {
          setInfo(all.map((s, i) => `${i + 1}. ${s.name} (${s.rows.length} rows)`).join('\n'));
        }
      } else {
        const text = await chosen[0].text();
        setSheets([{ name: 'Sheet1', rows: parseCsv(text) }]);
        setSheetIndex(0);
      }
    } catch {
      setError('This file could not be read. Please check that it is a valid Excel or CSV file.');
    } finally { setBusy(false); }
  }

  async function process() {
    setBusy(true); setError(''); setDownloads([]);
    try {
      const base = (files[0]?.name.replace(/\.[^.]+$/, '') || 'nexusedia');
      if (variant === 'json-to-csv') {
        const rows = jsonToRows(JSON.parse(textInput) as unknown);
        setSheets([{ name: 'Sheet1', rows }]);
        setDownloads([{ name: 'nexusedia-data.csv', blob: new Blob([rowsToCsv(rows)], { type: 'text/csv' }) }]);
        setInfo(`${Math.max(0, rows.length - 1)} data rows converted.`);
        return;
      }
      if (!sheets.length) return;
      if (variant === 'excel-to-csv') {
        setDownloads(sheets.map((s) => ({ name: `${base}-${s.name}.csv`, blob: new Blob([rowsToCsv(s.rows)], { type: 'text/csv' }) })));
        setInfo(`${sheets.length} sheet${sheets.length === 1 ? '' : 's'} converted to CSV.`);
      } else if (variant === 'csv-to-excel') {
        setDownloads([{ name: `${base}.xlsx`, blob: await makeWorkbook(sheets) }]);
        setInfo(`${currentRows.length} rows converted to Excel.`);
      } else if (variant === 'csv-to-json') {
        setDownloads([{ name: `${base}.json`, blob: new Blob([rowsToJson(currentRows)], { type: 'application/json' }) }]);
        setInfo(`${Math.max(0, currentRows.length - 1)} data rows converted to JSON.`);
      } else if (variant === 'excel-merger') {
        const merged: Row[] = [];
        sheets.forEach((sheet, i) => {
          sheet.rows.forEach((row, r) => { if (i === 0 || r > 0) merged.push(row); });
        });
        setDownloads([{ name: 'nexusedia-merged.xlsx', blob: await makeWorkbook([{ name: 'Merged', rows: merged }]) }]);
        setInfo(`${files.length} files, ${sheets.length} sheets merged into ${merged.length} rows. Repeated header rows were removed.`);
      } else if (variant === 'excel-splitter') {
        const parts: Download[] = [];
        for (const sheet of sheets) {
          parts.push({ name: `${base}-${sheet.name}.xlsx`, blob: await makeWorkbook([sheet]) });
        }
        setDownloads(parts);
        setInfo(`${sheets.length} separate Excel file${sheets.length === 1 ? '' : 's'} created, one per sheet.`);
      } else if (variant === 'csv-formatter') {
        const delim = delimiter === '\\t' ? '\t' : delimiter || ',';
        setDownloads([{ name: `${base}-formatted.csv`, blob: new Blob([rowsToCsv(currentRows, delim)], { type: 'text/csv' }) }]);
        setInfo(`Formatted with "${delimiter}" as the separator.`);
      } else if (variant === 'csv-column-extractor') {
        if (!selectedColumns.length) { setError('Select at least one column first.'); return; }
        const rows = extractColumns(currentRows, [...selectedColumns].sort((a, b) => a - b));
        setDownloads([{ name: `${base}-columns.csv`, blob: new Blob([rowsToCsv(rows)], { type: 'text/csv' }) }]);
        setInfo(`${selectedColumns.length} column${selectedColumns.length === 1 ? '' : 's'} extracted.`);
      } else if (variant === 'duplicate-row-remover') {
        const rows = removeDuplicateRows(currentRows);
        const isCsv = files[0]?.name.toLowerCase().endsWith('.csv');
        setDownloads([isCsv
          ? { name: `${base}-clean.csv`, blob: new Blob([rowsToCsv(rows)], { type: 'text/csv' }) }
          : { name: `${base}-clean.xlsx`, blob: await makeWorkbook([{ name: sheets[sheetIndex]?.name ?? 'Sheet1', rows }]) }]);
        setInfo(`${currentRows.length - rows.length} duplicate row${currentRows.length - rows.length === 1 ? '' : 's'} removed. ${rows.length} rows remain.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Processing failed.');
    } finally { setBusy(false); }
  }

  const previewRows = currentRows.slice(0, 50);
  const columnCount = Math.max(0, ...currentRows.map((r) => r.length));

  return (
    <div className="grid gap-6">
      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} input`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Your file</h2>
        {isTextInput ? (
          <label className="mt-4 grid gap-1 text-sm font-medium text-ink">Paste JSON
            <textarea value={textInput} onChange={(e) => setTextInput(e.target.value)} rows={10}
              placeholder='[{"name":"Ali","age":30}]'
              className="w-full rounded-card border border-line bg-background px-4 py-3 font-mono text-sm leading-6 text-ink placeholder:text-ink-muted" />
          </label>
        ) : (
          <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-line bg-background px-4 py-6 text-center text-sm font-medium text-ink-secondary transition hover:bg-surface-muted">
            <span>{multiple ? 'Choose Excel files or drop them here' : 'Choose a file or drop it here'}</span>
          <span className="mt-1 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-2 font-semibold text-white">Select file</span>
            <span className="text-xs">{isExcelInput ? 'Excel .xlsx files' : 'CSV files'}, maximum 25 MB each. Processing stays in your browser.</span>
            <input type="file" multiple={multiple} accept={isExcelInput ? '.xlsx' : '.csv,text/csv'} className="sr-only"
              onChange={(e) => void acceptFiles(e.target.files)} />
          </label>
        )}
        {files.length > 0 && <p className="mt-3 text-sm text-ink-secondary">{files.map((f) => f.name).join(', ')}</p>}
        {sheets.length > 1 && variant !== 'excel-merger' && (
          <label className="mt-4 grid max-w-sm gap-1 text-sm font-medium text-ink">Sheet
            <select value={sheetIndex} onChange={(e) => setSheetIndex(Number(e.target.value))} className={smallClass}>
              {sheets.map((s, i) => <option key={i} value={i}>{s.name}</option>)}
            </select>
          </label>
        )}
        {variant === 'csv-formatter' && sheets.length > 0 && (
          <label className="mt-4 grid max-w-sm gap-1 text-sm font-medium text-ink">Separator
            <select value={delimiter} onChange={(e) => setDelimiter(e.target.value)} className={smallClass}>
              <option value=",">Comma ,</option><option value=";">Semicolon ;</option>
              <option value="|">Pipe |</option><option value="\t">Tab</option>
            </select>
          </label>
        )}
        {variant === 'csv-column-extractor' && currentRows.length > 0 && (
          <div className="mt-4">
            <p className="text-sm font-medium text-ink">Choose columns</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {Array.from({ length: columnCount }, (_, i) => {
                const label = String(currentRows[0]?.[i] ?? `Column ${i + 1}`);
                const active = selectedColumns.includes(i);
                return (
                  <button key={i} type="button" aria-pressed={active}
                    onClick={() => setSelectedColumns(active ? selectedColumns.filter((c) => c !== i) : [...selectedColumns, i])}
                    className={active ? activeClass : buttonClass}>{label}</button>
                );
              })}
            </div>
          </div>
        )}
        {!['excel-viewer', 'csv-viewer', 'excel-sheet-name-checker'].includes(variant) && (
          <button type="button" onClick={() => void process()} disabled={busy || (!sheets.length && !textInput)}
            className={`${activeClass} mt-5`}>
            {busy ? 'Processing...' : 'Process file'}
          </button>
        )}
        {error && <p role="alert" className="mt-4 rounded-card bg-surface-muted px-4 py-3 text-sm font-medium text-ink">{error}</p>}
      </section>

      <section className="rounded-panel border border-line bg-surface p-5 shadow-card" aria-label={`${title} result`}>
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink">Result</h2>
        {info && <pre className="mt-4 whitespace-pre-wrap rounded-card bg-surface-muted px-4 py-3 text-sm leading-6 text-ink">{info}</pre>}
        {downloads.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {downloads.map((item) => (
              <a key={item.name} href={URL.createObjectURL(item.blob)} download={item.name} className={activeClass}>
                Download {item.name}
              </a>
            ))}
          </div>
        )}
        {previewRows.length > 0 && (
          <div className="mt-4 overflow-x-auto rounded-card border border-line">
            <table className="min-w-full text-left text-sm">
              <tbody>
                {previewRows.map((row, r) => (
                  <tr key={r} className={r === 0 ? 'bg-surface-muted font-bold text-ink' : 'text-ink-secondary'}>
                    {Array.from({ length: columnCount }, (_, c) => (
                      <td key={c} className="whitespace-nowrap border-b border-line px-3 py-2">{String(row[c] ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {currentRows.length > 50 && <p className="mt-2 text-sm text-ink-secondary">Showing first 50 of {currentRows.length} rows.</p>}
        {!info && downloads.length === 0 && previewRows.length === 0 && (
          <p className="mt-4 text-sm text-ink-secondary">Your result will appear here.</p>
        )}
      </section>
    </div>
  );
}
