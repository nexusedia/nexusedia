export type Row = (string | number | boolean | null)[];

export function rowsToCsv(rows: Row[], delimiter = ','): string {
  return rows.map((row) => row.map((cell) => {
    const value = cell === null || cell === undefined ? '' : String(cell);
    return /[",\n]/.test(value) || value.includes(delimiter)
      ? '"' + value.replace(/"/g, '""') + '"' : value;
  }).join(delimiter)).join('\n');
}
export function removeDuplicateRows(rows: Row[]): Row[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = JSON.stringify(row.map((c) => String(c ?? '').trim()));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
export function extractColumns(rows: Row[], indexes: number[]): Row[] {
  return rows.map((row) => indexes.map((i) => row[i] ?? null));
}
export function jsonToRows(data: unknown): Row[] {
  if (!Array.isArray(data)) throw new Error('JSON must be an array of objects or arrays.');
  if (data.length === 0) return [];
  if (Array.isArray(data[0])) return data as Row[];
  const headers: string[] = [];
  for (const item of data) {
    if (item && typeof item === 'object') {
      for (const key of Object.keys(item as Record<string, unknown>)) {
        if (!headers.includes(key)) headers.push(key);
      }
    }
  }
  return [headers, ...data.map((item) => headers.map((h) => {
    const value = (item as Record<string, unknown>)?.[h];
    return value === undefined || value === null ? null
      : typeof value === 'object' ? JSON.stringify(value) : value as string | number | boolean;
  }))];
}
export function rowsToJson(rows: Row[]): string {
  if (rows.length === 0) return '[]';
  const headers = rows[0].map((h, i) => String(h ?? `column_${i + 1}`));
  const objects = rows.slice(1).map((row) =>
    Object.fromEntries(headers.map((h, i) => [h, row[i] ?? null])));
  return JSON.stringify(objects, null, 2);
}
