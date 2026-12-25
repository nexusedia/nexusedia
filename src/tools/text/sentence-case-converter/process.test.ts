import { convertToSentenceCase } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

assertEqual(convertToSentenceCase('HELLO WORLD. THIS IS NEXUSEdIA!'), 'Hello world. This is nexusedia!', 'basic');

console.log('sentence-case-converter tests passed.');
