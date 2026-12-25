import { decodeBase64 } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(decodeBase64('TmV4dXNlZGlh'), 'Nexusedia', 'basic');

console.log('base64-decoder tests passed.');
