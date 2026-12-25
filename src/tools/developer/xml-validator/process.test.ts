import { validateXml } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

const result = validateXml('<a>x</a>');
if (!result.includes('XML')) throw new Error(`basic: unexpected result ${JSON.stringify(result)}`);

console.log('xml-validator tests passed.');
