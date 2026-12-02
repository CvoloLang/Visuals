import { fail, finite, type JsonObject } from './source.ts';

/** Normalize the authored grid and table shorthand before style resolution.
 * Generated component grids are introduced later and keep their equal-cell geometry. */
export function lowerPrimitiveLayout(result: JsonObject): JsonObject {
  // Convenience primitives are lowered to the same ordinary layout tree.
  if (result.kind === 'grid') {
    const columns = finite(result.columns,'grid columns');
    if (!Number.isInteger(columns) || columns < 1 || columns > 12 || !Array.isArray(result.children)) fail('invalid grid');
    const rows = [];
    for (let i=0; i<result.children.length; i+=columns) rows.push({kind:'row',gap:result.gap ?? 8,children:result.children.slice(i,i+columns)});
    const {columns: _columns, children: _children, ...rest} = result;
    return {...rest,kind:'column',children:rows};
  }
  if (result.kind === 'table') {
    if (!Array.isArray(result.rows) || !result.rows.length || result.rows.length > 24) fail('table requires 1–24 rows');
    if (!Array.isArray(result.widths) || !result.widths.length || result.widths.length > 8) fail('table requires column widths');
    const widths = result.widths.map((width) => finite(width,'column width'));
    // All rows share measured column widths, including long cell labels.
    for (const row of result.rows) {
      if (!Array.isArray(row) || row.length !== widths.length) fail('table row length differs from widths');
      for (const [i, cell] of row.entries()) {
        if (typeof cell !== 'string' && typeof cell !== 'number') fail('table cells must be strings or numbers');
        widths[i] = Math.max(widths[i], Math.ceil(String(cell).length * 14 * .9 + 30));
      }
    }
    const rows = result.rows.map((row,index) => {
      if (!Array.isArray(row) || row.length !== widths.length) fail('table row length differs from widths');
      return {kind:'row',gap:0,children:row.map((cell,i) => {
        if (typeof cell !== 'string' && typeof cell !== 'number') fail('table cells must be strings or numbers');
        return {kind:'node',title:String(cell),width:widths[i],height:42,style:{fillOpacity:index === 0 ? .06 : 0,strokeOpacity:.3,radius:0,fontSize:14,textAlign:i === widths.length - 1 ? 'end' : 'start'}};
      })};
    });
    const {rows: _rows, widths: _widths, ...rest} = result;
    return {...rest,kind:'column',gap:0,children:rows};
  }
  return result;
}
