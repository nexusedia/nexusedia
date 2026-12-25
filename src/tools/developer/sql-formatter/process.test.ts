import { formatSql } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

if (!formatSql('select id from users where id=1').includes('\nFROM')) throw new Error('clauses');

console.log('sql-formatter tests passed.');
