import { formatCss } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

if (!formatCss('a{color:red}').includes('\n')) throw new Error('indent');

console.log('css-formatter tests passed.');
