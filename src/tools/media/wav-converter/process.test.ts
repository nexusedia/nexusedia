import { browserMediaProcessing } from './process';

if (!browserMediaProcessing) throw new Error('browser processing');

console.log('media tool tests passed.');
