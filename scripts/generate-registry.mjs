// Generates the 175 registry files from the approved catalog data below.
// Source of truth: docs/tool-catalog.md (numbered 1-175). Run once after cloning:
//   node scripts/generate-registry.mjs
// Adding a tool later needs only: create one registry file, add it to the index.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// category slug runType — exactly as approved in docs/tool-catalog.md
const CATALOG = `
text word-counter B
text character-counter B
text sentence-counter B
text paragraph-counter B
text line-counter B
text letter-counter B
text text-case-converter B
text uppercase-converter B
text lowercase-converter B
text title-case-converter B
text sentence-case-converter B
text remove-extra-spaces B
text remove-duplicate-lines B
text remove-empty-lines B
text sort-text-lines B
text reverse-text B
text reverse-words B
text text-formatter B
text text-cleaner B
text text-to-slug B
text slug-to-text B
text find-and-replace B
text text-compare B
text duplicate-word-finder B
text text-splitter B
text text-joiner B
text text-repeater B
text text-trimmer B
text url-encoder B
text url-decoder B
text html-entity-encoder B
text html-entity-decoder B
text base64-encoder B
text base64-decoder B
text binary-to-text B
text text-to-binary B
text morse-code-converter B
text lorem-ipsum-generator B
pdf pdf-merger B
pdf pdf-splitter B
pdf pdf-to-jpg B
pdf pdf-to-png B
pdf jpg-to-pdf B
pdf png-to-pdf B
pdf pdf-reader B
pdf pdf-page-organizer B
pdf pdf-rotate B
pdf pdf-crop B
pdf pdf-delete-pages B
pdf pdf-extract-pages B
pdf pdf-add-pages B
pdf pdf-watermark B
pdf pdf-page-number B
pdf pdf-sign B
pdf pdf-metadata-editor B
pdf pdf-header-footer B
pdf pdf-booklet-maker B
pdf pdf-form-filler B
pdf pdf-compressor C
pdf pdf-protect C
pdf pdf-unlock C
pdf pdf-compare C
pdf pdf-flatten C
pdf pdf-grayscale C
ocr image-to-text C
ocr pdf-to-text C
ocr scanned-pdf-ocr C
ocr urdu-ocr C
ocr arabic-ocr C
ocr hindi-ocr C
ocr multi-page-ocr C
ocr ocr-to-word C
ocr ocr-to-searchable-pdf C
ocr ocr-text-export C
document docx-to-txt B
document docx-to-html B
document docx-to-markdown B
document txt-to-docx B
document html-to-docx B
document markdown-to-docx B
document document-page-counter B
document document-word-counter B
document document-metadata-viewer B
document document-viewer B
document document-merger C
document document-splitter C
document doc-to-docx S
document docx-to-doc S
document docx-to-pdf S
document rtf-to-docx S
document docx-to-rtf S
document odt-to-docx S
document docx-to-odt S
spreadsheet excel-to-csv B
spreadsheet csv-to-excel B
spreadsheet csv-to-json B
spreadsheet json-to-csv B
spreadsheet excel-merger B
spreadsheet excel-splitter B
spreadsheet excel-viewer B
spreadsheet csv-viewer B
spreadsheet csv-formatter B
spreadsheet csv-column-extractor B
spreadsheet duplicate-row-remover B
spreadsheet excel-sheet-name-checker B
spreadsheet excel-to-pdf S
image image-compressor B
image image-resizer B
image image-cropper B
image image-rotator B
image image-flipper B
image image-converter B
image jpg-to-png B
image png-to-jpg B
image jpg-to-webp B
image webp-to-jpg B
image png-to-webp B
image webp-to-png B
image image-to-pdf B
image image-border-maker B
image image-watermark B
image image-metadata-viewer B
image image-metadata-remover B
image image-color-picker B
image image-pixel-counter B
image image-dimension-checker B
image image-base64-converter B
image svg-to-png B
image png-to-ico B
image image-format-detector B
powerpoint images-to-pptx B
powerpoint ppt-metadata-viewer B
powerpoint ppt-viewer C
powerpoint pptx-to-images C
powerpoint ppt-to-pptx S
powerpoint pptx-to-ppt S
powerpoint ppt-to-pdf S
archive zip-creator B
archive zip-extractor B
archive file-compressor B
archive file-extension-checker B
archive file-mime-type-checker B
archive file-size-converter B
archive 7z-extractor C
media mp3-converter C
media wav-converter C
media audio-compressor C
media audio-cutter C
media audio-merger C
media mp4-converter C
media video-compressor C
media video-to-mp3 C
media video-cutter C
media video-merger C
media video-resizer C
developer json-formatter B
developer json-validator B
developer xml-formatter B
developer xml-validator B
developer html-formatter B
developer html-minifier B
developer css-formatter B
developer css-minifier B
developer javascript-formatter B
developer javascript-minifier B
developer sql-formatter B
developer sql-minifier B
developer regex-tester B
developer uuid-generator B
developer hash-generator B
utilities qr-code-generator B
utilities barcode-generator B
utilities password-generator B
utilities percentage-calculator B
utilities unit-converter B
`.trim().split('\n').map((line) => {
  const [category, slug, runType] = line.split(' ');
  return { category, slug, runType };
});

const ACRONYMS = { pdf: 'PDF', docx: 'DOCX', doc: 'DOC', ocr: 'OCR', json: 'JSON', csv: 'CSV', html: 'HTML', xml: 'XML', css: 'CSS', sql: 'SQL', url: 'URL', jpg: 'JPG', png: 'PNG', svg: 'SVG', ico: 'ICO', qr: 'QR', uuid: 'UUID', ppt: 'PPT', pptx: 'PPTX', rtf: 'RTF', odt: 'ODT', txt: 'TXT', mp3: 'MP3', mp4: 'MP4', wav: 'WAV', webp: 'WebP', base64: 'Base64', '7z': '7z', zip: 'ZIP' };
const CATEGORY_LABEL = { text: 'text', pdf: 'PDF', ocr: 'OCR', document: 'document', spreadsheet: 'spreadsheet', image: 'image', powerpoint: 'PowerPoint', archive: 'archive', media: 'media', developer: 'developer', utilities: 'utility' };

function displayName(slug) {
  return slug.split('-').map((w, i) => {
    if (i > 0 && (w === 'to' || w === 'and')) return w;
    return ACRONYMS[w] ?? (w[0].toUpperCase() + w.slice(1));
  }).join(' ');
}
function descriptions(name, slug, label, inputTypes, outputTypes) {
  const pretty = (t) => ACRONYMS[t] ?? t;
  const input = inputTypes.map(pretty).join(' and ');
  const output = outputTypes.map(pretty).join(' and ');
  let action;
  if (slug.includes('-to-')) {
    const [from, to] = name.split(' to ');
    action = `Convert ${from} to ${to} online free`;
  } else if (slug.endsWith('counter')) {
    action = `Count ${name.replace(/ Counter$/, '').toLowerCase()} instantly`;
  } else if (slug.endsWith('generator')) {
    action = `Generate ${name.replace(/ Generator$/, '').toLowerCase()} online free`;
  } else if (slug.endsWith('viewer') || slug.endsWith('reader')) {
    action = `Open and view ${label} files online`;
  } else if (slug.endsWith('extractor')) {
    action = `Extract ${name.replace(/ Extractor$/, '')} files online`;
  } else if (slug.endsWith('merger')) {
    action = `Merge ${label} files into one`;
  } else if (slug.endsWith('splitter')) {
    action = `Split ${label} files into parts`;
  } else if (slug.endsWith('compressor')) {
    action = `Compress ${label} files to a smaller size`;
  } else if (slug.endsWith('converter')) {
    action = `Convert ${label} files online free`;
  } else if (slug.endsWith('formatter')) {
    action = `Format ${name.replace(/ Formatter$/, '')} neatly online`;
  } else if (slug.endsWith('minifier')) {
    action = `Minify ${name.replace(/ Minifier$/, '')} online free`;
  } else if (slug.endsWith('validator')) {
    action = `Validate ${name.replace(/ Validator$/, '')} online free`;
  } else if (slug.endsWith('checker')) {
    action = `Check ${name.replace(/ Checker$/, '').toLowerCase()} online free`;
  } else if (slug.endsWith('editor')) {
    action = `Edit ${label} details online free`;
  } else if (slug.endsWith('maker')) {
    action = `Create ${name.replace(/ Maker$/, '').toLowerCase()} online free`;
  } else {
    action = `Use the ${name} online free`;
  }
  const shortDescription = `${action} in your browser. No signup, no watermark, and your ${input} stays on your device.`;
  const longDescription = `${action} with the ${name} on Nexusedia. Add your ${input}, choose the options shown, and download or copy the ${output} result. Processing happens in your browser, so your files are not uploaded to a server and the original stays unchanged.`;
  return { shortDescription, longDescription };
}
function camel(slug) {
  if (slug === '7z-extractor') return 'sevenZExtractor';
  return slug.split('-').map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1))).join('');
}
function ioTypes(category, slug) {
  if (category === 'text') return slug.endsWith('counter') || slug === 'duplicate-word-finder' ? [['text'], ['report']] : [['text'], ['text']];
  if (category === 'developer') return [['text'], ['text']];
  if (category === 'utilities') return [['text'], ['text']];
  if (category === 'ocr') return slug.startsWith('pdf') || slug.startsWith('scanned') ? [['pdf'], ['text']] : [['image'], ['text']];
  const ext = slug.split('-to-')[1];
  const input = { pdf: 'pdf', document: 'document', spreadsheet: 'spreadsheet', image: 'image', powerpoint: 'presentation', archive: 'file', media: 'media' }[category];
  return [[input], [ext ? ext.replace(/s$/, '') : input]];
}

const byCategory = new Map();
for (const tool of CATALOG) {
  if (!byCategory.has(tool.category)) byCategory.set(tool.category, []);
  byCategory.get(tool.category).push(tool.slug);
}

for (const [index, { category, slug, runType }] of CATALOG.entries()) {
  const name = displayName(slug);
  const label = CATEGORY_LABEL[category];
  const siblings = byCategory.get(category);
  const i = siblings.indexOf(slug);
  const related = [1, 2, 3].map((n) => siblings[(i + n) % siblings.length]);
  const [inputTypes, outputTypes] = ioTypes(category, slug);
  const AVAILABLE = new Set([
    'word-counter',
    'character-counter',
    'sentence-counter',
    'paragraph-counter',
    'line-counter',
    'letter-counter',
    'text-case-converter',
    'uppercase-converter',
    'lowercase-converter',
    'title-case-converter',
    'sentence-case-converter',
    'remove-extra-spaces',
    'remove-duplicate-lines',
    'remove-empty-lines',
    'sort-text-lines',
    'reverse-text',
    'reverse-words',
    'text-formatter',
    'text-cleaner',
    'text-to-slug',
    'slug-to-text',
    'text-trimmer',
    'url-encoder',
    'url-decoder',
    'html-entity-encoder',
    'html-entity-decoder',
    'base64-encoder',
    'base64-decoder',
    'binary-to-text',
    'text-to-binary',
    'find-and-replace',
    'text-compare',
    'duplicate-word-finder',
    'text-splitter',
    'text-joiner',
    'text-repeater',
    'morse-code-converter',
    'lorem-ipsum-generator',
    'json-formatter',
    'json-validator',
    'xml-formatter',
    'xml-validator',
    'html-formatter',
    'html-minifier',
    'css-formatter',
    'css-minifier',
    'javascript-formatter',
    'javascript-minifier',
    'sql-formatter',
    'sql-minifier',
    'regex-tester',
    'uuid-generator',
    'hash-generator',
    'qr-code-generator',
    'barcode-generator',
    'password-generator',
    'percentage-calculator',
    'unit-converter',
    'image-compressor',
    'image-resizer',
    'image-cropper',
    'image-rotator',
    'image-flipper',
    'image-converter',
    'jpg-to-png',
    'png-to-jpg',
    'jpg-to-webp',
    'webp-to-jpg',
    'png-to-webp',
    'webp-to-png',
    'image-to-pdf',
    'image-border-maker',
    'image-watermark',
    'image-metadata-viewer',
    'image-metadata-remover',
    'image-color-picker',
    'image-pixel-counter',
    'image-dimension-checker',
    'image-base64-converter',
    'svg-to-png',
    'png-to-ico',
    'image-format-detector',
    'excel-to-csv',
    'csv-to-excel',
    'csv-to-json',
    'json-to-csv',
    'excel-merger',
    'excel-splitter',
    'excel-viewer',
    'csv-viewer',
    'csv-formatter',
    'csv-column-extractor',
    'duplicate-row-remover',
    'excel-sheet-name-checker',
    'pdf-merger',
    'pdf-splitter',
    'pdf-to-jpg',
    'pdf-to-png',
    'jpg-to-pdf',
    'png-to-pdf',
    'pdf-reader',
    'pdf-page-organizer',
    'pdf-rotate',
    'pdf-crop',
    'pdf-delete-pages',
    'pdf-extract-pages',
    'pdf-add-pages',
    'pdf-watermark',
    'pdf-page-number',
    'pdf-sign',
    'pdf-metadata-editor',
    'pdf-header-footer',
    'pdf-booklet-maker',
    'pdf-form-filler',
    'docx-to-txt',
    'docx-to-html',
    'docx-to-markdown',
    'txt-to-docx',
    'html-to-docx',
    'markdown-to-docx',
    'document-page-counter',
    'document-word-counter',
    'document-metadata-viewer',
    'document-viewer',
    'zip-creator',
    'zip-extractor',
    'file-compressor',
    'file-extension-checker',
    'file-mime-type-checker',
    'file-size-converter',
    'image-to-text',
    'pdf-to-text',
    'scanned-pdf-ocr',
    'urdu-ocr',
    'arabic-ocr',
    'hindi-ocr',
    'multi-page-ocr',
    'ocr-to-word',
    'ocr-to-searchable-pdf',
    'ocr-text-export',
    'images-to-pptx',
    'ppt-metadata-viewer',
    'ppt-viewer',
    'pptx-to-images',
    'mp3-converter',
    'wav-converter',
    'audio-compressor',
    'audio-cutter',
    'audio-merger',
    'mp4-converter',
    'video-compressor',
    'video-to-mp3',
    'video-cutter',
    'video-merger',
    'video-resizer',
    'pdf-compressor',
    'pdf-protect',
    'pdf-unlock',
    'pdf-compare',
    'pdf-flatten',
    'pdf-grayscale',
    'document-merger',
    'document-splitter',
    'docx-to-pdf',
    'docx-to-rtf',
    'rtf-to-docx',
    'odt-to-docx',
    'docx-to-odt',
    'doc-to-docx',
    'docx-to-doc',
    'excel-to-pdf',
    'ppt-to-pdf',
    '7z-extractor',
    'ppt-to-pptx',
    'pptx-to-ppt',
  ]);
  const status = AVAILABLE.has(slug) ? 'available' : 'planned';
  const { shortDescription, longDescription } = descriptions(name, slug, label, inputTypes, outputTypes);
  const keywords = [...new Set([...slug.split('-'), label.toLowerCase(), 'online', 'free'])];
  const content = `import type { ToolDefinition } from '../../types';

export const ${camel(slug)}: ToolDefinition = {
  number: ${index + 1},
  id: '${slug}',
  name: '${name}',
  category: '${category}',
  shortDescription: ${JSON.stringify(shortDescription)},
  longDescription: ${JSON.stringify(longDescription)},
  inputTypes: ${JSON.stringify(inputTypes)},
  outputTypes: ${JSON.stringify(outputTypes)},
  status: '${status}',
  runType: '${runType}',
  keywords: ${JSON.stringify(keywords)},
  relatedToolIds: ${JSON.stringify(related)},
};
`;
  const dir = join(root, 'src', 'registry', 'tools', category);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${slug}.ts`), content);
}

// Index that collects every tool.
const imports = CATALOG.map(({ category, slug }) => `import { ${camel(slug)} } from './tools/${category}/${slug}';`).join('\n');
const names = CATALOG.map(({ slug }) => camel(slug)).join(',\n  ');
writeFileSync(join(root, 'src', 'registry', 'index.ts'), `${imports}
import type { ToolDefinition } from './types';

export const tools: ToolDefinition[] = [
  ${names},
];

export const availableTools = tools.filter((tool) => tool.status === 'available');
export const plannedTools = tools.filter((tool) => tool.status === 'planned');

export function getTool(id: string): ToolDefinition | undefined {
  return tools.find((tool) => tool.id === id);
}

export function toolsByCategory(category: string): ToolDefinition[] {
  return tools.filter((tool) => tool.category === category);
}
`);

console.log(`Generated ${CATALOG.length} registry files and src/registry/index.ts`);
