import { trimText } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(trimText('  hello  \n  world  '), 'hello\nworld', 'basic');

console.log('text-trimmer tests passed.');
