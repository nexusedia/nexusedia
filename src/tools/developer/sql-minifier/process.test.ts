import { minifySql } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

assertEqual(minifySql('SELECT  id\nFROM users'), 'SELECT id FROM users', 'basic');

console.log('sql-minifier tests passed.');
