import { reverseText } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(reverseText('abc'), 'cba', 'basic');

console.log('reverse-text tests passed.');
