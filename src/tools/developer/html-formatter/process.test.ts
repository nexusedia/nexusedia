import { formatHtml } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

if (!formatHtml('<div><p>x</p></div>').includes('\n')) throw new Error('indent');

console.log('html-formatter tests passed.');
