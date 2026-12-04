import { fail } from './validation.ts';

export type Raster = { src: string; alt: string; fit: 'contain' | 'cover' | 'stretch' };

const MaxBytes = 12000;
const MaxDimension = 1024;

function dimensions(width: number, height: number) {
  if (!width || !height || width > MaxDimension || height > MaxDimension) {
    fail('image pixel dimensions must be 1–1024');
  }
}

function crc32(bytes: Uint8Array, start: number, end: number): number {
  let crc = -1;
  for (let i = start; i < end; i++) {
    crc ^= bytes[i];
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ -1) >>> 0;
}

/** Check the static PNG container, checksum, dimensions and chunk bounds.
 * Compressed pixel data is decoded by the browser, not by this library. */
function png(bytes: Uint8Array) {
  const signature = [137,80,78,71,13,10,26,10];
  if (signature.some((value,i) => bytes[i] !== value)) fail('image PNG signature mismatch');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let position = 8, header = false, pixels = false;
  while (position + 12 <= bytes.length) {
    const length = view.getUint32(position);
    const start = position + 8, end = start + length;
    if (end + 4 > bytes.length) fail('truncated PNG chunk');
    const kind = String.fromCharCode(...bytes.subarray(position + 4, start));
    if (crc32(bytes, position + 4, end) !== view.getUint32(end)) fail('invalid PNG checksum');
    if (!header && kind !== 'IHDR') fail('PNG requires IHDR first');
    if (kind === 'IHDR') {
      if (header || length !== 13) fail('invalid PNG header');
      dimensions(view.getUint32(start), view.getUint32(start + 4));
      header = true;
    } else if (kind === 'IDAT') {
      pixels ||= length > 0;
    } else if (kind === 'IEND') {
      if (!pixels || length !== 0 || end + 4 !== bytes.length) fail('invalid PNG ending');
      return;
    } else if (!['PLTE', 'tRNS', 'sRGB', 'gAMA', 'cHRM', 'pHYs', 'sBIT', 'bKGD'].includes(kind)) {
      // No animation, compressed metadata, profiles or arbitrary extensions.
      fail('unsupported PNG chunk ' + kind);
    }
    position = end + 4;
  }
  fail('PNG requires complete image data and IEND');
}

/** Restrict JPEG to baseline/progressive frames with bounded dimensions.
 * Inspect the complete marker stream, including markers between scans. */
function jpeg(bytes: Uint8Array) {
  if (bytes[0] !== 255 || bytes[1] !== 216) fail('image JPEG signature mismatch');
  let position = 2, frame = false, scan = false, entropy = false;
  while (position < bytes.length) {
    if (entropy) {
      while (position < bytes.length && bytes[position] !== 255) position++;
    }
    if (bytes[position++] !== 255) fail('invalid JPEG marker');
    while (bytes[position] === 255) position++;
    const marker = bytes[position++];
    if (entropy && (marker === 0 || (marker >= 208 && marker <= 215))) continue;
    entropy = false;
    if (marker === 217) {
      if (!frame || !scan || position !== bytes.length) fail('invalid JPEG ending');
      return;
    }
    if (position + 2 > bytes.length) fail('truncated JPEG segment');
    const length = bytes[position] * 256 + bytes[position + 1];
    if (length < 2 || position + length > bytes.length) fail('invalid JPEG segment length');
    if (marker === 192 || marker === 194) {
      if (frame || length < 8 || bytes[position + 2] !== 8) fail('invalid JPEG frame');
      dimensions(bytes[position + 5] * 256 + bytes[position + 6], bytes[position + 3] * 256 + bytes[position + 4]);
      frame = true;
    } else if (marker === 218) {
      if (!frame || length < 6) fail('invalid JPEG scan');
      scan = true;
      entropy = true;
    } else if (![196,219,221,254].includes(marker) && !(marker >= 224 && marker <= 239)) {
      fail('unsupported JPEG marker');
    }
    position += length;
  }
  fail('JPEG requires complete image data and EOI');
}

/** The only image source accepted by the renderer is a bounded, canonical
 * base64 data URL containing a static raster container. No I/O is performed. */
export function parseRaster(value: Record<string, unknown>): Raster {
  const src = value.src;
  if (typeof src !== 'string' || src.length > 16023) fail('image src requires an embedded PNG or JPEG data URL (max 12,000 bytes)');
  const match = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(src);
  if (!match || match[2].length % 4 !== 0) fail('image src requires a canonical PNG or JPEG base64 data URL');
  let binary: string;
  try { binary = atob(match[2]); }
  catch { fail('invalid image base64'); }
  if (binary.length > MaxBytes || btoa(binary) !== match[2]) fail('invalid image base64 or size');
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  if (match[1] === 'png') png(bytes);
  else jpeg(bytes);
  const alt = value.alt;
  if (typeof alt !== 'string' || !alt.trim() || alt.length > 240 || /[\u0000-\u001f]/.test(alt)) fail('image alt requires 1–240 characters');
  const fit = value.fit ?? 'contain';
  if (fit !== 'contain' && fit !== 'cover' && fit !== 'stretch') fail('image fit requires contain, cover or stretch');
  return { src, alt, fit };
}
