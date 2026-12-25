import { browserDocumentProcessing } from './process';

if (!browserDocumentProcessing) throw new Error('browser processing');

console.log('document tool tests passed.');
