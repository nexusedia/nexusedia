import { validateJson } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(validateJson('{"a":1}'), 'Valid JSON. Top-level type: object.', 'basic');

console.log('json-validator tests passed.');
