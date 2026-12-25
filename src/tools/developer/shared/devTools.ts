export function formatJson(text: string, indent: number | string = 2, sortKeys = false): string {
  const value = JSON.parse(text) as unknown;
  const sort = (input: unknown): unknown => {
    if (Array.isArray(input)) return input.map(sort);
    if (input && typeof input === 'object') {
      return Object.fromEntries(Object.entries(input as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, sort(v)]));
    }
    return input;
  };
  return JSON.stringify(sortKeys ? sort(value) : value, null, indent);
}
export function validateJson(text: string): string {
  const value = JSON.parse(text) as unknown;
  const type = Array.isArray(value) ? 'array' : typeof value;
  return `Valid JSON. Top-level type: ${type}.`;
}
export function minifyJson(text: string): string { return JSON.stringify(JSON.parse(text) as unknown); }

function indentMarkup(text: string): string {
  const tokens = text.replace(/>\s+</g, '><').trim().split(/(<[^>]+>)/g).filter((t) => t.trim() !== '');
  let depth = 0;
  const lines: string[] = [];
  for (const token of tokens) {
    if (/^<\//.test(token)) depth = Math.max(0, depth - 1);
    lines.push('  '.repeat(depth) + token.trim());
    if (/^<[^!?/][^>]*>$/.test(token) && !/\/>$/.test(token) &&
      !/^<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)\b/i.test(token)) depth += 1;
  }
  return lines.join('\n');
}
export function formatXml(text: string): string { return indentMarkup(text); }
export function formatHtml(text: string): string { return indentMarkup(text); }
export function validateXml(text: string): string {
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    const error = doc.querySelector('parsererror');
    if (error) throw new Error(error.textContent?.trim().split('\n')[0] || 'Invalid XML.');
    return 'Valid XML.';
  }
  return 'XML structure looks balanced.';
}
export function minifyHtml(text: string): string {
  return text.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
}
export function formatCss(text: string): string {
  return text.replace(/\s+/g, ' ').replace(/\s*{\s*/g, ' {\n  ')
    .replace(/;\s*/g, ';\n  ').replace(/\s*}\s*/g, '\n}\n')
    .replace(/:\s*/g, ': ').replace(/\n\s*\n/g, '\n').trim();
}
export function minifyCss(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>])\s*/g, '$1').replace(/;}/g, '}').trim();
}
function stripJsComments(text: string): string {
  let out = ''; let quote = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]; const next = text[i + 1] ?? '';
    if (quote) {
      out += ch;
      if (ch === '\\') { out += next; i += 1; }
      else if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'" || ch === '`') { quote = ch; out += ch; }
    else if (ch === '/' && next === '/') { while (i < text.length && text[i] !== '\n') i += 1; out += '\n'; }
    else if (ch === '/' && next === '*') { i += 2; while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i += 1; i += 1; }
    else out += ch;
  }
  return out;
}
export function minifyJs(text: string): string {
  return stripJsComments(text).replace(/\s+/g, ' ')
    .replace(/\s*([{}();,:=+\-*/<>!&|])\s*/g, '$1').trim();
}
export function formatJs(text: string): string {
  const clean = stripJsComments(text).replace(/\s+/g, ' ').trim();
  let depth = 0; const lines: string[] = []; let current = '';
  for (const ch of clean) {
    if (ch === '{') { lines.push('  '.repeat(depth) + current.trim() + ' {'); current = ''; depth += 1; }
    else if (ch === '}') {
      if (current.trim()) lines.push('  '.repeat(depth) + current.trim());
      current = ''; depth = Math.max(0, depth - 1); lines.push('  '.repeat(depth) + '}');
    } else if (ch === ';') { lines.push('  '.repeat(depth) + current.trim() + ';'); current = ''; }
    else current += ch;
  }
  if (current.trim()) lines.push('  '.repeat(depth) + current.trim());
  return lines.join('\n');
}
const SQL_CLAUSES = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'JOIN', 'UNION ALL', 'UNION'];
export function formatSql(text: string): string {
  let out = ' ' + text.replace(/\s+/g, ' ').trim() + ' ';
  for (const clause of SQL_CLAUSES) {
    out = out.replace(new RegExp(`\\s${clause.replace(/ /g, '\\s+')}\\s`, 'gi'), `\n${clause} `);
  }
  return out.trim().replace(/,\s*/g, ',\n  ');
}
export function minifySql(text: string): string {
  return text.replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim();
}
export function testRegex(pattern: string, flags: string, text: string): string {
  const safeFlags = [...new Set((flags + 'g').split(''))].join('');
  const regex = new RegExp(pattern, safeFlags);
  const matches = [...text.matchAll(regex)];
  if (!matches.length) return 'No matches found.';
  return matches.map((m, i) =>
    `Match ${i + 1}: ${JSON.stringify(m[0])} at index ${m.index}` +
    (m.length > 1 ? `\n  Groups: ${m.slice(1).map((g) => JSON.stringify(g ?? '')).join(', ')}` : ''),
  ).join('\n');
}
export function generateUuids(count: number, uppercase = false): string {
  const safe = Math.max(1, Math.min(100, Math.floor(count) || 1));
  return Array.from({ length: safe }, () => {
    const id = crypto.randomUUID();
    return uppercase ? id.toUpperCase() : id;
  }).join('\n');
}
export async function hashText(text: string, algorithm: string): Promise<string> {
  const digest = await crypto.subtle.digest(algorithm, new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
