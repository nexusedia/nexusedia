import { convertToTitleCase } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

assertEqual(convertToTitleCase('hello world from nexusedia'), 'Hello World From Nexusedia', 'basic');

console.log('title-case-converter tests passed.');
