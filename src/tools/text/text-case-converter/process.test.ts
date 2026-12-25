import { convertTextCase } from './process';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

assertEqual(convertTextCase('hello world', 'upper'), 'HELLO WORLD', 'upper');
assertEqual(convertTextCase('HELLO WORLD', 'lower'), 'hello world', 'lower');

console.log('text-case-converter tests passed.');
