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
  const maxRows = boundedInteger(item.maxRows ?? (kind === 'array' ? 1 : 4),1,kind === 'array' ? 1 : 5,'maxRows');
  const maxColumns = boundedInteger(item.maxColumns ?? (kind === 'array' ? 8 : 4),1,kind === 'array' ? 12 : 5,'maxColumns');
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

/** Convert numerical values into the existing node/cells model, not a second renderer. */
export function numberGridDiagram(grid: NumberGrid, array: boolean) {
  const rows = grid.map((row,i)=>({kind:'cells',children:row.map((value,j)=>({
    kind:'node',code:array ? '['+j+']' : '['+i+','+j+']',text:String(value),
    tone:'read',width:array?64:92,height:66,style:{radius:0,fontSize:13}
  }))}));
  return {kind:'column',gap:array?0:5,children:rows};
}
