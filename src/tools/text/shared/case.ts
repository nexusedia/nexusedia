export type CaseMode = 'upper' | 'lower' | 'title' | 'sentence' | 'alternating' | 'inverse';

export const CASE_MODES: { id: CaseMode; label: string }[] = [
  { id: 'upper', label: 'UPPERCASE' },
  { id: 'lower', label: 'lowercase' },
  { id: 'title', label: 'Title Case' },
  { id: 'sentence', label: 'Sentence case' },
  { id: 'alternating', label: 'aLtErNaTiNg' },
  { id: 'inverse', label: 'iNVERSE cASE' },
];

/** Converts text case. Pure, deterministic, and safe for any Unicode text. */
export function convertCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'title':
      return text
        .toLowerCase()
        .replace(/[\p{L}\p{N}]+(?:'[\p{L}]+)?/gu, (word) => word.charAt(0).toUpperCase() + word.slice(1));
    case 'sentence':
      return text
        .toLowerCase()
        .replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, (match) => match.toUpperCase());
    case 'alternating': {
      let upper = true;
      return [...text].map((ch) => {
        if (!/\p{L}/u.test(ch)) return ch;
        upper = !upper;
        return upper ? ch.toUpperCase() : ch.toLowerCase();
      }).join('');
    }
    case 'inverse':
      return [...text].map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase())).join('');
  }
}
