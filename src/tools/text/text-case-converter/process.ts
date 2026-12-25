import { convertCase, type CaseMode } from '../shared/case';

export type { CaseMode };

export function convertTextCase(text: string, mode: CaseMode): string {
  return convertCase(text, mode);
}
