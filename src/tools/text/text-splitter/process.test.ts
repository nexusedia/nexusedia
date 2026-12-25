import { splitText } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(splitText('a,b,c', ',').join('|'), 'a|b|c', 'basic');

console.log('text-splitter tests passed.');
