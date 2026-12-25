import { percentOf } from './process';

if (percentOf(10, 200) !== 20) throw new Error('percent');

console.log('percentage-calculator tests passed.');
