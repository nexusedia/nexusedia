import { reverseWords } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(reverseWords('one two three'), 'three two one', 'basic');

console.log('reverse-words tests passed.');
