import { binaryToText } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(binaryToText('01001000 01101001'), 'Hi', 'basic');

console.log('binary-to-text tests passed.');
