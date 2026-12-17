import { tools } from './index';
import type { CategorySlug } from './types';

export interface Category {
  slug: CategorySlug;
  name: string;
  description: string;
  /** Lucide icon name (ISC license), rendered as inline SVG in cards. */
  icon: string;
  /** Computed from the registry, never hard-coded. */
  toolCount: number;
}

const definitions: Omit<Category, 'toolCount'>[] = [
  { slug: 'text', name: 'Text Tools', description: 'Count, convert, clean, and format text.', icon: 'type' },
  { slug: 'pdf', name: 'PDF Tools', description: 'Merge, split, convert, and organize PDF files.', icon: 'file-text' },
  { slug: 'ocr', name: 'OCR Tools', description: 'Extract text from images and scanned documents.', icon: 'scan-text' },
  { slug: 'document', name: 'Document Tools', description: 'Convert and inspect Word and document files.', icon: 'file' },
  { slug: 'spreadsheet', name: 'Spreadsheet Tools', description: 'Convert, view, and clean Excel and CSV files.', icon: 'table' },
  { slug: 'image', name: 'Image Tools', description: 'Compress, resize, crop, and convert images.', icon: 'image' },
  { slug: 'powerpoint', name: 'PowerPoint Tools', description: 'Create and inspect presentation files.', icon: 'presentation' },
  { slug: 'archive', name: 'Archive Tools', description: 'Create, extract, and check archive files.', icon: 'archive' },
  { slug: 'media', name: 'Media Tools', description: 'Convert and edit audio and video files.', icon: 'clapperboard' },
  { slug: 'developer', name: 'Developer Tools', description: 'Format, validate, and generate developer data.', icon: 'code' },
  { slug: 'utilities', name: 'Utilities', description: 'QR codes, passwords, calculators, and converters.', icon: 'wrench' },
];

export const categories: Category[] = definitions.map((category) => ({
  ...category,
  toolCount: tools.filter((tool) => tool.category === category.slug).length,
}));

export function getCategory(slug: string): Category | undefined {
  return categories.find((category) => category.slug === slug);
}
