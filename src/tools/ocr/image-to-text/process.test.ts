import { browserOcrProcessing } from './process';

if (!browserOcrProcessing) throw new Error('browser OCR');

console.log('ocr tool tests passed.');
