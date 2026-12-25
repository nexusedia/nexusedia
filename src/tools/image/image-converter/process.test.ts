import { detectImageFormat, formatBytes } from './process';

if (detectImageFormat(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])) !== 'JPEG') throw new Error('jpeg');
if (detectImageFormat(new Uint8Array([0x89, 0x50, 0x4e, 0x47])) !== 'PNG') throw new Error('png');
if (formatBytes(2048) !== '2.0 KB') throw new Error('bytes');

console.log('image tool tests passed.');
