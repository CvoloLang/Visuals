import { fail, finite, type JsonObject } from './source.ts';

/** Normalize the authored grid and table shorthand before style resolution.
 * Generated component grids are introduced later and keep their equal-cell geometry. */
export function lowerPrimitiveLayout(element: JsonObject): JsonObject {
  if (element.kind === 'grid') return lowerGrid(element);
  if (element.kind === 'table') return lowerTable(element);
  return element;
}

function lowerGrid(element: JsonObject): JsonObject {
  const columns = finite(element.columns, 'grid columns');
  if (!Number.isInteger(columns) || columns < 1 || columns > 12 || !Array.isArray(element.children)) {
    fail('invalid grid');
  }

  const rows = [];
  for (let index = 0; index < element.children.length; index += columns) {
    rows.push({
      kind: 'row',
      gap: element.gap ?? 8,
      children: element.children.slice(index, index + columns)
    });
  }

  const { columns: _columns, children: _children, ...rest } = element;
  return { ...rest, kind: 'column', children: rows };
}

function lowerTable(element: JsonObject): JsonObject {
  if (!Array.isArray(element.rows) || !element.rows.length || element.rows.length > 24) {
    fail('table requires 1–24 rows');
  }
  if (!Array.isArray(element.widths) || !element.widths.length || element.widths.length > 8) {
    fail('table requires column widths');
  }

  const widths = element.widths.map(width => finite(width, 'column width'));

  // Validate every cell and calculate a shared width for each column.
  const values = element.rows.map(row => {
    if (!Array.isArray(row) || row.length !== widths.length) fail('table row length differs from widths');
    return row.map((cell, column) => {
      if (typeof cell !== 'string' && typeof cell !== 'number') fail('table cells must be strings or numbers');
      widths[column] = Math.max(widths[column], Math.ceil(String(cell).length * 14 * .9 + 30));
      return cell;
    });
  });

  const rows = values.map((row, index) => ({
    kind: 'row',
    gap: 0,
    children: row.map((cell, column) => ({
      kind: 'node',
      title: String(cell),
      width: widths[column],
      height: 42,
      style: {
        fillOpacity: index === 0 ? .06 : 0,
        strokeOpacity: .3,
        radius: 0,
        fontSize: 14,
        textAlign: column === widths.length - 1 ? 'end' : 'start'
      }
    }))
  }));

  const { rows: _rows, widths: _widths, ...rest } = element;
  return { ...rest, kind: 'column', gap: 0, children: rows };
}
