import { formatJson } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(formatJson('{"b":1,"a":2}', 2, true), '{\n  "a": 2,\n  "b": 1\n}', 'basic');

console.log('json-formatter tests passed.');
