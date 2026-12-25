import { removeExtraSpaces } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(removeExtraSpaces('  hello   world  '), 'hello world', 'basic');

console.log('remove-extra-spaces tests passed.');
