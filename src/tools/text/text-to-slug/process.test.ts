import { textToSlug } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(textToSlug('Hello World! Nexusedia Tools'), 'hello-world-nexusedia-tools', 'basic');

console.log('text-to-slug tests passed.');
