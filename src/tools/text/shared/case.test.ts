import { convertCase } from './case';

function assertEqual(actual: string, expected: string, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

assertEqual(convertCase('', 'upper'), '', 'empty');
assertEqual(convertCase('Hello World!', 'upper'), 'HELLO WORLD!', 'upper');
assertEqual(convertCase('Hello World!', 'lower'), 'hello world!', 'lower');
assertEqual(convertCase("don't stop BELIEVING", 'title'), "Don't Stop Believing", 'title');
assertEqual(convertCase('well-known fact', 'title'), 'Well-Known Fact', 'title hyphen');
assertEqual(
  convertCase('HELLO WORLD. THIS IS A TEST! i agree', 'sentence'),
  'Hello world. This is a test! I agree',
  'sentence',
);
assertEqual(convertCase('hello', 'alternating'), 'hElLo', 'alternating');
assertEqual(convertCase('Hello World', 'inverse'), 'hELLO wORLD', 'inverse');
assertEqual(convertCase('123 !?', 'upper'), '123 !?', 'symbols unchanged');

console.log('Case converter tests passed.');
