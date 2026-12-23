import { countCharacters } from './process';

function assertEqual(actual: number, expected: number, label: string) {
  if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
}

assertEqual(countCharacters(''), 0, 'empty');
assertEqual(countCharacters('Hello world'), 11, 'basic');

console.log('CharacterCounter tests passed.');
