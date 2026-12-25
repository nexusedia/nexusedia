import { bookletOrder, parsePageRange } from './process';

if (parsePageRange('1-3,5', 10).join(',') !== '1,2,3,5') throw new Error('range');
if (bookletOrder(8).join(',') !== '8,1,2,7,6,3,4,5') throw new Error('booklet');

console.log('pdf tool tests passed.');
