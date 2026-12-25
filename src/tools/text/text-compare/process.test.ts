import { textsAreIdentical } from './process';

if (!textsAreIdentical('same', 'same')) throw new Error('identical');
if (textsAreIdentical('same', 'different')) throw new Error('different');

console.log('text-compare tests passed.');
