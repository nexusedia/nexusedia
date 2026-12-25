export function removeExtraSpaces(text: string): string {
  return text
    .split(/\r\n|\r|\n/)
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function removeDuplicateLines(text: string): string {
  const seen = new Set<string>();
  return text.split(/\r\n|\r|\n/).filter((line) => {
    const key = line.trim();
    if (!key) return true;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).join('\n');
}

export function removeEmptyLines(text: string): string {
  return text.split(/\r\n|\r|\n/).filter((line) => line.trim() !== '').join('\n');
}

export type SortMode = 'az' | 'za' | 'shortest' | 'longest' | 'reverse';

export function sortTextLines(text: string, mode: SortMode = 'az'): string {
  const lines = text.split(/\r\n|\r|\n/).filter((line) => line.trim() !== '');
  const sorted = [...lines];
  if (mode === 'az') sorted.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  if (mode === 'za') sorted.sort((a, b) => b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' }));
  if (mode === 'shortest') sorted.sort((a, b) => a.length - b.length);
  if (mode === 'longest') sorted.sort((a, b) => b.length - a.length);
  if (mode === 'reverse') sorted.reverse();
  return sorted.join('\n');
}

export function reverseText(text: string): string {
  return [...text].reverse().join('');
}

export function reverseWords(text: string): string {
  return text.split(/\r\n|\r|\n/).map((line) =>
    line.trim() === '' ? line : line.trim().split(/\s+/).reverse().join(' '),
  ).join('\n');
}

export function formatText(text: string): string {
  const cleaned = removeExtraSpaces(text);
  return cleaned
    .replace(/\s+([,.!?;:])/g, '$1')
    .replace(/([.!?])([^\s.!?])/g, '$1 $2')
    .replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, (match) => match.toUpperCase());
}

export function cleanText(text: string): string {
  const withoutHidden = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200D\uFEFF]/g, '');
  return removeEmptyLines(removeExtraSpaces(withoutHidden));
}
