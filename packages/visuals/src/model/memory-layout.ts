import { fail, finite, text, type JsonObject } from './source.ts';

export type Field = { id?: string; name: string; size: number; alignment: number; tone?: string; style?: JsonObject };
export type Segment = { id?: string; name: string; bytes: number; padding?: boolean; tone?: string; style?: JsonObject };

/** Natural alignment model, independent of a compiler and its ABI. */
export function computeMemoryLayout(fields: Field[]): { size: number; alignment: number; padding: number; segments: Segment[] } {
  if (!fields.length || fields.length > 24) fail('layout requires 1–24 fields');
  let offset = 0, alignment = 1, padding = 0;
  const segments: Segment[] = [];
  function pad(bytes: number, id?: string) {
    if (!bytes) return;
    segments.push({name:'Padding',bytes,padding:true,tone:'neutral',...(id?{id}: {})});
    offset += bytes;
    padding += bytes;
  }
  for (const field of fields) {
    const size = finite(field.size,'field size'), align = finite(field.alignment,'field alignment');
    if (!Number.isInteger(size) || size < 1 || size > 4096 || !Number.isInteger(align) || align < 1 || align > 256 || (align & (align-1)) !== 0) fail('invalid field size or alignment');
    pad((align - offset % align) % align,field.id?'pad-before-'+field.id:undefined);
    const segment: Segment = {name:text(field.name,'field name'),bytes:size,...(field.id?{id:field.id}:{})};
    if (field.tone !== undefined) segment.tone = field.tone;
    if (field.style !== undefined) segment.style = field.style;
    segments.push(segment);
    offset += size;
    alignment = Math.max(alignment,align);
  }
  pad((alignment - offset % alignment) % alignment,fields.every(field=>field.id)?'pad-tail':undefined);
  return {size:offset,alignment,padding,segments};
}
