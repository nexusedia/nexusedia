import { repeatText } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(repeatText('Hi', 3, ' '), 'Hi Hi Hi', 'basic');

console.log('text-repeater tests passed.');
