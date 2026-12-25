import { decodeHtmlEntities } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(decodeHtmlEntities('&lt;p&gt;Tom &amp; Jerry&lt;/p&gt;'), '<p>Tom & Jerry</p>', 'basic');

console.log('html-entity-decoder tests passed.');
