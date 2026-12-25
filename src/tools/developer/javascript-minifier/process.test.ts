import { minifyJs } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(minifyJs('const a = 1; // note'), 'const a=1;', 'basic');

console.log('javascript-minifier tests passed.');
