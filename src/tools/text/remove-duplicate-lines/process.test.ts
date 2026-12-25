import { removeDuplicateLines } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(removeDuplicateLines('a\nb\na'), 'a\nb', 'basic');

console.log('remove-duplicate-lines tests passed.');
