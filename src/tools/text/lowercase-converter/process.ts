import { convertCase } from '../shared/case';

export function convertToLowercase(text: string): string {
  return convertCase(text, 'lower');
}
