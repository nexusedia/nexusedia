import { encodeHtmlEntities } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(encodeHtmlEntities('<p>Tom & Jerry</p>'), '&lt;p&gt;Tom &amp; Jerry&lt;/p&gt;', 'basic');

console.log('html-entity-encoder tests passed.');
