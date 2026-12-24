import { countLines } from './process';

function assertEqual(actual: number, expected: number, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

assertEqual(countLines(''), 0, 'empty');
assertEqual(countLines('One\nTwo\nThree'), 3, 'basic');

console.log('LineCounter tests passed.');
