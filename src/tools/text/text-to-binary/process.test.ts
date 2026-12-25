import { textToBinary } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(textToBinary('Hi'), '01001000 01101001', 'basic');

console.log('text-to-binary tests passed.');
