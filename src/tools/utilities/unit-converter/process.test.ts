import { convertUnit } from './process';

if (Math.abs(convertUnit(1, 'Length', 'Kilometers', 'Meters') - 1000) > 0.001) throw new Error('km');
if (convertUnit(100, 'Temperature', 'Celsius', 'Fahrenheit') !== 212) throw new Error('temp');

console.log('unit-converter tests passed.');
