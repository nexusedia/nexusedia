import { joinLines } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(joinLines('a\nb\nc', ', '), 'a, b, c', 'basic');

console.log('text-joiner tests passed.');
