import { findAndReplace } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

const r = findAndReplace('cat and Cat', 'cat', 'dog', false, true);
assertEqual(r.output, 'dog and dog', 'basic');
if (r.count !== 2) throw new Error('count');

console.log('find-and-replace tests passed.');
