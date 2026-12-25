import { minifyHtml } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(minifyHtml('<div>  <p>x</p>  </div>'), '<div><p>x</p></div>', 'basic');

console.log('html-minifier tests passed.');
