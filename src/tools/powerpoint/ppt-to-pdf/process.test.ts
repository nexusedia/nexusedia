import { browserProcessing } from './process';

if (!browserProcessing) throw new Error('browser processing');

console.log('tool tests passed.');
