export function textToSlug(text: string): string {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
export function slugToText(text: string): string {
  return text.trim().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ')
    .replace(/(^\p{L}|[.!?]\s+\p{L})/gu, (m) => m.toUpperCase());
}
export function trimText(text: string): string {
  return text.split(/\r\n|\r|\n/).map((l) => l.trim()).join('\n').trim();
}
export function encodeUrl(text: string): string { return encodeURIComponent(text); }
export function decodeUrl(text: string): string { return decodeURIComponent(text.trim()); }
export function encodeHtmlEntities(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
export function decodeHtmlEntities(text: string): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (whole, body: string) => {
    if (body.startsWith('#x')) return String.fromCodePoint(parseInt(body.slice(2), 16));
    if (body.startsWith('#')) return String.fromCodePoint(parseInt(body.slice(1), 10));
    return named[body.toLowerCase()] ?? whole;
  });
}
export function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary);
}
export function decodeBase64(text: string): string {
  const binary = atob(text.trim().replace(/\s+/g, ''));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
export function textToBinary(text: string): string {
  return [...new TextEncoder().encode(text)].map((b) => b.toString(2).padStart(8, '0')).join(' ');
}
export function binaryToText(text: string): string {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  if (parts.some((p) => !/^[01]{1,8}$/.test(p))) throw new Error('Enter binary groups of 0 and 1, separated by spaces.');
  return new TextDecoder().decode(Uint8Array.from(parts.map((p) => parseInt(p, 2))));
}
export function findAndReplace(text: string, find: string, replace: string, caseSensitive: boolean, wholeWord: boolean): { output: string; count: number } {
  if (!find) return { output: text, count: 0 };
  const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = wholeWord ? `\\b${escaped}\\b` : escaped;
  const regex = new RegExp(pattern, caseSensitive ? 'g' : 'gi');
  const count = (text.match(regex) ?? []).length;
  return { output: text.replace(regex, replace), count };
}
export function duplicateWords(text: string): { word: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const raw of text.toLowerCase().match(/[\p{L}\p{N}']+/gu) ?? []) {
    counts.set(raw, (counts.get(raw) ?? 0) + 1);
  }
  return [...counts.entries()].filter(([, c]) => c > 1)
    .map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count || a.word.localeCompare(b.word));
}
export function splitText(text: string, delimiter: string): string[] {
  if (!delimiter) return [text];
  return text.split(delimiter);
}
export function joinLines(text: string, delimiter: string): string {
  return text.split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean).join(delimiter);
}
export function repeatText(text: string, times: number, separator: string): string {
  const safe = Math.max(0, Math.min(1000, Math.floor(times) || 0));
  return Array.from({ length: safe }, () => text).join(separator);
}
const MORSE: Record<string, string> = {
  a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---',
  k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-',
  u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
  '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '!': '-.-.--', "'": '.----.', '/': '-..-.',
};
export function textToMorse(text: string): string {
  return text.toLowerCase().split(/\s+/).filter(Boolean)
    .map((word) => [...word].map((ch) => MORSE[ch] ?? '').filter(Boolean).join(' '))
    .filter(Boolean).join(' / ');
}
export function morseToText(text: string): string {
  const reverse = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));
  return text.trim().split(/\s*\/\s*/).map((word) =>
    word.split(/\s+/).filter(Boolean).map((code) => reverse[code] ?? '').join(''),
  ).join(' ');
}
const LOREM_WORDS = ('lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur').split(' ');
export function generateLorem(paragraphs: number, sentencesPerParagraph: number, seed = 42): string {
  let state = seed >>> 0;
  const next = () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; };
  const sentence = () => {
    const length = 6 + Math.floor(next() * 9);
    const words = Array.from({ length }, () => LOREM_WORDS[Math.floor(next() * LOREM_WORDS.length)]);
    return words.join(' ').replace(/^\w/, (c) => c.toUpperCase()) + '.';
  };
  const safeP = Math.max(1, Math.min(50, Math.floor(paragraphs) || 1));
  const safeS = Math.max(1, Math.min(20, Math.floor(sentencesPerParagraph) || 1));
  return Array.from({ length: safeP }, () =>
    Array.from({ length: safeS }, sentence).join(' ')).join('\n\n');
}
