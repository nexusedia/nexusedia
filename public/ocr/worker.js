// Nexusedia OCR worker wrapper.
// The OCR engine and the English, Urdu, Arabic and Hindi language data are
// hosted on this site (in parts) so OCR does not depend on an external CDN.
const PARTS = {
  'tesseract-core-lstm.wasm.js': 16,
  'tesseract-core-simd-lstm.wasm.js': 16,
  'tesseract-core-relaxedsimd-lstm.wasm.js': 16,
  eng: 16,
  urd: 6,
  ara: 9,
  hin: 8,
};
const origin = self.location.origin;

async function fetchParts(base, count) {
  const chunks = [];
  for (let i = 0; i < count; i += 1) {
    const part = String(i).padStart(2, '0');
    const response = await fetch(`${base}.part-${part}`);
    if (!response.ok) throw new Error(`Missing OCR file part: ${base}.part-${part}`);
    chunks.push(await response.text());
  }
  return chunks.join('');
}

const nativeFetch = self.fetch.bind(self);
self.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input.url;
  const match = url.match(/\/(eng|urd|ara|hin)\.traineddata\.gz$/);
  if (match) {
    const base64 = (await fetchParts(`${origin}/ocr/lang/${match[1]}`, PARTS[match[1]])).trim();
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Response(bytes, { headers: { 'Content-Type': 'application/gzip' } });
  }
  return nativeFetch(input, init);
};

const nativeImportScripts = self.importScripts.bind(self);
self.importScripts = (...urls) => {
  for (const url of urls) {
    const name = String(url).split('/').pop();
    if (PARTS[name]) {
      // Synchronous part loading keeps the original importScripts behavior.
      let code = '';
      for (let i = 0; i < PARTS[name]; i += 1) {
        const part = String(i).padStart(2, '0');
        const request = new XMLHttpRequest();
        request.open('GET', `${origin}/ocr/${name}.part-${part}`, false);
        request.send();
        if (request.status !== 200) throw new Error(`Missing OCR engine part: ${name}.part-${part}`);
        code += request.responseText;
      }
      (0, eval)(code);
    } else {
      nativeImportScripts(url);
    }
  }
};

importScripts(`${origin}/ocr/worker.min.js`);
