import { countWords } from './process';

function assertEqual(actual: number, expected: number, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

// Empty input
assertEqual(countWords('').words, 0, 'empty words');
assertEqual(countWords('   ').characters, 0, 'blank characters');

// Basic English
const basic = countWords('Hello world. This is Nexusedia!');
assertEqual(basic.words, 5, 'basic words');
assertEqual(basic.sentences, 2, 'basic sentences');

// Paragraphs and lines
const multi = countWords('First line\nSecond line\n\nNew paragraph.');
assertEqual(multi.lines, 4, 'lines');
assertEqual(multi.paragraphs, 2, 'paragraphs');

// Urdu text with Urdu full stop
const urdu = countWords('یہ ایک ٹیسٹ ہے۔ دوسرا جملہ یہ ہے۔');
assertEqual(urdu.words, 8, 'urdu words');
assertEqual(urdu.sentences, 2, 'urdu sentences');

// Emoji count as characters, not broken halves
const emoji = countWords('Hello 👋 world');
assertEqual(emoji.words, 3, 'emoji words');
assertEqual(emoji.characters, 13, 'emoji characters');

console.log('Word Counter tests passed.');
