export type ToolStatus = 'available' | 'planned' | 'blocked';
export type RunType = 'B' | 'C' | 'S';

export type CategorySlug =
  | 'text'
  | 'pdf'
  | 'ocr'
  | 'document'
  | 'spreadsheet'
  | 'image'
  | 'powerpoint'
  | 'archive'
  | 'media'
  | 'developer'
  | 'utilities';

export interface ToolDefinition {
  /** Permanent catalog number, 1-175. Never changes. */
  number: number;
  /** Unique slug, also the URL: /tools/<id> */
  id: string;
  name: string;
  category: CategorySlug;
  shortDescription: string;
  longDescription: string;
  inputTypes: string[];
  outputTypes: string[];
  status: ToolStatus;
  runType: RunType;
  keywords: string[];
  relatedToolIds: string[];
}
