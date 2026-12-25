import { convertCase } from '../shared/case';

export function convertToSentenceCase(text: string): string {
  return convertCase(text, 'sentence');
}
