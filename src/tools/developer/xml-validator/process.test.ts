import { validateXml } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(validateXml('<a>x</a>'), 'Valid XML.', 'basic');

console.log('xml-validator tests passed.');
