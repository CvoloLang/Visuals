import { validateStyle } from '../styles.ts';
import { parseInspector } from '../inspector-model.ts';
import { parseCodeBlock } from '../code-block.ts';
import { iconNames } from '../icons.ts';
import type { Diagram, Element, Edge, Kind, Segment, Style } from './types.ts';
import { fail } from './validation.ts';
import { parseMotion } from './motion.ts';
import { parseVector, vectorKinds } from './vectors.ts';
import { parseRaster } from './raster.ts';
import { layoutMath } from './math.ts';

/** Validate the materialized document before any geometry is calculated. */
const tones = ['neutral', 'owner', 'read', 'write', 'success', 'error'] as const;
const sides = ['top', 'right', 'bottom', 'left'] as const;
const kinds = ['row', 'column', 'group', 'node', 'cells', 'text', 'space', 'memory-layout', 'bar', 'divider', 'metric', 'ellipse', 'icon', 'code', 'grid', 'canvas', 'rect', 'circle', 'image', 'math', ...vectorKinds] as const;
const aligns = ['start', 'center', 'end'] as const;

function record(value: unknown, name: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(name + ' must be an object');
  return value as Record<string, unknown>;
}

function keys(object: Record<string, unknown>, allowed: string[], name: string) {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) fail(name + ': unknown property ' + key);
  }
}

function string(value: unknown, name: string, limit = 240): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.length > limit || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) {
    fail(name + ' must be a string of at most ' + limit + ' characters');
  }
  return value;
}

function number(value: unknown, name: string, min: number, max: number): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(name + ' must be a number between ' + min + ' and ' + max);
  }
  return value;
}

function choice<T extends string>(value: unknown, options: readonly T[], name: string): T | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !options.includes(value as T)) fail(name + ': expected ' + options.join(', '));
  return value as T;
}

function identifier(value: unknown, name: string): string | undefined {
  const id = string(value, name, 64);
  if (id !== undefined && !/^[a-zA-Z][a-zA-Z0-9_.-]*$/.test(id)) fail(name + ': invalid identifier');
  return id;
}

function parseStyle(value: unknown): Style {
  if (value === undefined) return {};
  const item = record(value, 'style');
  return validateStyle(Object.fromEntries(Object.entries(item).filter(([, property]) => property !== undefined))) as Style;
}

function parseSegments(value: unknown, kind: Kind): Segment[] {
  if (kind !== 'memory-layout') {
    if (value !== undefined) fail('segments requires memory-layout');
    return [];
  }
  if (!Array.isArray(value) || value.length < 1 || value.length > 64) fail('memory-layout requires 1–64 segments');
  const ids = new Set<string>();
  return value.map((entry) => {
    const item = record(entry, 'segment');
    keys(item, ['name', 'bytes', 'tone', 'style', 'padding', 'id', 'link', 'description', 'inspector'], 'segment');
    const bytes = number(item.bytes, 'segment.bytes', 1, 4096);
    if (bytes === undefined || !Number.isInteger(bytes)) fail('segment.bytes must be a positive integer');
    if (item.padding !== undefined && typeof item.padding !== 'boolean') fail('segment.padding must be boolean');
    const id = identifier(item.id, 'segment.id');
    if (id && ids.has(id)) fail('duplicate segment id ' + id);
    if (id) ids.add(id);
    return { id, inspector: parseInspector(item.inspector), link: identifier(item.link, 'segment.link'), description: string(item.description, 'segment.description', 400), name: string(item.name, 'segment.name', 80) ?? '', bytes,
      tone: choice(item.tone, tones, 'segment.tone') ?? 'neutral',
      style: parseStyle(item.style), padding: item.padding === true };
  });
}

export function parse(source: string): Diagram {
  if (source.length > 32000) fail('source exceeds 32,000 characters');
  let raw: unknown;
  try { raw = JSON.parse(source); }
  catch (error) { fail(error instanceof Error ? error.message : 'invalid JSON'); }
  const root = record(raw, 'root');
  keys(root, ['title', 'caption', 'body', 'edges', 'width', 'style', 'align', 'motion'], 'root');
  const ids = new Set<string>();
  let count = 0;

  function element(value: unknown, depth: number, location: string, parent?: Kind): Element {
    try {
      return parseElement(value, depth, location, parent);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      if (message.startsWith('Diagram at ')) throw cause;
      throw new Error('Diagram at ' + location + ': ' + message.replace(/^Diagram: /, ''), { cause });
    }
  }

  function parseElement(value: unknown, depth: number, location: string, parent?: Kind): Element {
    if (++count > 60 || depth > 10) fail('maximum 60 elements and 10 nesting levels');
    const item = record(value, 'element');
    keys(item, ['kind', 'icon', 'language', 'lineNumbers', 'highlightLines', 'codeTokens', 'id', 'link', 'description', 'inspector', 'title', 'code', 'text', 'tone', 'moved', 'width', 'height', 'gap', 'align', 'stretch', 'columns', 'children', 'style', 'segments', 'scale', 'value', 'max', 'orientation', 'action', 'pressed', 'x', 'y', 'points', 'commands', 'startAngle', 'sweepAngle', 'src', 'alt', 'fit', 'latex'], 'element');
    const kind = choice(item.kind, kinds, 'kind');
    if (!kind) fail('element kind is required');
    const id = identifier(item.id, 'id');
    const vector = parseVector(kind, item);
    if (kind !== 'image' && ['src', 'alt', 'fit'].some(key => item[key] !== undefined)) fail('src, alt and fit require image');
    const raster = kind === 'image' ? parseRaster(item) : undefined;
    if (raster && ['gap', 'align', 'moved', 'scale', 'value', 'max', 'code', 'text'].some(key => item[key] !== undefined)) fail('unsupported image property');
    const style = parseStyle(item.style);
    if (raster && Object.keys(style).some(key => !['color', 'stroke', 'strokeOpacity', 'strokeWidth', 'dashed'].includes(key))) {
      fail('image style accepts border properties only');
    }
    if (kind !== 'math' && item.latex !== undefined) fail('latex requires kind math');
    const latex = kind === 'math' ? string(item.latex, 'latex', 512) : undefined;
    if (kind === 'math' && (!latex || ['code', 'text', 'moved', 'segments', 'value', 'max', 'scale', 'gap', 'stretch'].some(key => item[key] !== undefined))) {
      fail('math requires latex and accepts no ordinary text or container properties');
    }
    const math = latex === undefined ? undefined : layoutMath(latex, style.fontSize ?? 22);
    const shape = kind === 'rect' || kind === 'circle';
    const x = number(item.x, 'x', 0, 1200);
    const y = number(item.y, 'y', 0, 800);
    if (parent === 'canvas' ? x === undefined || y === undefined : x !== undefined || y !== undefined) {
      fail('x and y are required only on direct canvas children');
    }
    const width = number(item.width, 'width', 8, 1200);
    const height = number(item.height, 'height', 0, 800);
    if (raster && (width === undefined || height === undefined || height < 8)) fail('image requires positive width and height');
    if (shape && (width === undefined || (kind === 'rect' ? height === undefined || height < 8 : height !== undefined || width > 800))) {
      fail('rect requires width and positive height; circle requires width (diameter) only');
    }
    if ((shape || vector) && (item.code !== undefined || item.text !== undefined)) fail('geometric shapes accept title as an accessible label, not text or code');
    if (kind === 'canvas' && ['id', 'title', 'text', 'code', 'style', 'link', 'description', 'inspector', 'action', 'pressed', 'gap', 'align', 'tone', 'moved'].some(key => item[key] !== undefined)) {
      fail('canvas is an unframed coordinate container; add a child for visible content');
    }
    const action = string(item.action, 'action', 120);
    if (action !== undefined && (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(action) ||
      (kind !== 'node' && !shape && !vector && !raster) || !id || item.inspector !== undefined || item.link !== undefined ||
      item.description !== undefined)) fail('action requires a keyed node or shape without inspection');
    if (item.pressed !== undefined && (!action || typeof item.pressed !== 'boolean')) {
      fail('pressed requires an action and a boolean');
    }
    if (id) {
      if (ids.has(id)) fail('duplicate id ' + id);
      ids.add(id);
    }
    if (item.moved !== undefined && typeof item.moved !== 'boolean') fail('moved must be boolean');
    if (item.children !== undefined && !Array.isArray(item.children)) fail('children must be an array');
    const children = (item.children as unknown[] | undefined ?? []).map((child, index) => element(child, depth + 1, location + '.children[' + index + ']', kind));
    const container = ['row', 'column', 'group', 'cells', 'ellipse', 'grid', 'canvas'].includes(kind);
    if (container && !children.length) fail(kind + ' requires children');
    if (!container && children.length) fail(kind + ' cannot contain children');
    if (kind === 'cells' && children.some((child) => child.kind !== 'node')) fail('cells accepts only node children');
    if (item.stretch !== undefined && (typeof item.stretch !== 'boolean' || !['column', 'group'].includes(kind))) fail('stretch requires a column or group and a boolean');
    const columns = number(item.columns, 'columns', 1, 12);
    if (kind === 'grid' ? columns === undefined || !Number.isInteger(columns) : columns !== undefined) fail('grid requires integer columns');
    if (kind === 'space' && id) fail('a space cannot have an id');
    const codeBlock = kind === 'code' ? parseCodeBlock(item) : undefined;
    if (!codeBlock && ['language', 'lineNumbers', 'highlightLines', 'codeTokens'].some(key => item[key] !== undefined)) fail('code options require kind code');
    const icon = choice(item.icon, iconNames, 'icon');
    if (kind === 'icon' ? !icon : icon !== undefined) fail('icon name requires kind icon');
    const orientation = choice(item.orientation, ['horizontal', 'vertical'], 'orientation');
    if (orientation !== undefined && kind !== 'memory-layout' && kind !== 'bar') fail('orientation requires memory-layout or bar');
    const segments = parseSegments(item.segments, kind);
    const plotValue = number(item.value, 'value', 0, Number.MAX_SAFE_INTEGER);
    const max = number(item.max, 'max', 0.000001, Number.MAX_SAFE_INTEGER);
    if (kind === 'bar' && (plotValue === undefined || max === undefined || plotValue > max)) fail('bar requires 0 <= value <= max');
    return {
      kind, icon, codeBlock, id, action, pressed: item.pressed as boolean | undefined, inspector: parseInspector(item.inspector), link: identifier(item.link, 'element.link'), description: string(item.description, 'element.description', 400), children, segments, orientation, value: plotValue, max, scale: number(item.scale, 'scale', 4, 120),
      title: string(item.title, 'title'), code: string(item.code, 'code', 2048), text: string(item.text, 'text'),
      tone: choice(item.tone, tones, 'tone') ?? 'neutral', style,
      moved: item.moved === true,
      width, height, vector, raster, math, latex, position: x === undefined ? undefined : { x, y: y! },
      gap: number(item.gap, 'gap', 0, 160) ?? (kind === 'cells' ? 0 : 18),
      align: choice(item.align, aligns, 'align') ?? 'center', stretch: item.stretch === true, columns
    };
  }

  const body = element(root.body, 0, 'body');
  if (root.edges !== undefined && !Array.isArray(root.edges)) fail('edges must be an array');
  const rawEdges = root.edges as unknown[] | undefined ?? [];
  if (rawEdges.length > 40) fail('maximum 40 edges');
  const edges = rawEdges.map((value): Edge => {
    const edge = record(value, 'edge');
    keys(edge, ['from', 'to', 'tone', 'fromSide', 'toSide', 'style', 'label', 'arrow', 'gap', 'mode'], 'edge');
    if (edge.arrow !== undefined && typeof edge.arrow !== 'boolean') fail('edge.arrow must be boolean');
    const from = identifier(edge.from, 'from');
    const to = identifier(edge.to, 'to');
    if (!from || !to || !ids.has(from) || !ids.has(to)) fail('edge references an unknown id');
    if (from === to) fail('self-edges are not supported');
    return { from, to, mode: choice(edge.mode, ['orthogonal', 'straight', 'rounded', 'bezier'], 'edge.mode'), tone: choice(edge.tone, tones, 'edge tone') ?? 'owner', style: parseStyle(edge.style), label: string(edge.label, 'edge.label', 80), arrow: edge.arrow !== false, gap: number(edge.gap, 'edge.gap', 0, 24) ?? (edge.arrow === false ? 0 : 5),
      fromSide: choice(edge.fromSide, sides, 'fromSide'), toSide: choice(edge.toSide, sides, 'toSide') };
  });
  return { title: string(root.title, 'title') ?? '', caption: string(root.caption, 'caption', 400) ?? '', align: choice(root.align, ['left', 'center', 'right'], 'root.align'), width: number(root.width, 'width', 320, 1600), style: parseStyle(root.style), body, edges, motion: parseMotion(root.motion, body, edges) };
}
