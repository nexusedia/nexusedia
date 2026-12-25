import { encodeBase64 } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(encodeBase64('Nexusedia'), 'TmV4dXNlZGlh', 'basic');

console.log('base64-encoder tests passed.');
