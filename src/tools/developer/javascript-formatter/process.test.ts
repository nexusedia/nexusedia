import { formatJs } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

if (!formatJs('const a=1;const b=2;').includes('\n')) throw new Error('lines');

console.log('javascript-formatter tests passed.');
