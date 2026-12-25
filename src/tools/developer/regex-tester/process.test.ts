import { testRegex } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

if (!testRegex('\\d+', 'g', 'a12 b3').includes('Match 1')) throw new Error('matches');

console.log('regex-tester tests passed.');
