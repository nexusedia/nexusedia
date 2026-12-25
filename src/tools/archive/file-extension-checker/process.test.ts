import { browserArchiveProcessing } from './process';

if (!browserArchiveProcessing) throw new Error('browser processing');

console.log('archive tool tests passed.');
