import { formatText } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(formatText('hello   world .this is nexusedia'), 'Hello world. This is nexusedia', 'basic');

console.log('text-formatter tests passed.');
