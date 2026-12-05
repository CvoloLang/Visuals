import { resolveNamedStyles } from '../styles.ts';
import { lowerComponents } from '../components.ts';
import { fieldsForLayout, fieldDeclarations } from '../field-editor.ts';
import { readNumberGrid, transposeNumberGrid, numberGridDiagram } from '../number-editor.ts';
import { maskProjection } from '../mask-editor.ts';
import { resolveOperation, boolean } from '../state-expressions.ts';
import { fail, object, text, finite, root, validId, allowed, type JsonObject } from './source.ts';
import { readControlDefinitions, getState, type State, type Control, type NumberWindows } from './controls.ts';
import { computeMemoryLayout, type Field } from './memory-layout.ts';
import { lowerPrimitiveLayout } from './primitive-layouts.ts';

function formatted(value: unknown, format: unknown, digits?: unknown): string {
  const n = finite(value,'formatted value');
  if (digits !== undefined) {
    if (format !== 'number' || typeof digits !== 'number' || !Number.isInteger(digits) || digits < 0 || digits > 6) {
      fail('digits requires number format and an integer between 0 and 6');
    }
    return n.toFixed(digits);
  }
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

type Context = {
  locals: Record<string, unknown>;
  state: State;
  controls: Control[];
  windows: NumberWindows;
  data: JsonObject;
  cache: Map<string, unknown>;
  active: Set<string>;
};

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
      case '$map':
      case '$filter': {
        const directive = directives[0];
        const filtering = directive === '$filter';
        const operation = filtering ? 'filter' : 'map';
        allowed(item, [directive, 'as', 'index', 'template'], operation);
        const collection = next(item[directive]);
        if (!Array.isArray(collection) || collection.length > 128) fail(operation + ' requires an array of at most 128 items');
        if (!Object.hasOwn(item, 'template')) fail(operation + ' requires a template');
        const itemName = validId(item.as);
        const indexName = item.index === undefined ? undefined : validId(item.index);
        if (indexName === itemName || [itemName, indexName].some(name =>
          name !== undefined && (Object.hasOwn(state, name) || Object.hasOwn(context.locals, name)))) {
          fail('map variable shadows an existing variable');
        }
        const transform = (entry: unknown, index: number) => {
          const locals = { ...context.locals, [itemName]: entry };
          if (indexName) locals[indexName] = index;
          // Named data may depend on the local item, so it must not reuse
          // another iteration's cached result. The recursion guard is shared.
          return expand(item.template, { ...context, locals, cache: new Map() }, depth + 1, budget);
        };
        return filtering ? collection.filter((entry, index) => boolean(transform(entry, index))) : collection.map(transform);
      }
      case '$op':
        allowed(item,['$op','args'],'operation');
        if (!Array.isArray(item.args)) fail('operation requires args');
        return resolveOperation(item.$op,item.args.map(next));
      case '$format':
        allowed(item,['$format','value','digits'],'format');
        return formatted(next(item.value),item.$format,item.digits);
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
      case '$numbers':
        return expandNumberGrid(item, context, next);
      case '$fields':
      case '$fieldCode': {
        const directive = directives[0];
        allowed(item,[directive],'field expression');
        const id = validId(item[directive]);
        const control = context.controls.find((entry) => entry.id === id);
        if (!control || control.kind !== 'fields') fail('expected a fields control: ' + id);
        return directive === '$fields' ? fieldsForLayout(control,state[id]) : fieldDeclarations(control,state[id]);
      }
      case '$layout':
        return expandMemoryLayout(item, next);
      default: return fail('unknown template directive ' + directives[0]);
    }
  }
  const result = Object.fromEntries(Object.entries(item).map(([key, child]) => [key,next(child)]));
  return lowerPrimitiveLayout(result);
}

/** Matrix windows follow the visible orientation, not the stored row order. */
function expandNumberGrid(item: JsonObject, context: Context, next: (value: unknown) => unknown): unknown {
  allowed(item, ['$numbers', 'pick', 'rowOffset', 'columnOffset'], 'number grid expression');
  const id = validId(item.$numbers);
  const control = context.controls.find(entry => entry.id === id);
  if (!control || (control.kind !== 'array' && control.kind !== 'matrix')) {
    fail('expected an array or matrix control: ' + id);
  }

  const grid = readNumberGrid(control, context.state[id]);
  const window = Object.hasOwn(context.windows, id) ? context.windows[id] : undefined;
  const transposed = item.pick === 'transpose';
  const defaultRowOffset = (transposed ? window?.columnOffset : window?.rowOffset) ?? 0;
  const defaultColumnOffset = (transposed ? window?.rowOffset : window?.columnOffset) ?? 0;
  const rowOffset = item.rowOffset === undefined ? defaultRowOffset : finite(next(item.rowOffset), 'row offset');
  const columnOffset = item.columnOffset === undefined ? defaultColumnOffset : finite(next(item.columnOffset), 'column offset');

  switch (item.pick) {
    case 'grid': return numberGridDiagram(grid, control.kind === 'array', rowOffset, columnOffset);
    case 'transpose': return numberGridDiagram(transposeNumberGrid(grid), false, rowOffset, columnOffset);
    case 'rows': return grid.length;
    case 'columns': return grid[0].length;
    case 'length': return grid.length * grid[0].length;
    case 'sum': return grid.flat().reduce((a, b) => a + b, 0);
    default: return fail('unknown number grid projection');
  }
}

function expandMemoryLayout(item: JsonObject, next: (value: unknown) => unknown): unknown {
  allowed(item, ['$layout', 'pick'], 'layout');
  const raw = next(item.$layout);
  if (!Array.isArray(raw)) fail('layout requires a field array');

  const fields = raw.map((field): Field => {
    const value = object(field, 'field');
    allowed(value, ['id', 'name', 'size', 'alignment', 'tone', 'style'], 'field');
    return {
      id: value.id === undefined ? undefined : validId(value.id),
      name: text(value.name, 'field name'),
      size: finite(value.size, 'field size'),
      alignment: finite(value.alignment, 'field alignment'),
      tone: value.tone === undefined ? undefined : text(value.tone, 'field tone'),
      style: value.style === undefined ? undefined : object(value.style, 'field style')
    };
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

function createContext(input: JsonObject, overrides: State, windows: NumberWindows): Context {
  const controls = readControlDefinitions(input);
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
  const context = createContext(input, overrides, windows);
  const expanded = expand(diagram, context, 0, { remaining: 16000 });
  const styled = resolveNamedStyles(expanded);
  const resolved = lowerComponents(styled);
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
