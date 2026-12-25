import { hashText } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

const hash = await hashText('Nexusedia', 'SHA-256');
if (hash.length !== 64) throw new Error('hash length');

console.log('hash-generator tests passed.');
