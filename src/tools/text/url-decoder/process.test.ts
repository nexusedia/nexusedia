import { decodeUrl } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(decodeUrl('hello%20world'), 'hello world', 'basic');

console.log('url-decoder tests passed.');
