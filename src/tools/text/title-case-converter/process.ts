import { convertCase } from '../shared/case';

export function convertToTitleCase(text: string): string {
  return convertCase(text, 'title');
}
