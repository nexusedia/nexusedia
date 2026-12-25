import { removeEmptyLines } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(removeEmptyLines('a\n\n b \n'), 'a\n b ', 'basic');

console.log('remove-empty-lines tests passed.');
