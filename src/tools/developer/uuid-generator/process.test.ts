import { generateUuids } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

const ids = generateUuids(2).split('\n');
if (ids.length !== 2 || ids[0].length !== 36) throw new Error('uuid');

console.log('uuid-generator tests passed.');
