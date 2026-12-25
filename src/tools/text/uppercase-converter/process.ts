import { convertCase } from '../shared/case';

export function convertToUppercase(text: string): string {
  return convertCase(text, 'upper');
}
