import { encodeUrl } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(encodeUrl('hello world&tools'), 'hello%20world%26tools', 'basic');

console.log('url-encoder tests passed.');
