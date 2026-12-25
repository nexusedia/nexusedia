import { removeDuplicateRows, rowsToCsv } from './process';

if (rowsToCsv([['a', 'b'], ['x,y', 2]]) !== 'a,b\n"x,y",2') throw new Error('csv');
if (removeDuplicateRows([['a'], ['a'], ['b']]).length !== 2) throw new Error('dupes');

console.log('spreadsheet tool tests passed.');
