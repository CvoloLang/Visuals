/**
 * Safe, deterministic diagram state and template expansion.
 * Authors supply data, never executable JavaScript or arbitrary HTML.
 */
import { parsePlayback, type PlaybackOptions } from './playback.ts';
import { resolveNamedStyles } from './styles.ts';
import { lowerComponents } from './components.ts';
import { parseFieldControl, readFieldRows, fieldsForLayout, fieldDeclarations, type FieldControl, type FieldRow } from './field-editor.ts';

import { parseNumberControl, readNumberGrid, transposeNumberGrid, numberGridDiagram, type NumberGrid, type NumberControl } from './number-editor.ts';

import { parseMaskControl, readMask, maskProjection, type MaskControl } from './mask-editor.ts';

import { parseValueControl, readValueControl, type ValueControl } from './state-values.ts';
import { resolveOperation, boolean, type Scalar } from './state-expressions.ts';

/** View-only paging is separate from authored numerical state. */
export type NumberWindows = Record<string, { rowOffset: number; columnOffset: number }>;
export type State = Record<string, Scalar | Scalar[] | FieldRow[] | NumberGrid>;
export type Option = { label: string; value: string | number };
export type ChoiceControl = { kind: 'tabs' | 'select' | 'steps'; id: string; label: string; options: Option[]; default: string | number; playback?: PlaybackOptions };
export type RangeControl = { id: string; label: string; min: number; max: number; step: number; default: number } & ({ kind: 'slider' } | { kind: 'number' });
export type ControlConditions = {
  visibleWhen?: unknown;
  enabledWhen?: unknown;
};
export type Control = (ChoiceControl | RangeControl | FieldControl | NumberControl | MaskControl | ValueControl) & ControlConditions;
type JsonObject = Record<string, unknown>;

function fail(message: string): never { throw new Error('Diagram: ' + message); }
function object(value: unknown, name: string): JsonObject {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(name + ' must be an object');
  return value as JsonObject;
}
function text(value: unknown, name: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 120) fail(name + ' must be a nonempty string (max 120 characters)');
  return value;
}
function finite(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) fail(name + ' must be a finite safe number');
  return value;
}
function root(source: string): JsonObject {
  if (source.length > 64000) fail('source exceeds 64,000 characters');
  let parsed: unknown;
  try { parsed = JSON.parse(source); }
  catch (cause) { fail(cause instanceof Error ? cause.message : 'invalid JSON'); }
  return object(parsed, 'root');
}
function validId(value: unknown): string {
  const id = text(value, 'control id');
  if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(id) || ['constructor','prototype','__proto__'].includes(id)) fail('invalid control id ' + id);
  return id;
}
function allowed(item: JsonObject, names: string[], location: string) {
  for (const key of Object.keys(item)) if (!names.includes(key)) fail(location + ': unknown property ' + key);
}
function onStep(value: number, min: number, step: number) {
  return Math.abs((value - min) / step - Math.round((value - min) / step)) < 1e-7;
}

function controlsFrom(value: unknown): Control[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 12) fail('controls must be an array of at most 12 controls');
  const ids = new Set<string>();
  return value.map((raw): Control => {
    const { visibleWhen, enabledWhen, ...item } = object(raw, 'control');
    const conditions = { visibleWhen, enabledWhen };
    const id = validId(item.id);
    if (ids.has(id)) fail('duplicate control ' + id);
    ids.add(id);
    const label = text(item.label, 'control label');
    if (item.kind === 'bits' || item.kind === 'blocks') return { ...parseMaskControl(item,id,label), ...conditions };
    if (item.kind === 'array' || item.kind === 'matrix') return { ...parseNumberControl(item,id,label), ...conditions };
    if (item.kind === 'fields') return { ...parseFieldControl(item,id,label), ...conditions };
    if (item.kind === 'toggle' || item.kind === 'text' || item.kind === 'list') return { ...parseValueControl(item, id, label), ...conditions };
    if (item.kind === 'slider' || item.kind === 'number') {
      allowed(item, ['kind','id','label','min','max','step','default'], 'slider');
      const min = finite(item.min, 'min'), max = finite(item.max, 'max'), step = finite(item.step ?? 1, 'step');
      const initial = finite(item.default, 'default');
      if (max <= min || step <= 0 || initial < min || initial > max || !onStep(initial,min,step) ||
        !onStep(max,min,step) || (max-min)/step > 1000000) fail('invalid slider range or default');
      return { kind: item.kind, id, label, min, max, step, default:initial, ...conditions };
    }
    if (item.kind !== 'tabs' && item.kind !== 'select' && item.kind !== 'steps') fail('unknown control kind');
    allowed(item, ['kind','id','label','options','default', ...(item.kind === 'steps' ? ['playback'] : [])], 'choice');
    const playback = item.kind === 'steps' ? parsePlayback(item.playback) : undefined;
    if (!Array.isArray(item.options) || !item.options.length || item.options.length > 12) fail('choice requires 1–12 options');
    const options = item.options.map((rawOption): Option => {
      const option = object(rawOption, 'option');
      allowed(option, ['label','value'], 'option');
      const value = typeof option.value === 'number' ? finite(option.value,'option value') : text(option.value,'option value');
      return { value, label:text(option.label,'option label') };
    });
    if (new Set(options.map((option) => String(option.value))).size !== options.length) fail('duplicate option value');
    const initial = options.find((option) => option.value === item.default);
    if (!initial) fail('default must match an option value');
    return { kind:item.kind, id, label, options, default:initial.value, playback, ...conditions };
  });
}

export function getControls(source: string): Control[] { return controlsFrom(root(source).controls); }

export function getState(controls: Control[], overrides: Record<string, unknown> = {}): State {
  const state: State = Object.create(null);
  for (const key of Object.keys(overrides)) if (!controls.some((control) => control.id === key)) fail('unknown control ' + key);
  for (const control of controls) {
    const value = Object.hasOwn(overrides, control.id) ? overrides[control.id] : control.default;
    if (control.kind === 'bits' || control.kind === 'blocks') {
      state[control.id] = readMask(control,value);
      continue;
    }
    if (control.kind === 'array' || control.kind === 'matrix') {
      state[control.id] = readNumberGrid(control,value);
      continue;
    }
    if (control.kind === 'fields') {
      state[control.id] = readFieldRows(control,value);
      continue;
    }
    if (control.kind === 'toggle' || control.kind === 'text' || control.kind === 'list') {
      state[control.id] = readValueControl(control, value);
      continue;
    }
    if (control.kind === 'slider' || control.kind === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < control.min || value > control.max || !onStep(value, control.min, control.step)) {
        fail('invalid value for ' + control.id);
      }
      state[control.id] = value;
      continue;
    }
    const option = control.options.find(entry => entry.value === value);
    if (!option) fail('invalid option for ' + control.id);
    state[control.id] = option.value;
  }
  return state;
}

/** Enumerates finite choices; sliders and editors retain their declared defaults. */
export function getVariants(source: string): State[] {
  const controls = getControls(source);
  let variants: State[] = [getState(controls)];
  for (const control of controls) {
    const values = control.kind === 'toggle' ? [false, true] :
      control.kind === 'tabs' || control.kind === 'select' || control.kind === 'steps' ? control.options.map(option => option.value) : [];
    if (!values.length) continue;
    if (variants.length * values.length > 48) fail('at most 48 finite state combinations');
    variants = variants.flatMap(state => values.map(value => ({ ...state, [control.id]: value })));
  }
  return variants;
}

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

function formatted(value: unknown, format: unknown): string {
  const n = finite(value,'formatted value');
  const rounded = (number: number) => String(Math.round(number * 100) / 100);
  switch (format) {
    case 'bytes': return rounded(n) + ' B';
    case 'kib': return rounded(n/1024) + ' KiB';
    case 'mib': return rounded(n/1048576) + ' MiB';
    case 'mb': return rounded(n/1000000) + ' MB';
    case 'percent': return rounded(n*100) + '%';
    case 'number': return rounded(n);
    default: return fail('unknown number format');
  }
}

type Context = { locals: Record<string, unknown>; state: State; controls: Control[]; windows: NumberWindows; data: JsonObject; cache: Map<string, unknown>; active: Set<string> };

function expand(value: unknown, context: Context, depth: number, budget: { remaining: number }): unknown {
  const { state, data, cache, active } = context;
  if (--budget.remaining < 0 || depth > 40) fail('template is too complex');
  const next = (child: unknown) => expand(child,context,depth+1,budget);
  if (Array.isArray(value)) return value.map(next);
  if (!value || typeof value !== 'object') return value;
  const item = object(value,'template');
  const directives = Object.keys(item).filter((key) => key.startsWith('$'));
  if (directives.length) {
    if (directives.length !== 1) fail('one directive per expression');
    switch (directives[0]) {
      case '$var': {
        allowed(item,['$var'],'variable');
        const id = validId(item.$var);
        if (Object.hasOwn(context.locals,id)) return context.locals[id];
        if (!Object.hasOwn(state,id)) fail('unknown variable ' + id);
        return state[id];
      }
      case '$ref': {
        allowed(item,['$ref'],'data reference');
        const id = validId(item.$ref);
        if (!Object.hasOwn(data,id)) fail('unknown data reference ' + id);
        if (cache.has(id)) return cache.get(id);
        if (active.has(id)) fail('cyclic data reference ' + id);
        active.add(id);
        const result = next(data[id]);
        active.delete(id);
        cache.set(id,result);
        return result;
      }
      case '$switch': {
        allowed(item,['$switch','cases'],'switch');
        const id = validId(item.$switch), cases = object(item.cases,'cases');
        if (!Object.hasOwn(state,id) || !Object.hasOwn(cases,String(state[id]))) fail('missing switch case for ' + id);
        return next(cases[String(state[id])]);
      }
      case '$if': {
        allowed(item, ['$if', 'then', 'else'], 'conditional');
        if (!Object.hasOwn(item, 'then') || !Object.hasOwn(item, 'else')) fail('conditional requires both branches');
        return boolean(next(item.$if)) ? next(item.then) : next(item.else);
      }
      case '$map': {
        allowed(item, ['$map', 'as', 'index', 'template'], 'map');
        const collection = next(item.$map);
        if (!Array.isArray(collection) || collection.length > 128) fail('map requires an array of at most 128 items');
        if (!Object.hasOwn(item, 'template')) fail('map requires a template');
        const itemName = validId(item.as);
        const indexName = item.index === undefined ? undefined : validId(item.index);
        if (indexName === itemName || [itemName, indexName].some(name =>
          name !== undefined && (Object.hasOwn(state, name) || Object.hasOwn(context.locals, name)))) {
          fail('map variable shadows an existing variable');
        }
        return collection.map((entry, index) => {
          const locals = { ...context.locals, [itemName]: entry };
          if (indexName) locals[indexName] = index;
          // Named data may depend on the local item, so it must not reuse
          // another iteration's cached result. The recursion guard is shared.
          return expand(item.template, { ...context, locals, cache: new Map() }, depth + 1, budget);
        });
      }
      case '$op':
        allowed(item,['$op','args'],'operation');
        if (!Array.isArray(item.args)) fail('operation requires args');
        return resolveOperation(item.$op,item.args.map(next));
      case '$format':
        allowed(item,['$format','value'],'format');
        return formatted(next(item.value),item.$format);
      case '$concat': {
        allowed(item,['$concat'],'concat');
        if (!Array.isArray(item.$concat)) fail('concat requires an array');
        return item.$concat.map((part) => {
          const resolved = next(part);
          if (typeof resolved !== 'string' && typeof resolved !== 'number' && typeof resolved !== 'boolean') fail('concat requires strings or numbers');
          return String(resolved);
        }).join('');
      }
      case '$mask': {
        allowed(item,['$mask','pick'],'mask expression');
        const id=validId(item.$mask);
        const control=context.controls.find(entry=>entry.id===id);
        if(!control||(control.kind!=='bits'&&control.kind!=='blocks')) fail('expected mask control: '+id);
        return maskProjection(control,state[id],item.pick);
      }
      case '$numbers': {
        allowed(item,['$numbers','pick','rowOffset','columnOffset'],'number grid expression');
        const id=validId(item.$numbers);
        const control=context.controls.find(entry=>entry.id===id);
        if (!control || (control.kind!=='array' && control.kind!=='matrix')) fail('expected an array or matrix control: '+id);
        const grid=readNumberGrid(control,state[id]);
        const window=Object.hasOwn(context.windows,id)?context.windows[id]:undefined;
        const rowOffset=item.rowOffset===undefined?(item.pick==='transpose'?window?.columnOffset:window?.rowOffset)??0:finite(next(item.rowOffset),'row offset');
        const columnOffset=item.columnOffset===undefined?(item.pick==='transpose'?window?.rowOffset:window?.columnOffset)??0:finite(next(item.columnOffset),'column offset');
        switch (item.pick) {
          case 'grid': return numberGridDiagram(grid,control.kind==='array',rowOffset,columnOffset);
          case 'transpose': return numberGridDiagram(transposeNumberGrid(grid),false,rowOffset,columnOffset);
          case 'rows': return grid.length;
          case 'columns': return grid[0].length;
          case 'length': return grid.length*grid[0].length;
          case 'sum': return grid.flat().reduce((a,b)=>a+b,0);
          default: return fail('unknown number grid projection');
        }
      }
      case '$fields':
      case '$fieldCode': {
        const directive = directives[0];
        allowed(item,[directive],'field expression');
        const id = validId(item[directive]);
        const control = context.controls.find((entry) => entry.id === id);
        if (!control || control.kind !== 'fields') fail('expected a fields control: ' + id);
        return directive === '$fields' ? fieldsForLayout(control,state[id]) : fieldDeclarations(control,state[id]);
      }
      case '$layout': {
        allowed(item,['$layout','pick'],'layout');
        const raw = next(item.$layout);
        if (!Array.isArray(raw)) fail('layout requires a field array');
        const fields = raw.map((field): Field => {
          const f = object(field,'field');
          allowed(f,['id','name','size','alignment','tone','style'],'field');
          return {id:f.id===undefined?undefined:validId(f.id),name:text(f.name,'field name'),size:finite(f.size,'field size'),alignment:finite(f.alignment,'field alignment'),
            tone:f.tone === undefined ? undefined : text(f.tone,'field tone'),style:f.style === undefined ? undefined : object(f.style,'field style')};
        });
        const layout = computeMemoryLayout(fields);
        switch (item.pick) {
          case 'size': return layout.size;
          case 'alignment': return layout.alignment;
          case 'padding': return layout.padding;
          case 'segments': return layout.segments;
          default: return fail('layout pick must be size, alignment, padding or segments');
        }
      }
      default: return fail('unknown template directive ' + directives[0]);
    }
  }
  const result = Object.fromEntries(Object.entries(item).map(([key, child]) => [key,next(child)]));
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

function createContext(input: JsonObject, overrides: State, windows: NumberWindows): Context {
  const controls = controlsFrom(input.controls);
  const state = getState(controls, overrides);
  const data = input.data === undefined ? {} : object(input.data, 'data');
  if (Object.keys(data).length > 64) fail('at most 64 named data entries');
  for (const key of Object.keys(data)) validId(key);
  return { state, controls, windows, data, locals: Object.create(null), cache: new Map(), active: new Set() };
}

/** Evaluate a data expression using the same rules as diagram rendering. */
export function evaluateExpression(source: string, state: State, expression: unknown): unknown {
  return expand(expression, createContext(root(source), state, {}), 0, { remaining: 16000 });
}

export type ControlAvailability = { visible: boolean; enabled: boolean };

/** Conditions affect user interaction, not the lifetime of the stored value.
 * A hidden control can still be used by expressions or an explicit action. */
export function getControlAvailability(source: string, state: State, control: Control): ControlAvailability {
  return {
    visible: control.visibleWhen === undefined || boolean(evaluateExpression(source, state, control.visibleWhen)),
    enabled: control.enabledWhen === undefined || boolean(evaluateExpression(source, state, control.enabledWhen))
  };
}

/** Resolve one state into a plain, validated-by-renderer diagram JSON. */
export function materializeDiagram(source: string, overrides: State = {}, windows: NumberWindows = {}): string {
  const input = root(source);
  const { $schema: _schema, controls: _controls, data: _data, actions: _actions, shared: _shared, ...diagram } = input;
  const resolved = lowerComponents(resolveNamedStyles(expand(diagram, createContext(input, overrides, windows), 0, { remaining: 16000 })));
  // References may share a subtree. Bound serialization too, so a graph of
  // repeated references cannot expand into an unbounded JSON document.
  let remaining = 64000;
  const result = JSON.stringify(resolved,(key,value) => {
    remaining -= key.length + (typeof value === 'string' ? value.length : 8);
    if (remaining < 0) fail('expanded diagram exceeds size limit');
    return value;
  });
  if (result.length > 32000) fail('expanded diagram exceeds 32,000 characters');
  return result;
}
