import { generateLorem } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

const out = generateLorem(2, 2, 7);
if (out.split('\n\n').length !== 2) throw new Error('paragraphs');

console.log('lorem-ipsum-generator tests passed.');
