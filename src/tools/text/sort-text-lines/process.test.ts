import { sortTextLines } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(sortTextLines('banana\napple\ncherry'), 'apple\nbanana\ncherry', 'az');

console.log('sort-text-lines tests passed.');
