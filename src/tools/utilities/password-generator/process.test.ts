import { generatePassword } from './process';

const p = generatePassword(16, true, true, true, true);
if (p.length !== 16) throw new Error('length');

console.log('password-generator tests passed.');
