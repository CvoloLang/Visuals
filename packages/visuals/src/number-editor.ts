export type NumberGrid = number[][];
export type NumberControl = {
  id: string; label: string; maxRows: number; maxColumns: number; default: NumberGrid;
} & ({kind: 'array'} | {kind: 'matrix'});

function fail(message: string): never { throw new Error('Diagram: ' + message); }
function boundedInteger(value: unknown, min: number, max: number, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) fail('invalid ' + label);
  return value;
}

export function parseNumberControl(item: Record<string, unknown>, id: string, label: string): NumberControl {
  if (Object.keys(item).some(key => !['kind','id','label','maxRows','maxColumns','default'].includes(key))) fail('unknown number grid property');
  const kind = item.kind === 'array' ? 'array' : 'matrix';
  const maxRows = boundedInteger(item.maxRows ?? (kind === 'array' ? 1 : 4),1,kind === 'array' ? 1 : 32,'maxRows');
  const maxColumns = boundedInteger(item.maxColumns ?? (kind === 'array' ? 1024 : 32),1,kind === 'array' ? 1024 : 32,'maxColumns');
  const control: NumberControl = {kind,id,label,maxRows,maxColumns,default:[]};
  control.default = readNumberGrid(control,item.default);
  return control;
}

export function readNumberGrid(control: NumberControl, value: unknown): NumberGrid {
  if (!Array.isArray(value) || !value.length || value.length > control.maxRows || !Array.isArray(value[0])) fail('invalid grid rows');
  const columns = value[0].length;
  if (columns < 1 || columns > control.maxColumns) fail('invalid grid columns');
  return value.map(row => {
    if (!Array.isArray(row) || row.length !== columns) fail('grid must be rectangular');
    return row.map(cell => boundedInteger(cell,-9999,9999,'grid value'));
  });
}

export function resizeNumberGrid(control: NumberControl, value: unknown, rows: number, columns: number): NumberGrid {
  const grid = readNumberGrid(control,value);
  boundedInteger(rows,1,control.maxRows,'rows');
  boundedInteger(columns,1,control.maxColumns,'columns');
  return Array.from({length:rows},(_,i)=>Array.from({length:columns},(_,j)=>grid[i]?.[j] ?? 0));
}

export function transposeNumberGrid(grid: NumberGrid): NumberGrid {
  return grid[0].map((_,column)=>grid.map(row=>row[column]));
}

/** Restrict only the visual projection, never the numerical model. */
export function numberGridDiagram(grid: NumberGrid, array: boolean, rowOffset = 0, columnOffset = 0) {
  const rowSize = array ? 1 : 4;
  const columnSize = array ? 12 : 4;
  const startRow = Math.min(boundedInteger(rowOffset, 0, 1023, 'row offset'), Math.max(0, grid.length - 1));
  const startColumn = Math.min(boundedInteger(columnOffset, 0, 1023, 'column offset'), Math.max(0, grid[0].length - 1));

  const rows = grid.slice(startRow, startRow + rowSize).map((row, rowIndex) => ({
    kind: 'cells',
    children: row.slice(startColumn, startColumn + columnSize).map((value, columnIndex) => {
      const absoluteRow = startRow + rowIndex;
      const absoluteColumn = startColumn + columnIndex;
      const index = array ? '[' + absoluteColumn + ']' : '[' + absoluteRow + ',' + absoluteColumn + ']';
      return {
        kind: 'node',
        code: index,
        text: String(value),
        tone: 'read',
        width: array ? 64 : 92,
        height: 66,
        style: { radius: 0, fontSize: 13 }
      };
    })
  }));

  const truncated = startRow > 0 || startColumn > 0 || grid.length > rowSize || grid[0].length > columnSize;
  const endRow = Math.min(grid.length - 1, startRow + rowSize - 1);
  const endColumn = Math.min(grid[0].length - 1, startColumn + columnSize - 1);
  const label = array
    ? 'Indices ' + startColumn + '–' + endColumn + ' / ' + grid[0].length
    : 'Rows ' + startRow + '–' + endRow + ', columns ' + startColumn + '–' + endColumn + ' · ' + grid.length + ' × ' + grid[0].length;

  return {
    kind: 'column',
    gap: array ? 4 : 5,
    children: [...rows, ...(truncated ? [{ kind: 'text', text: label }] : [])]
  };
}
