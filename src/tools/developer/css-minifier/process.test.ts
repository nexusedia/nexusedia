import { minifyCss } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(minifyCss('a { color: red; }'), 'a{color:red}', 'basic');

console.log('css-minifier tests passed.');
