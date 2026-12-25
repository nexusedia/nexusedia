import { cleanText } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(cleanText('  hello   world  \n\n'), 'hello world', 'basic');

console.log('text-cleaner tests passed.');
