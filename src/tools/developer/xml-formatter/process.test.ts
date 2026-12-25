import { formatXml } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

if (!formatXml('<a><b>x</b></a>').includes('\n')) throw new Error('indent');

console.log('xml-formatter tests passed.');
