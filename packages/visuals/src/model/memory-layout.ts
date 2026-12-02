import { fail, finite, text, type JsonObject } from './source.ts';

export type Field = {
  id?: string;
  name: string;
  size: number;
  alignment: number;
  tone?: string;
  style?: JsonObject;
};

export type Segment = {
  id?: string;
  name: string;
  bytes: number;
  padding?: boolean;
  tone?: string;
  style?: JsonObject;
};

/** Distance from an offset to the next aligned address (zero if aligned). */
function alignmentPadding(offset: number, alignment: number): number {
  return (alignment - offset % alignment) % alignment;
}

/** Natural alignment model, independent of a compiler and its ABI. */
export function computeMemoryLayout(fields: Field[]): { size: number; alignment: number; padding: number; segments: Segment[] } {
  if (!fields.length || fields.length > 24) fail('layout requires 1–24 fields');

  let offset = 0;
  let alignment = 1;
  let padding = 0;
  const segments: Segment[] = [];

  function addPadding(bytes: number, id?: string) {
    if (!bytes) return;

    segments.push({ name: 'Padding', bytes, padding: true, tone: 'neutral', ...(id ? { id } : {}) });
    offset += bytes;
    padding += bytes;
  }

  for (const field of fields) {
    const size = finite(field.size, 'field size');
    const fieldAlignment = finite(field.alignment, 'field alignment');
    const validSize = Number.isInteger(size) && size >= 1 && size <= 4096;
    const validAlignment = Number.isInteger(fieldAlignment) && fieldAlignment >= 1 &&
      fieldAlignment <= 256 && (fieldAlignment & (fieldAlignment - 1)) === 0;
    if (!validSize || !validAlignment) fail('invalid field size or alignment');

    const paddingId = field.id ? 'pad-before-' + field.id : undefined;
    addPadding(alignmentPadding(offset, fieldAlignment), paddingId);

    const segment: Segment = {
      name: text(field.name, 'field name'),
      bytes: size,
      ...(field.id ? { id: field.id } : {})
    };
    if (field.tone !== undefined) segment.tone = field.tone;
    if (field.style !== undefined) segment.style = field.style;

    segments.push(segment);
    offset += size;
    alignment = Math.max(alignment, fieldAlignment);
  }

  // Tail padding aligns the next instance of the same structure in an array.
  const tailId = fields.every(field => field.id) ? 'pad-tail' : undefined;
  addPadding(alignmentPadding(offset, alignment), tailId);
  return { size: offset, alignment, padding, segments };
}
