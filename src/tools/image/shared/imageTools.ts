export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
export function detectImageFormat(bytes: Uint8Array): string {
  const hex = [...bytes.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
  if (hex.startsWith('ffd8ff')) return 'JPEG';
  if (hex.startsWith('89504e47')) return 'PNG';
  if (hex.startsWith('47494638')) return 'GIF';
  if (hex.startsWith('52494646') && hex.slice(16, 24) === '57454250') return 'WEBP';
  if (hex.startsWith('424d')) return 'BMP';
  if (hex.startsWith('00000100')) return 'ICO';
  if (hex.startsWith('49492a00') || hex.startsWith('4d4d002a')) return 'TIFF';
  const text = new TextDecoder().decode(bytes.slice(0, 256)).trimStart();
  if (text.startsWith('<svg') || (text.startsWith('<?xml') && text.includes('<svg'))) return 'SVG';
  return 'Unknown';
}
export function createIcoFromPng(png: Uint8Array, width: number, height: number): Blob {
  const header = new DataView(new ArrayBuffer(6 + 16));
  header.setUint16(0, 0, true);
  header.setUint16(2, 1, true);
  header.setUint16(4, 1, true);
  header.setUint8(6, width >= 256 ? 0 : width);
  header.setUint8(7, height >= 256 ? 0 : height);
  header.setUint8(8, 0);
  header.setUint8(9, 0);
  header.setUint16(10, 1, true);
  header.setUint16(12, 32, true);
  header.setUint32(14, png.length, true);
  header.setUint32(18, 22, true);
  return new Blob([header.buffer, png.buffer as ArrayBuffer], { type: 'image/x-icon' });
}
export async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('This image could not be opened.'));
      image.src = url;
    });
    return image;
  } finally {
    // Keep the object URL alive while the image is in use by the caller canvas draw.
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}
export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Conversion failed.'))), type, quality);
  });
}
