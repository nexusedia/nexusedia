// Validates the tool registry against docs/tool-catalog.md.
// Run: npm run check:registry
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CATEGORIES = ['text', 'pdf', 'ocr', 'document', 'spreadsheet', 'image', 'powerpoint', 'archive', 'media', 'developer', 'utilities'];
const EXPECTED_TOTAL = 175;
const REMOVED = [
  'handwriting-to-text', 'table-ocr', 'pdf-to-word', 'pdf-to-docx', 'pdf-to-excel',
  'pdf-to-powerpoint', 'pdf-to-ppt', 'pdf-editor', 'pdf-redaction', 'pdf-repair',
  'ppt-merger', 'ppt-splitter', 'rar-extractor', 'image-background-color-changer',
  'spreadsheet-formula-reference', 'word-to-pdf', 'powerpoint-to-pdf',
  'photo-to-text', 'screenshot-to-text', 'english-ocr', 'audio-trimmer',
  'text-diff-checker', 'alphabetical-sorter',
];
const REQUIRED_FIELDS = ['number', 'id', 'name', 'category', 'shortDescription', 'longDescription', 'inputTypes', 'outputTypes', 'status', 'runType', 'keywords', 'relatedToolIds'];

const errors = [];
const ids = new Map();
const numbers = new Set();
let total = 0;

for (const category of CATEGORIES) {
  const dir = join(root, 'src', 'registry', 'tools', category);
  let files;
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.ts'));
  } catch {
    errors.push(`Missing registry folder: src/registry/tools/${category}`);
    continue;
  }
  for (const file of files) {
    total += 1;
    const slug = file.replace(/\.ts$/, '');
    const text = readFileSync(join(dir, file), 'utf8');
    for (const field of REQUIRED_FIELDS) {
      if (!new RegExp(`\\b${field}:`).test(text)) {
        errors.push(`${category}/${file}: missing field "${field}"`);
      }
    }
    const idMatch = text.match(/\bid: '([^']+)'/);
    if (!idMatch) {
      errors.push(`${category}/${file}: could not read id`);
      continue;
    }
    const id = idMatch[1];
    if (id !== slug) errors.push(`${category}/${file}: id "${id}" does not match file name`);
    if (ids.has(id)) errors.push(`Duplicate id "${id}" in ${ids.get(id)} and ${category}/${file}`);
    ids.set(id, `${category}/${file}`);
    if (REMOVED.includes(id)) errors.push(`Removed tool must never be built: ${id}`);
    const numberMatch = text.match(/\bnumber: (\d+)/);
    if (!numberMatch) {
      errors.push(`${category}/${file}: could not read number`);
    } else {
      const number = Number(numberMatch[1]);
      if (number < 1 || number > EXPECTED_TOTAL) errors.push(`${category}/${file}: number ${number} is outside 1..${EXPECTED_TOTAL}`);
      if (numbers.has(number)) errors.push(`Duplicate number ${number} in ${category}/${file}`);
      numbers.add(number);
    }
    const catMatch = text.match(/\bcategory: '([^']+)'/);
    if (!catMatch || !CATEGORIES.includes(catMatch[1])) {
      errors.push(`${category}/${file}: unknown category`);
    } else if (catMatch[1] !== category) {
      errors.push(`${category}/${file}: category "${catMatch[1]}" does not match folder`);
    }
  }
}

for (let n = 1; n <= EXPECTED_TOTAL; n += 1) {
  if (!numbers.has(n)) errors.push(`Missing catalog number ${n}`);
}

if (total !== EXPECTED_TOTAL) {
  errors.push(`Total tools ${total} does not equal the catalog total ${EXPECTED_TOTAL}`);
}

if (errors.length > 0) {
  console.error(`Registry check FAILED with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Registry check passed: ${total} tools, ${ids.size} unique ids, 11 categories.`);
