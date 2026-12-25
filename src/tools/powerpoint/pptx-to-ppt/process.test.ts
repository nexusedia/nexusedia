import { browserPresentationProcessing } from './process';

if (!browserPresentationProcessing) throw new Error('browser processing');

console.log('legacy powerpoint tool tests passed.');
