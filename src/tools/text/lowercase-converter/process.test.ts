import { convertToLowercase } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

assertEqual(convertToLowercase('Hello World'), 'hello world', 'basic');

console.log('lowercase-converter tests passed.');
