import { slugToText } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(slugToText('hello-world'), 'Hello world', 'basic');

console.log('slug-to-text tests passed.');
