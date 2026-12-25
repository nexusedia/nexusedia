export function generatePassword(length: number, lower: boolean, upper: boolean, digits: boolean, symbols: boolean): string {
  let pool = '';
  if (lower) pool += 'abcdefghijkmnopqrstuvwxyz';
  if (upper) pool += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  if (digits) pool += '23456789';
  if (symbols) pool += '!@#$%^&*()-_=+[]{}<>?';
  if (!pool) pool = 'abcdefghijkmnopqrstuvwxyz';
  const safe = Math.max(4, Math.min(128, Math.floor(length) || 16));
  const values = new Uint32Array(safe);
  crypto.getRandomValues(values);
  return [...values].map((v) => pool[v % pool.length]).join('');
}
export function passwordStrength(password: string): string {
  let score = 0;
  if (password.length >= 12) score += 1;
  if (password.length >= 16) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return ['Very weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very strong'][score];
}
export function percentOf(percent: number, value: number): number { return (percent / 100) * value; }
export function percentRatio(part: number, whole: number): number { return whole === 0 ? NaN : (part / whole) * 100; }
export function percentChange(from: number, to: number): number { return from === 0 ? NaN : ((to - from) / Math.abs(from)) * 100; }

export const UNIT_CATEGORIES: Record<string, Record<string, number>> = {
  Length: { Meters: 1, Kilometers: 1000, Centimeters: 0.01, Millimeters: 0.001, Miles: 1609.344, Yards: 0.9144, Feet: 0.3048, Inches: 0.0254 },
  Weight: { Kilograms: 1, Grams: 0.001, Milligrams: 0.000001, Pounds: 0.45359237, Ounces: 0.028349523125, Tonnes: 1000 },
  Volume: { Liters: 1, Milliliters: 0.001, 'Cubic meters': 1000, Gallons: 3.785411784, Cups: 0.2365882365 },
  Speed: { 'Meters per second': 1, 'Kilometers per hour': 1 / 3.6, 'Miles per hour': 0.44704, Knots: 0.514444 },
  Data: { Bytes: 1, Kilobytes: 1000, Megabytes: 1000000, Gigabytes: 1000000000, Terabytes: 1000000000000, Kibibytes: 1024, Mebibytes: 1048576, Gibibytes: 1073741824 },
  Time: { Seconds: 1, Minutes: 60, Hours: 3600, Days: 86400, Weeks: 604800 },
};
export function convertUnit(value: number, category: string, from: string, to: string): number {
  if (category === 'Temperature') {
    const celsius = from === 'Celsius' ? value : from === 'Fahrenheit' ? (value - 32) * 5 / 9 : value - 273.15;
    return to === 'Celsius' ? celsius : to === 'Fahrenheit' ? celsius * 9 / 5 + 32 : celsius + 273.15;
  }
  const units = UNIT_CATEGORIES[category];
  return (value * units[from]) / units[to];
}
