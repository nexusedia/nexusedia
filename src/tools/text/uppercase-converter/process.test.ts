import { convertToUppercase } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

assertEqual(convertToUppercase('Hello World'), 'HELLO WORLD', 'basic');

console.log('uppercase-converter tests passed.');
