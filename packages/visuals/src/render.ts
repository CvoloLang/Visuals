import { validateStyle } from './styles.ts';
import { parseInspector, type InspectorDetails } from './inspector-model.ts';
import { renderPlayback } from './playback.ts';
import { parseCodeBlock, codeBlockSize, paintCodeBlock } from './code-block.ts';
import { iconNames, paintIcon, type VisualIcon } from './icons.ts';
import { getSharedScope } from './shared-state.ts';
import { getActions, isActionEnabled } from './state-actions.ts';
import { renderMaskEditor } from './mask-editor-view.ts';
import { renderNumberEditor } from './number-editor-view.ts';
import { renderFieldEditor } from './field-editor-view.ts';
import { getControls, getState, getVariants, getControlAvailability, materializeDiagram, type State, type Control, type NumberWindows } from './model.ts';

/**
 * Declarative documentation diagrams. No browser, font measurement API,
 * third-party layout dependency or author-supplied HTML is required.
 * The same layout is used for the embedded figure and standalone SVG.
 */

type Kind = 'row' | 'column' | 'group' | 'node' | 'cells' | 'text' | 'space' | 'memory-layout' | 'bar' | 'divider' | 'metric' | 'ellipse' | 'icon' | 'code' | 'grid';
type Tone = 'neutral' | 'owner' | 'read' | 'write' | 'success' | 'error';
type Side = 'top' | 'right' | 'bottom' | 'left';
type Align = 'start' | 'center' | 'end';
type Theme = 'book' | 'light' | 'dark';

type Style = {
  color?: string; fill?: string; stroke?: string; textColor?: string;
  fillOpacity?: number; strokeOpacity?: number; strokeWidth?: number;
  radius?: number; fontSize?: number; valueSize?: number; padding?: number; dashed?: boolean; textAlign?: Align;
};
type Segment = { inspector?: InspectorDetails; id?: string; link?: string; description?: string; name: string; bytes: number; tone: Tone; style: Style; padding: boolean };
type Element = {
  kind: Kind;
  icon?: VisualIcon;
  codeBlock?: ReturnType<typeof parseCodeBlock>;
  inspector?: InspectorDetails;
  id?: string;
  link?: string;
  description?: string;
  title?: string;
  code?: string;
  text?: string;
  tone: Tone;
  style: Style;
  segments: Segment[];
  scale?: number;
  value?: number;
  max?: number;
  moved: boolean;
  width?: number;
  height?: number;
  gap: number;
  align: Align;
  stretch: boolean;
  columns?: number;
  children: Element[];
};
type Edge = { from: string; to: string; tone: Tone; style: Style; label?: string; arrow: boolean; gap: number; fromSide?: Side; toSide?: Side };
type Diagram = { title: string; caption: string; align?: 'left' | 'center' | 'right'; width?: number; style: Style; body: Element; edges: Edge[] };
type Point = { x: number; y: number };
type Rect = Point & { w: number; h: number };
type TextLine = { value: string; size: number; mono: boolean; strong: boolean; muted: boolean; strike: boolean };
type Layout = { element: Element; bounds: Rect; lines: TextLine[]; children: Layout[] };
type Palette = Record<Tone | 'foreground' | 'muted' | 'background' | 'frame', string>;

const tones = ['neutral', 'owner', 'read', 'write', 'success', 'error'] as const;
const sides = ['top', 'right', 'bottom', 'left'] as const;
const kinds = ['row', 'column', 'group', 'node', 'cells', 'text', 'space', 'memory-layout', 'bar', 'divider', 'metric', 'ellipse', 'icon', 'code', 'grid'] as const;
const aligns = ['start', 'center', 'end'] as const;

const light: Palette = {
  foreground: '#27272a', muted: '#52525b', background: '#ffffff', frame: '#d4d4d8',
  neutral: '#71717a', owner: '#7c3aed', read: '#2563eb', write: '#b45309',
  success: '#15803d', error: '#b91c1c'
};
const dark: Palette = {
  foreground: '#e4e4e7', muted: '#a1a1aa', background: '#09090b', frame: '#3f3f46',
  neutral: '#71717a', owner: '#8b5cf6', read: '#60a5fa', write: '#f59e0b',
  success: '#4ade80', error: '#f87171'
};

function fail(message: string): never {
  throw new Error('Diagram: ' + message);
}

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

function hex(value: unknown, name: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})(?![\s\S])/i.test(value)) {
    fail(name + ': expected a hex color');
  }
  return value;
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

function parse(source: string): Diagram {
  if (source.length > 32000) fail('source exceeds 32,000 characters');
  let raw: unknown;
  try { raw = JSON.parse(source); }
  catch (error) { fail(error instanceof Error ? error.message : 'invalid JSON'); }
  const root = record(raw, 'root');
  keys(root, ['title', 'caption', 'body', 'edges', 'width', 'style', 'align'], 'root');
  const ids = new Set<string>();
  let count = 0;

  function element(value: unknown, depth: number, location: string): Element {
    try {
      return parseElement(value, depth, location);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      if (message.startsWith('Diagram at ')) throw cause;
      throw new Error('Diagram at ' + location + ': ' + message.replace(/^Diagram: /, ''), { cause });
    }
  }

  function parseElement(value: unknown, depth: number, location: string): Element {
    if (++count > 60 || depth > 10) fail('maximum 60 elements and 10 nesting levels');
    const item = record(value, 'element');
    keys(item, ['kind', 'icon', 'language', 'lineNumbers', 'highlightLines', 'codeTokens', 'id', 'link', 'description', 'inspector', 'title', 'code', 'text', 'tone', 'moved', 'width', 'height', 'gap', 'align', 'stretch', 'columns', 'children', 'style', 'segments', 'scale', 'value', 'max'], 'element');
    const kind = choice(item.kind, kinds, 'kind');
    if (!kind) fail('element kind is required');
    const id = identifier(item.id, 'id');
    if (id) {
      if (ids.has(id)) fail('duplicate id ' + id);
      ids.add(id);
    }
    if (item.moved !== undefined && typeof item.moved !== 'boolean') fail('moved must be boolean');
    if (item.children !== undefined && !Array.isArray(item.children)) fail('children must be an array');
    const children = (item.children as unknown[] | undefined ?? []).map((child, index) => element(child, depth + 1, location + '.children[' + index + ']'));
    const container = ['row', 'column', 'group', 'cells', 'ellipse', 'grid'].includes(kind);
    if (container && !children.length) fail(kind + ' requires children');
    if (!container && children.length) fail(kind + ' cannot contain children');
    if (kind === 'grid' && children.some(child => child.kind !== 'node')) fail('grid accepts only node children');
    if (kind === 'cells' && children.some((child) => child.kind !== 'node')) fail('cells accepts only node children');
    if (item.stretch !== undefined && (typeof item.stretch !== 'boolean' || !['column', 'group'].includes(kind))) fail('stretch requires a column or group and a boolean');
    const columns = number(item.columns, 'columns', 1, 6);
    if (kind === 'grid' ? columns === undefined || !Number.isInteger(columns) : columns !== undefined) fail('grid requires integer columns');
    if (kind === 'space' && id) fail('a space cannot have an id');
    const codeBlock = kind === 'code' ? parseCodeBlock(item) : undefined;
    if (!codeBlock && ['language', 'lineNumbers', 'highlightLines', 'codeTokens'].some(key => item[key] !== undefined)) fail('code options require kind code');
    const icon = choice(item.icon, iconNames, 'icon');
    if (kind === 'icon' ? !icon : icon !== undefined) fail('icon name requires kind icon');
    const segments = parseSegments(item.segments, kind);
    const plotValue = number(item.value, 'value', 0, Number.MAX_SAFE_INTEGER);
    const max = number(item.max, 'max', 0.000001, Number.MAX_SAFE_INTEGER);
    if (kind === 'bar' && (plotValue === undefined || max === undefined || plotValue > max)) fail('bar requires 0 <= value <= max');
    return {
      kind, icon, codeBlock, id, inspector: parseInspector(item.inspector), link: identifier(item.link, 'element.link'), description: string(item.description, 'element.description', 400), children, segments, value: plotValue, max, scale: number(item.scale, 'scale', 4, 120),
      title: string(item.title, 'title'), code: string(item.code, 'code', 2048), text: string(item.text, 'text'),
      tone: choice(item.tone, tones, 'tone') ?? 'neutral', style: parseStyle(item.style),
      moved: item.moved === true,
      width: number(item.width, 'width', 8, 1200), height: number(item.height, 'height', 0, 800),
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
    keys(edge, ['from', 'to', 'tone', 'fromSide', 'toSide', 'style', 'label', 'arrow', 'gap'], 'edge');
    if (edge.arrow !== undefined && typeof edge.arrow !== 'boolean') fail('edge.arrow must be boolean');
    const from = identifier(edge.from, 'from');
    const to = identifier(edge.to, 'to');
    if (!from || !to || !ids.has(from) || !ids.has(to)) fail('edge references an unknown id');
    if (from === to) fail('self-edges are not supported');
    return { from, to, tone: choice(edge.tone, tones, 'edge tone') ?? 'owner', style: parseStyle(edge.style), label: string(edge.label, 'edge.label', 80), arrow: edge.arrow !== false, gap: number(edge.gap, 'edge.gap', 0, 24) ?? (edge.arrow === false ? 0 : 5),
      fromSide: choice(edge.fromSide, sides, 'fromSide'), toSide: choice(edge.toSide, sides, 'toSide') };
  });
  return { title: string(root.title, 'title') ?? '', caption: string(root.caption, 'caption', 400) ?? '', align: choice(root.align, ['left', 'center', 'right'], 'root.align'), width: number(root.width, 'width', 320, 1600), style: parseStyle(root.style), body, edges };
}

// Deterministic text metrics with deliberately generous glyph widths. This
// keeps server rendering independent of installed fonts; authors may widen
// a block when they need more room for an unusually wide identifier.
function textWidth(value: string, size: number, mono: boolean) {
  return [...value].reduce((width, char) => width + size * (
    mono ? .66 : /[ilI.,:;!| ]/.test(char) ? .39 : /[MW@ЖШЩЮ]/.test(char) ? .90 : .65
  ), 0);
}

function wrap(value: string, maxWidth: number, size: number, mono: boolean): string[] {
  const lines: string[] = [];
  for (const paragraph of value.split('\n')) {
    let line = '';
    for (const word of paragraph.split(/\s+/)) {
      const candidate = line ? line + ' ' + word : word;
      if (line && textWidth(candidate, size, mono) > maxWidth) {
        lines.push(line);
        line = '';
      }
      line = line ? line + ' ' + word : word;
    }
    lines.push(line);
  }
  return lines;
}

function textLines(element: Element, width: number): TextLine[] {
  const lines: TextLine[] = [];
  function add(value: string | undefined, size: number, mono: boolean, strong: boolean, muted: boolean, strike = false) {
    if (value === undefined) return;
    for (const part of (mono ? value.split('\n') : wrap(value, width, size, mono))) lines.push({ value: part, size, mono, strong, muted, strike });
  }
  add(element.title, element.style.fontSize ?? 16, false, true, false);
  add(element.code, element.style.valueSize ?? (element.kind === 'metric' ? 28 : element.style.fontSize ?? 16), true, true, element.moved, element.moved);
  add(element.text, element.style.fontSize ?? 14, false, false, true);
  return lines;
}

function linesHeight(lines: TextLine[]) {
  return lines.reduce((sum, line) => sum + line.size + 6, 0);
}

function shift(layout: Layout, x: number, y: number) {
  layout.bounds.x += x;
  layout.bounds.y += y;
  for (const child of layout.children) shift(child, x, y);
}

function elementPadding(element: Element): number {
  return element.style.padding ?? (element.kind === 'ellipse' ? 44 : element.kind === 'group' ? 18 : element.kind === 'node' ? 14 : 0);
}

/** Measure every cell against a common width, then align each row on one
 * common height. Grid width can grow to fit content instead of clipping it. */
function measureGrid(element: Element, minimumWidth: number): Layout {
  const columns = Math.min(element.columns!, element.children.length);
  const gap = element.gap;
  const children = element.children.map(child => measure(child));
  const padding = elementPadding(element);
  const cellWidth = Math.ceil(Math.max(...children.map(child => child.bounds.w),
    (Math.max(minimumWidth, element.width ?? 0) - 2 * padding - (columns - 1) * gap) / columns));
  const cells = element.children.map((child, index) =>
    children[index].bounds.w === cellWidth ? children[index] : measure(child, cellWidth));
  const cellHeight = Math.max(...cells.map(cell => cell.bounds.h));
  const rows = Math.ceil(cells.length / columns);
  for (const [index, cell] of cells.entries()) {
    // Recenter descendants if a cell needs additional vertical space.
    const extra = cellHeight - cell.bounds.h;
    for (const child of cell.children) shift(child, 0, extra / 2);
    cell.bounds.h = cellHeight;
    shift(cell, padding + index % columns * (cellWidth + gap),
      padding + Math.floor(index / columns) * (cellHeight + gap));
  }
  const w = columns * cellWidth + (columns - 1) * gap + 2 * padding;
  const h = rows * cellHeight + (rows - 1) * gap + 2 * padding;
  return { element, bounds: { x: 0, y: 0, w, h }, children: cells, lines: [] };
}

function measure(element: Element, minimumWidth = 0): Layout {
  if (element.kind === 'grid') return measureGrid(element, minimumWidth);
  const { kind } = element;
  if (element.codeBlock) {
    const size = codeBlockSize(element.codeBlock, element.style.fontSize ?? 14);
    return { element, bounds: { x: 0, y: 0, w: Math.max(minimumWidth, element.width ?? 0, size.width), h: Math.max(element.height ?? 0, size.height) }, children: [], lines: [] };
  }
  if (kind === 'icon') return { element, bounds: { x: 0, y: 0, w: element.width ?? 24, h: element.height ?? 24 }, children: [], lines: [] };
  const framed = kind === 'group' || kind === 'node' || kind === 'ellipse';
  const padding = elementPadding(element);
  const horizontal = kind === 'row' || kind === 'cells';
  let children = element.children.map((child) => measure(child));
  // A simple vertical flow of nodes should have one consistent width.
  if (kind === 'column' && children.length > 1 && children.every((child) => child.element.kind === 'node')) {
    const width = Math.max(...children.map((child) => child.bounds.w));
    children = element.children.map((child) => measure(child, width));
  }
  const gap = element.gap;
  if (kind === 'divider') return { element, bounds: { x: 0, y: 0, w: element.width ?? 320, h: element.height ?? 12 }, children, lines: [] };
  if (kind === 'memory-layout' || kind === 'bar') {
    const bytes = element.segments.reduce((sum, segment) => sum + segment.bytes, 0);
    const plotWidth = kind === 'memory-layout' ? bytes * (element.scale ?? Math.min(64, 600 / bytes)) + 24 : 320;
    const w = Math.ceil(Math.max(minimumWidth, element.width ?? 0, plotWidth));
    const lines = textLines(element, w - 24);
    const h = Math.ceil(Math.max(element.height ?? 0, linesHeight(lines) + (kind === 'memory-layout' ? 106 : 38)));
    return { element, bounds: {x: 0, y: 0, w, h}, children, lines };
  }
  if (kind === 'space') return { element, bounds: { x: 0, y: 0, w: element.width ?? 8, h: element.height ?? 24 }, children, lines: [] };

  let childWidth = horizontal
    ? children.reduce((sum, child) => sum + child.bounds.w, 0) + Math.max(0, children.length - 1) * gap
    : Math.max(0, ...children.map((child) => child.bounds.w));
  let childHeight = horizontal
    ? Math.max(0, ...children.map((child) => child.bounds.h))
    : children.reduce((sum, child) => sum + child.bounds.h, 0) + Math.max(0, children.length - 1) * gap;

  const titleSize = element.style.fontSize ?? 16;
  const codeSize = element.style.valueSize ?? (kind === 'metric' ? 28 : titleSize);
  const textSize = element.style.fontSize ?? 14;
  const codeWidth = Math.max(0, ...(element.code ?? '').split('\n').map((line) => textWidth(line, codeSize, true)));
  const naturalText = Math.max(
    textWidth(element.title ?? '', titleSize, false),
    codeWidth,
    textWidth(element.text ?? '', textSize, false)
  );
  const longestWord = Math.max(0, ...[ [element.title, titleSize, false], [element.code, codeSize, true], [element.text, textSize, false] ].flatMap(([value, size, mono]) =>
    String(value ?? '').split(/\s+/).map((word) => textWidth(word, Number(size), Boolean(mono)))));
  let w = Math.ceil(Math.max(minimumWidth, element.width ?? 0, framed && element.width === undefined ? 94 : 0,
    childWidth + 2 * padding, Math.min(naturalText, 310) + 2 * padding + 2, codeWidth + 2 * padding + 2, longestWord + 2 * padding + 2));
  if (element.stretch && children.length) {
    // A grid rounds its cell widths up. Iterate until the containing width
    // accommodates the rounded result without growing it on each pass.
    children = element.children.map((child, index) =>
      children[index].bounds.w >= w - 2 * padding ? children[index] : measure(child, w - 2 * padding));
    childWidth = Math.max(...children.map(child => child.bounds.w));
    w = Math.max(w, childWidth + 2 * padding);
    // Grids can leave up to columns-1 spare units; align all section
    // frames to the resulting common width without re-rounding their grids.
    for (const child of children) {
      if (child.element.kind === 'group' && child.bounds.w < w - 2 * padding) {
        const extra = w - 2 * padding - child.bounds.w;
        for (const nested of child.children) shift(nested, extra / 2, 0);
        child.bounds.w += extra;
      }
    }
    childHeight = children.reduce((sum, child) => sum + child.bounds.h, 0) + Math.max(0, children.length - 1) * gap;
  }
  const lines = textLines(element, Math.max(20, w - 2 * padding));
  const header = linesHeight(lines);
  const separation = header && children.length ? 12 : 0;
  const naturalHeight = header + separation + childHeight + 2 * padding;
  const h = Math.ceil(Math.max(element.height ?? 0, framed && element.height === undefined ? 52 : 0, naturalHeight));
  const roomW = w - 2 * padding;
  const roomH = h - 2 * padding - header - separation;

  // Memory cells share a height. They are laid out edge-to-edge, not as
  // individually rounded boxes, so they read as a contiguous memory block.
  if (kind === 'cells') {
    for (const child of children) child.bounds.h = childHeight;
  }
  let cursor = horizontal ? padding + (roomW - childWidth) / 2 : padding + header + separation + (roomH - childHeight) / 2;
  const alignOffset = (available: number, size: number) => element.align === 'start' ? 0 : element.align === 'end' ? available - size : (available - size) / 2;
  for (const child of children) {
    if (horizontal) {
      shift(child, cursor, padding + header + separation + alignOffset(roomH, child.bounds.h));
      cursor += child.bounds.w + gap;
    } else {
      shift(child, padding + alignOffset(roomW, child.bounds.w), cursor);
      cursor += child.bounds.h + gap;
    }
  }
  return { element, bounds: { x: 0, y: 0, w, h }, children, lines };
}

function collect(layout: Layout, result: Layout[] = []): Layout[] {
  result.push(layout);
  for (const child of layout.children) collect(child, result);
  return result;
}

function contains(outer: Rect, inner: Rect) {
  return outer.x <= inner.x && outer.y <= inner.y && outer.x + outer.w >= inner.x + inner.w && outer.y + outer.h >= inner.y + inner.h;
}

function anchor(rect: Rect, side: Side): Point {
  switch (side) {
    case 'top': return { x: rect.x + rect.w / 2, y: rect.y };
    case 'bottom': return { x: rect.x + rect.w / 2, y: rect.y + rect.h };
    case 'left': return { x: rect.x, y: rect.y + rect.h / 2 };
    case 'right': return { x: rect.x + rect.w, y: rect.y + rect.h / 2 };
  }
}

function outward(point: Point, side: Side, distance = 6): Point {
  return {
    x: point.x + (side === 'right' ? distance : side === 'left' ? -distance : 0),
    y: point.y + (side === 'bottom' ? distance : side === 'top' ? -distance : 0)
  };
}

function automaticSides(from: Rect, to: Rect): [Side, Side] {
  if (from.y + from.h <= to.y) return ['bottom', 'top'];
  if (to.y + to.h <= from.y) return ['top', 'bottom'];
  if (from.x + from.w <= to.x) return ['right', 'left'];
  if (to.x + to.w <= from.x) return ['left', 'right'];
  return ['bottom', 'top'];
}

function same(a: Point, b: Point) { return a.x === b.x && a.y === b.y; }

function simplify(points: Point[]) {
  const result: Point[] = [];
  for (const point of points) {
    if (result.length && same(result[result.length - 1], point)) continue;
    const a = result[result.length - 2], b = result[result.length - 1];
    // Remove collinear intermediate points only when the path does not turn back.
    if (a && b && ((a.x === b.x && b.x === point.x && (b.y - a.y) * (point.y - b.y) >= 0) ||
      (a.y === b.y && b.y === point.y && (b.x - a.x) * (point.x - b.x) >= 0))) result.pop();
    result.push(point);
  }
  return result;
}

function crosses(a: Point, b: Point, rect: Rect) {
  if (a.x === b.x) return a.x > rect.x && a.x < rect.x + rect.w &&
    Math.min(a.y, b.y) < rect.y + rect.h && Math.max(a.y, b.y) > rect.y;
  if (a.y === b.y) return a.y > rect.y && a.y < rect.y + rect.h &&
    Math.min(a.x, b.x) < rect.x + rect.w && Math.max(a.x, b.x) > rect.x;
  return true;
}

// Unframed annotations are soft obstacles, unlike actual memory and node
// boundaries. Use the same estimated text metrics as the painter.
function annotationBounds(layout: Layout): Rect[] {
  const { element, bounds, lines } = layout;
  if (element.kind !== 'text' && element.kind !== 'metric') return [];
  let y = bounds.y + (bounds.h - linesHeight(lines)) / 2;
  const align = element.style.textAlign ?? 'center';
  return lines.flatMap((line) => {
    const width = textWidth(line.value, line.size, line.mono);
    const x = align === 'start' ? bounds.x : align === 'end'
      ? bounds.x + bounds.w - width : bounds.x + (bounds.w - width) / 2;
    const rect = { x: x - 4, y: y - 3, w: width + 8, h: line.size + 9 };
    y += line.size + 6;
    return line.value.trim() ? [rect] : [];
  });
}

function edgeAnnotations(edge: Edge, items: Layout[]): Rect[] {
  return items.filter(({ element }) => element.id !== edge.from && element.id !== edge.to)
    .flatMap(annotationBounds);
}

function route(edge: Edge, items: Layout[], canvas: Rect): Point[] {
  const source = items.find((item) => item.element.id === edge.from)!;
  const target = items.find((item) => item.element.id === edge.to)!;
  const from = source.bounds;
  const to = target.bounds;
  const automatic = automaticSides(from, to);
  const fromSide = edge.fromSide ?? automatic[0];
  const toSide = edge.toSide ?? automatic[1];
  const start = anchor(from, fromSide);
  const end = anchor(to, toSide);
  // For composite memory regions, align the port with the incoming pointer
  // when possible. This avoids an unnecessary bend and does not imply that
  // the arrow points at any particular member of the composite value.
  if (target.element.kind === 'cells' || target.element.kind === 'group') {
    if (toSide === 'top' || toSide === 'bottom') {
      end.x = Math.max(to.x + 12, Math.min(to.x + to.w - 12, start.x));
    } else {
      end.y = Math.max(to.y + 12, Math.min(to.y + to.h - 12, start.y));
    }
  }
  const a = outward(start, fromSide), b = outward(end, toSide);
  const blockers = items.filter(({ element, bounds }) =>
    (element.kind === 'group' || element.kind === 'node' || element.kind === 'ellipse') &&
    bounds !== from && bounds !== to && !contains(bounds, from) && !contains(bounds, to) &&
    !contains(from, bounds) && !contains(to, bounds))
    .map(({ bounds }) => ({ x: bounds.x - 4, y: bounds.y - 4, w: bounds.w + 8, h: bounds.h + 8 }));
  const annotations = edgeAnnotations(edge, items);
  const corridors = [...blockers, ...annotations];
  // Try straight, elbow and corridor paths. Candidate corridors are derived
  // from obstacle boundaries; no pixel-based search or unbounded recursion.
  const xs = [(a.x + b.x) / 2, 10, canvas.w - 10, ...corridors.flatMap((r) => [r.x - 3, r.x + r.w + 3])];
  const ys = [(a.y + b.y) / 2, 10, canvas.h - 10, ...corridors.flatMap((r) => [r.y - 3, r.y + r.h + 3])];
  const middleY = (start.y + end.y) / 2;
  const centeredBranch = !edge.arrow && fromSide === 'bottom' && toSide === 'top' && start.y < end.y;
  const candidates: Point[][] = [
    ...(centeredBranch ? [[a, { x: a.x, y: middleY }, { x: b.x, y: middleY }, b]] : []),
    [a, { x: a.x, y: b.y }, b],
    [a, { x: b.x, y: a.y }, b],
    ...xs.map((x) => [a, { x, y: a.y }, { x, y: b.y }, b]),
    ...ys.map((y) => [a, { x: a.x, y }, { x: b.x, y }, b])
  ];
  const obstacles = [...blockers, from, to];
  let best: Point[] | undefined;
  let cost = Infinity;
  for (const middle of candidates) {
    const points = simplify([start, ...middle, end]);
    if (points.some((p) => p.x < 4 || p.y < 4 || p.x > canvas.w - 4 || p.y > canvas.h - 4)) continue;
    if (points.slice(1).some((point, i) => obstacles.some((rect) => crosses(points[i], point, rect)))) continue;
    const length = points.slice(1).reduce((sum, point, i) =>
      sum + Math.abs(point.x - points[i].x) + Math.abs(point.y - points[i].y), 0) + 20 * (points.length - 2);
    // Prefer clear routes when comparable, but do not create several
    // unnecessary bends just to avoid an unframed text annotation.
    const intersections = annotations.filter((rect) =>
      points.slice(1).some((point, i) => crosses(points[i], point, rect))).length;
    // Short terminal legs shrink the arrowhead and put it on the corner.
    // Prefer a corridor with room for the shaft, head and endpoint gap.
    const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    const firstLeg = distance(points[0], points[1]);
    const lastLeg = distance(points[points.length - 2], points[points.length - 1]);
    const clearance = edge.arrow && points.length > 2
      ? 4 * (Math.max(0, edge.gap + 12 - firstLeg) + Math.max(0, edge.gap + 18 - lastLeg))
      : 0;
    // Prefer a shared horizontal branch centered in the whitespace rather
    // than a short terminal leg right against a child node.
    const branchPenalty = centeredBranch && start.x !== end.x
      ? points.slice(1).reduce((sum, point, index) => {
        const previous = points[index];
        return sum + (point.y === previous.y ? Math.abs(point.y - middleY) * .25 : 0);
      }, 0) : 0;
    const score = length + intersections * 8 + clearance + branchPenalty;
    if (score < cost) { best = points; cost = score; }
  }
  if (!best) fail('cannot route ' + edge.from + ' → ' + edge.to + '; increase gaps or specify edge sides');
  return insetEdgeEndpoints(best, edge.gap);
}

/** Leave breathing room at both endpoints without rerouting the edge.
 * Cap the inset for short legs so even tightly packed nodes remain connected.
 * A straight path shares its available length between the two insets.
 */
function insetEdgeEndpoints(points: Point[], gap: number): Point[] {
  if (gap === 0 || points.length < 2) return points;
  const inset = (point: Point, neighbor: Point): Point => {
    const length = Math.abs(neighbor.x - point.x) + Math.abs(neighbor.y - point.y);
    const distance = Math.min(gap, length / (points.length === 2 ? 3 : 2));
    return {
      x: point.x + Math.sign(neighbor.x - point.x) * distance,
      y: point.y + Math.sign(neighbor.y - point.y) * distance
    };
  };
  const last = points.length - 1;
  return [inset(points[0], points[1]), ...points.slice(1, last), inset(points[last], points[last - 1])];
}

function escape(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
}

function color(theme: Theme, name: keyof Palette) {
  return theme === 'book' ? 'var(--book-diagram-' + name + ',' + light[name] + ')' :
    (theme === 'dark' ? dark : light)[name];
}

function paintText(lines: TextLine[], x: number, y: number, centered: boolean, theme: Theme, tone: Tone = 'neutral', textColor?: string, align?: Align) {
  return lines.map((line) => {
    y += line.size;
    const fill = textColor ?? (line.strike ? color(theme, 'muted') :
      line.muted ? color(theme, tone === 'error' ? 'error' : 'muted') : color(theme, 'foreground'));
    const result = '<text x="' + x + '" y="' + y + '" font-size="' + line.size +
      '" font-weight="' + (line.strong ? '600' : '400') + '" text-anchor="' + (align === 'end' ? 'end' : align === 'start' ? 'start' : centered ? 'middle' : 'start') +
      '" fill="' + fill + '"' +
      (line.mono ? ' font-family="ui-monospace, SFMono-Regular, Consolas, Liberation Mono, monospace" xml:space="preserve"' : '') +
      (line.strike ? ' text-decoration="line-through"' : '') + '>' + escape(line.value) + '</text>';
    y += 6;
    return result;
  }).join('');
}

// Groups wrap only an element's own shapes, never its descendants. This
// keeps independent animation transforms from being applied twice.
function visualGroup(content: string, theme: Theme, key: string | undefined,
  info: { link?: string; description?: string; inspector?: InspectorDetails }, label: string): string {
  if (!content) return content;
  const inspect = Boolean(info.link || info.description || info.inspector);
  const title = inspect ? '<title>' + escape(label + (info.description ? ': ' + info.description : '')) + '</title>' : '';
  if (theme !== 'book') return inspect ? '<g>' + title + content + '</g>' : content;
  if (!key && !inspect) return content;
  return '<g' + (key ? ' data-visual-key="' + escape(key) + '"' : '') +
    (inspect ? ' data-visual-inspect="" data-visual-label="' + escape(label) + '" data-visual-description="' +
      escape(info.description ?? '') + '"' + (info.link ? ' data-visual-link="' + escape(info.link) + '"' : '') +
      (info.inspector ? ' data-visual-details="' + escape(JSON.stringify(info.inspector)) + '"' : '') +
      ' tabindex="0" role="button" aria-pressed="false" aria-label="' + escape(label) + '"' : '') +
    '>' + title + content + '</g>';
}

function paint(layout: Layout, theme: Theme, cell = false): string {
  const { element, bounds: r, lines, children } = layout;
  const { kind, tone, moved } = element;
  const framed = kind === 'node' || kind === 'group' || kind === 'ellipse';
  const style = element.style;
  const accent = style.color ?? color(theme, tone);
  const stroke = style.stroke ?? accent;
  const parts: string[] = [];
  if (element.codeBlock) {
    const fontSize = style.fontSize ?? 14;
    const background = '<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h +
      '" rx="' + (style.radius ?? 8) + '" fill="' + (style.fill ?? color(theme, 'background')) +
      '" fill-opacity="' + (style.fillOpacity ?? 1) + '" stroke="' + (style.stroke ?? color(theme, 'frame')) +
      '" stroke-opacity="' + (style.strokeOpacity ?? 1) + '" stroke-width="' + (style.strokeWidth ?? 1) + '"' +
      (style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>';
    const content = paintCodeBlock(element.codeBlock, {
      x: r.x, y: r.y, width: r.w, fontSize, theme,
      foreground: style.textColor ?? color(theme, 'foreground'), muted: color(theme, 'muted'), accent
    });
    const markup = background + '<g font-size="' + fontSize +
      '" font-family="ui-monospace, SFMono-Regular, Consolas, Liberation Mono, monospace">' + content + '</g>';
    return visualGroup(markup, theme, element.id ? 'element:' + element.id : undefined,
      element, element.title ?? 'Code');
  }
  if (kind === 'icon') return visualGroup(
    paintIcon(element.icon!, r.x, r.y, r.w, r.h, accent), theme,
    element.id ? 'element:' + element.id : undefined, element, element.title ?? element.icon!
  );
  if (kind === 'divider') return '<path d="M' + r.x + ' ' + (r.y+r.h/2) + ' H' + (r.x+r.w) + '" stroke="' + (style.stroke ?? color(theme,'frame')) + '" stroke-width="' + (style.strokeWidth ?? 1) + '"/>';
  if (kind === 'memory-layout' || kind === 'bar') return paintPlot(layout, theme);
  if (kind === 'ellipse') {
    parts.push('<ellipse cx="' + (r.x+r.w/2) + '" cy="' + (r.y+r.h/2) + '" rx="' + r.w/2 + '" ry="' + r.h/2 + '" fill="' + (style.fill ?? accent) + '" fill-opacity="' + (style.fillOpacity ?? .06) + '" stroke="' + stroke + '" stroke-width="' + (style.strokeWidth ?? 1.5) + '" stroke-opacity="' + (style.strokeOpacity ?? 1) + '"' + (style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>');
  } else if (framed) {
    parts.push('<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h +
      '" rx="' + (style.radius ?? (cell ? 0 : 8)) + '" fill="' + (style.fill ?? accent) + '" fill-opacity="' + (style.fillOpacity ?? (kind === 'group' ? .035 : .085)) +
      '" stroke="' + stroke + '" stroke-opacity="' + (style.strokeOpacity ?? 1) + '" stroke-width="' + (style.strokeWidth ?? 1.5) + '"' + (moved || style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>');
  }
  if (lines.length) {
    const align = style.textAlign ?? (kind === 'group' ? 'start' : 'center');
    const y = children.length ? r.y + elementPadding(element) : r.y + (r.h - linesHeight(lines)) / 2;
    const inset = elementPadding(element);
    const x = align === 'end' ? r.x + r.w - inset : align === 'start' ? r.x + inset : r.x + r.w / 2;
    parts.push(paintText(lines, x, y, align === 'center', theme, moved ? 'error' : tone, style.textColor, align));
  }
  const own = visualGroup(parts.join(''), theme, element.id ? 'element:' + element.id : undefined,
    element, element.title ?? element.code ?? element.text ?? element.id ?? kind);
  return own + children.map(child => paint(child, theme, kind === 'cells')).join('');
}

// A byte strip is deliberately independent of ordinary node minimum widths.
// A one-byte segment is always exactly half as wide as a two-byte segment.
function paintPlot(layout: Layout, theme: Theme) {
  const { element, bounds: r, lines } = layout;
  const style = element.style;
  const accent = style.color ?? color(theme, element.tone);
  const x = r.x + 12;
  const y = r.y + linesHeight(lines) + 12;
  let result = paintText(lines, x, r.y, false, theme, element.tone, style.textColor);
  if (element.kind === 'bar') {
    const w = r.w - 24;
    result += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="16" rx="5" fill="' + color(theme,'neutral') + '" fill-opacity=".12"/>';
    result += '<rect x="' + x + '" y="' + y + '" width="' + (w * element.value! / element.max!) + '" height="16" rx="5" fill="' + (style.fill ?? accent) + '" fill-opacity="' + (style.fillOpacity ?? 1) + '"/>';
    return visualGroup(result, theme, element.id ? 'element:' + element.id : undefined, element, element.title ?? element.id ?? 'Bar');
  }
  const total = element.segments.reduce((sum, segment) => sum + segment.bytes, 0);
  const scale = element.scale ?? Math.min(64, 600 / total);
  const label = (value: string, cx: number, cy: number, size: number, fill: string, anchor = 'middle') =>
    '<text x="' + cx + '" y="' + cy + '" font-size="' + size + '" text-anchor="' + anchor + '" fill="' + fill + '">' + escape(value) + '</text>';
  let offset = 0;
  let lastLabelEnd = -Infinity;
  const finalLabelStart = x + total * scale - textWidth(String(total),12,false);
  for (const segment of element.segments) {
    const sx = x + offset * scale;
    const w = segment.bytes * scale;
    const colorValue = segment.style.color ?? color(theme, segment.tone);
    const labelWidth = textWidth(String(offset),12,false);
    if (offset === 0 || (sx >= lastLabelEnd + 5 && sx + labelWidth + 5 <= finalLabelStart)) {
      result += label(String(offset), sx, y + 8, 12, color(theme,'muted'), 'start');
      lastLabelEnd = sx + labelWidth;
    }
    let segmentMarkup = '<rect x="' + sx + '" y="' + (y+18) + '" width="' + w + '" height="54" rx="' + (segment.style.radius ?? 3) +
      '" fill="' + (segment.style.fill ?? colorValue) + '" fill-opacity="' + (segment.style.fillOpacity ?? .16) + '" stroke="' +
      (segment.style.stroke ?? colorValue) + '" stroke-opacity="' + (segment.style.strokeOpacity ?? 1) + '" stroke-width="' + (segment.style.strokeWidth ?? 1.2) +
      '"' + (segment.padding || segment.style.dashed ? ' stroke-dasharray="5 3"' : '') + '/>';
    const name = textWidth(segment.name, 14, false) <= w - 6 ? segment.name :
      textWidth(segment.name, 11, false) <= w - 6 ? segment.name : segment.name.slice(0,1);
    const textColor = segment.style.textColor ?? color(theme,'foreground');
    if (w >= 14) segmentMarkup += label(name, sx+w/2, y+40, textWidth(name,14,false) <= w-6 ? 14 : 11, textColor);
    if (w >= 28) segmentMarkup += label(segment.bytes + ' B', sx+w/2, y+59, 11, textColor);
    const key = element.id && segment.id ? 'segment:' + element.id + ':' + segment.id : undefined;
    const details = { link: segment.link, description: segment.description, inspector: segment.inspector };
    result += visualGroup(segmentMarkup, theme, key, details, segment.name + ' · ' + offset + ' B · ' + segment.bytes + ' B');
    offset += segment.bytes;
  }
  result += label(String(total), x+total*scale, y+8, 12, color(theme,'muted'), 'end');
  return result;
}

/** Hide only the parts of a shaft behind text, not the underlying diagram.
 * Geometric clipping avoids opaque backgrounds and document-wide SVG IDs.
 */
function visibleShaft(points: Point[], annotations: Rect[]): Point[][] {
  if (!annotations.some((rect) => points.slice(1).some((p, i) => crosses(points[i], p, rect)))) {
    return [points];
  }
  const result: Point[][] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const vertical = a.x === b.x;
    const start = vertical ? a.y : a.x;
    const end = vertical ? b.y : b.x;
    const length = Math.abs(end - start);
    if (!length) continue;
    const direction = Math.sign(end - start);
    const pointAt = (distance: number): Point => vertical
      ? { x: a.x, y: start + direction * distance }
      : { x: start + direction * distance, y: a.y };
    const hidden = annotations.filter((rect) => crosses(a, b, rect)).map((rect) => {
      const low = vertical ? rect.y : rect.x;
      const high = low + (vertical ? rect.h : rect.w);
      return {
        from: Math.max(0, Math.min((low - start) * direction, (high - start) * direction)),
        to: Math.min(length, Math.max((low - start) * direction, (high - start) * direction))
      };
    }).sort((a, b) => a.from - b.from);
    function append(from: number, to: number) {
      if (to <= from) return;
      const first = pointAt(from), last = pointAt(to);
      const previous = result[result.length - 1];
      if (previous && same(previous[previous.length - 1], first)) previous.push(last);
      else result.push([first, last]);
    }
    let cursor = 0;
    for (const interval of hidden) {
      append(cursor, interval.from);
      cursor = Math.max(cursor, interval.to);
    }
    append(cursor, length);
  }
  return result;
}

function paintEdge(points: Point[], edge: Edge, theme: Theme, annotations: Rect[]) {
  const end = points[points.length - 1], prev = points[points.length - 2];
  const dx = Math.sign(end.x - prev.x), dy = Math.sign(end.y - prev.y);
  const tipLength = edge.arrow ? Math.min(9, Math.abs(end.x - prev.x) + Math.abs(end.y - prev.y)) : 0;
  const halfHead = Math.min(4, tipLength * 4 / 9);
  const base = { x: end.x - tipLength * dx, y: end.y - tipLength * dy };
  const stroke = edge.style.stroke ?? edge.style.color ?? color(theme, edge.tone);
  const opacity = edge.style.strokeOpacity ?? 1;
  const width = edge.style.strokeWidth ?? 1.8;
  const longest = points.slice(1).map((p, i) => ({a: points[i], b: p, length: Math.abs(p.x - points[i].x) + Math.abs(p.y - points[i].y)})).sort((a,b) => b.length - a.length)[0];
  const label = edge.label ? '<text x="' + ((longest.a.x + longest.b.x)/2 + (longest.a.x === longest.b.x ? 8 : 0)) + '" y="' + ((longest.a.y + longest.b.y)/2 - 7) + '" font-size="13" text-anchor="' + (longest.a.x === longest.b.x ? 'start' : 'middle') + '" fill="' + (edge.style.textColor ?? color(theme, 'foreground')) + '">' + escape(edge.label) + '</text>' : '';
  const shaft = visibleShaft([...points.slice(0, -1), base], annotations);
  return shaft.map((part) => '<polyline points="' + part.map((p) => p.x + ',' + p.y).join(' ') +
    '" fill="none" stroke="' + stroke + '" stroke-opacity="' + opacity + '" stroke-width="' + width + '" stroke-linejoin="round" stroke-linecap="round"' + (edge.style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>').join('') +
    (edge.arrow ? '<polygon points="' + end.x + ',' + end.y + ' ' + (base.x - halfHead * dy) + ',' + (base.y + halfHead * dx) +
    ' ' + (base.x + halfHead * dy) + ',' + (base.y - halfHead * dx) + '" fill="' + stroke + '" fill-opacity="' + opacity + '"/>' : '') + label;
}

function build(source: string, state: State = {}, embedded = false, windows: NumberWindows = {}) {
  const diagram = parse(materializeDiagram(source, state, windows));
  const layout = measure(diagram.body);
  const width = Math.ceil(Math.max(diagram.width ?? 320, layout.bounds.w + 48,
    Math.min(800, textWidth(diagram.title, 18, false) + 52),
    ...diagram.title.split(/\s+/).map((word) => Math.ceil(textWidth(word, 18, false)) + 52),
    ...diagram.caption.split(/\s+/).map((word) => Math.ceil(textWidth(word, 13, false)) + 52)));
  const titleLines = wrap(diagram.title, width - 48, 18, false);
  const captionLines = wrap(diagram.caption, width - 48, 13, false);
  const headerHeight = !embedded && diagram.title ? titleLines.length * 24 + 12 : 0;
  const footerHeight = diagram.caption ? captionLines.length * 19 + 12 : 0;
  const height = layout.bounds.h + 48 + headerHeight + footerHeight;
  if (width > 1800 || height > 2400) fail('diagram exceeds 1800 × 2400 units; split it into smaller figures');
  shift(layout, (width - layout.bounds.w) / 2, 24 + headerHeight);
  const items = collect(layout);
  const edgeOccurrences = new Map<string, number>();
  const edges = diagram.edges.map(edge => {
    const pair = edge.from + ':' + edge.to;
    const occurrence = edgeOccurrences.get(pair) ?? 0;
    edgeOccurrences.set(pair, occurrence + 1);
    return { edge, key: pair + ':' + occurrence, points: route(edge, items, { x: 0, y: 0, w: width, h: height }) };
  });

  function svg(theme: Theme) {
    const title = diagram.title || 'Diagram';
    const header = !embedded && diagram.title ? paintText(titleLines.map((value) =>
      ({ value, size: 18, mono: false, strong: true, muted: false, strike: false })), 24, 16, false, theme) : '';
    const footer = diagram.caption ? paintText(captionLines.map((value) =>
      ({ value, size: 13, mono: false, strong: false, muted: true, strike: false })), 24, height - 19 * captionLines.length - 12, false, theme) : '';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' +
      width + ' ' + height + '" role="' + (embedded ? 'group' : 'img') + '" aria-label="' + escape(title) +
      '" font-family="system-ui, sans-serif"><title>' + escape(title) + '</title><desc>' + escape(diagram.caption) + '</desc>' +
      '<rect x="1" y="1" width="' + (width - 2) + '" height="' + (height - 2) +
      '" rx="' + (diagram.style.radius ?? 12) + '" fill="' + (diagram.style.fill ?? color(theme, 'background')) + '" fill-opacity="' + (diagram.style.fillOpacity ?? 1) + '" stroke="' + (diagram.style.stroke ?? color(theme, 'frame')) + '" stroke-opacity="' + (diagram.style.strokeOpacity ?? 1) + '"/>' +
      header + paint(layout, theme) + edges.map(({ edge, key, points }) => {
        const markup = paintEdge(points, edge, theme, edgeAnnotations(edge, items));
        return theme === 'book' ? '<g data-visual-edge="' + escape(key) + '">' + markup + '</g>' : markup;
      }).join('') +
      footer + '</svg>';
  }
  return { svg, width, height, title: diagram.title, align: diagram.align };
}

/** Portable SVG with explicit colors and dimensions; usable as ![](file.svg). */
export function renderDiagramSvg(source: string, theme: Theme = 'light', state: State = {}, windows: NumberWindows = {}): string {
  return build(source,state,false,windows).svg(theme);
}

/** The embedded heading lives in HTML so it stays readable at every width.
 * Portable SVGs retain their own heading and accessible metadata. */
export function renderDiagramView(source: string, state: State = {}, windows: NumberWindows = {}) {
  const view = build(source, state, true, windows);
  return { title: view.title, svg: view.svg('book') };
}

/** Server-rendered controls, default SVG and portable downloads. */
function renderControls(controls: Control[], id: string, ru: boolean, source: string, state: State) {
  function renderControl(control: Control): string {
    const name = escape(id + '-' + control.id);
    const label = escape(control.label);
    if (control.kind === 'bits' || control.kind === 'blocks') return renderMaskEditor(control,ru);
    if (control.kind === 'array' || control.kind === 'matrix') return renderNumberEditor(control,ru);
    if (control.kind === 'fields') return renderFieldEditor(control,ru);
    if (control.kind === 'list') return '';
    if (control.kind === 'toggle') {
      return '<label class="book-diagram-control book-diagram-toggle"><input type="checkbox" data-diagram-control="' + control.id + '"' +
        (control.default ? ' checked' : '') + '><span>' + label + '</span></label>';
    }
    if (control.kind === 'number' || control.kind === 'text') {
      const attributes = control.kind === 'number'
        ? 'type="number" min="' + control.min + '" max="' + control.max + '" step="' + control.step + '"'
        : 'type="text" maxlength="' + control.maxLength + '"';
      const input = '<input class="book-diagram-value-input" aria-label="' + label + '" ' + attributes +
        ' data-diagram-control="' + control.id + '" value="' + escape(String(control.default)) + '">';
      if (control.kind === 'text') return '<label class="book-diagram-control"><span>' + label + '</span>' + input + '</label>';
      const button = (direction: number, disabled: boolean) =>
        '<button type="button" data-diagram-number-step="' + direction + '" aria-label="' +
        (direction < 0 ? (ru ? 'Уменьшить' : 'Decrease') : (ru ? 'Увеличить' : 'Increase')) +
        ' ' + label + '"' + (disabled ? ' disabled' : '') + '>' + (direction < 0 ? '−' : '+') + '</button>';
      return '<div class="book-diagram-control"><span>' + label + '</span><div class="book-number-stepper book-scalar-stepper">' +
        button(-1, control.default <= control.min) + input + button(1, control.default >= control.max) + '</div></div>';
    }
    if (control.kind === 'slider') {
      return '<label class="book-diagram-control"><span>' + label + ' <output data-diagram-output="' + control.id + '">' + control.default + '</output></span>' +
        '<input type="range" name="' + name + '" data-diagram-control="' + control.id + '" min="' + control.min + '" max="' + control.max + '" step="' + control.step + '" value="' + control.default + '"></label>';
    }
    if (control.kind === 'steps') {
      const index = control.options.findIndex((option) => option.value === control.default);
      return '<fieldset class="book-diagram-control"><legend>' + label + '</legend><div class="book-diagram-steps">' +
        '<button type="button" data-diagram-step="-1" aria-label="' + (ru ? 'Предыдущий шаг' : 'Previous step') + '"' + (index === 0 ? ' disabled' : '') + '><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>' +
        '<select aria-label="' + label + '" name="' + name + '" data-diagram-control="' + control.id + '">' +
        control.options.map((option, i) => '<option value="' + i + '"' + (i === index ? ' selected' : '') + '>' + (i + 1) + '. ' + escape(option.label) + '</option>').join('') +
        '</select><span data-diagram-step-count aria-live="polite">' + (index + 1) + ' / ' + control.options.length + '</span>' +
        '<button type="button" data-diagram-step="1" aria-label="' + (ru ? 'Следующий шаг' : 'Next step') + '"' + (index === control.options.length - 1 ? ' disabled' : '') + '><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></button></div>' +
        (control.playback ? renderPlayback(control.playback.interval, index, control.options.length, ru) : '') + '</fieldset>';
    }
    if (control.kind === 'select') {
      return '<label class="book-diagram-control"><span>' + label + '</span><select name="' + name + '" data-diagram-control="' + control.id + '">' +
        control.options.map((option,i) => '<option value="' + i + '"' + (option.value === control.default ? ' selected' : '') + '>' + escape(option.label) + '</option>').join('') + '</select></label>';
    }
    return '<fieldset class="book-diagram-control"><legend>' + label + '</legend><div class="book-diagram-options">' +
      control.options.map((option,i) => '<label><input type="radio" name="' + name + '" data-diagram-control="' + control.id + '" value="' + i + '"' +
        (option.value === control.default ? ' checked' : '') + '><span>' + escape(option.label) + '</span></label>').join('') + '</div></fieldset>';
  }

  return controls.map(control => {
    const markup = renderControl(control);
    if (!markup) return '';
    const availability = getControlAvailability(source, state, control);
    return '<div class="book-diagram-control-slot" data-diagram-control-slot="' + control.id + '"' +
      (availability.visible ? '' : ' hidden') + (availability.enabled ? '' : ' inert aria-disabled="true"') +
      '>' + markup + '</div>';
  }).join('');
}

// The toolbar is HTML, not part of the exported SVG. Keep its actions
// accessible without introducing an additional UI dependency.
function toolbarIcon(name: 'more' | 'download' | 'expand' | 'copy' | 'source') {
  const content = name === 'more'
    ? '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'
    : name === 'download'
      ? '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>'
      : name === 'copy'
        ? '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'
        : name === 'source' ? '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>'
        : '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>';
  return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="' +
    (name === 'more' ? 'currentColor' : 'none') + '" stroke="' +
    (name === 'more' ? 'none' : 'currentColor') + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + content + '</svg>';
}

export function renderDiagramFigure(source: string, locale: 'ru' | 'en', id: string, originalSource = source, format: 'json' | 'toml' = 'json'): string {
  const controls = getControls(source);
  const state = getState(controls);
  const actions = getActions(source);
  getSharedScope(source);
  const diagram = build(source,state);
  // Validate every finite option combination (slider uses its default).
  let preferredWidth = diagram.width;
  for (const variant of getVariants(source)) {
    for (const control of controls) getControlAvailability(source, variant, control);
    preferredWidth = Math.max(preferredWidth, build(source, variant).width);
  }
  const ru = locale === 'ru';
  const filename = 'diagram-' + id.replace(/[^a-zA-Z0-9_-]/g, '-');
  function link(theme: 'light' | 'dark', label: string) {
    return '<a data-diagram-export="' + theme + '" download="' + filename + '-' + theme + '.svg" href="data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(diagram.svg(theme)) + '">' + toolbarIcon('download') + '<span>' + label + '</span></a>';
  }
  const interactive = controls.length ? ' data-diagram-source="' + escape(source) + '"' : '';
  const actionsLabel = ru ? 'Действия со схемой' : 'Diagram actions';
  const fallbackTitle = ru ? 'Схема' : 'Diagram';
  const toolbar = '<div class="book-diagram-toolbar"><div class="book-diagram-heading" data-diagram-title data-fallback-title="' + fallbackTitle + '">' + escape(diagram.title || fallbackTitle) + '</div><details class="book-diagram-menu">' +
    '<summary aria-label="' + actionsLabel + '" title="' + actionsLabel + '">' + toolbarIcon('more') + '</summary>' +
    '<div class="book-diagram-menu-panel">' +
    '<button type="button" data-diagram-open-source>' + toolbarIcon('source') + '<span>' + (ru ? 'Посмотреть исходник' : 'View source') + '</span></button>' +
    link('light', ru ? 'Скачать SVG (светлая)' : 'Download SVG (light)') + link('dark', ru ? 'Скачать SVG (тёмная)' : 'Download SVG (dark)') +
    '<button type="button" data-diagram-copy data-copy-success="' + (ru ? 'Код скопирован' : 'Source copied') + '" data-copy-failure="' + (ru ? 'Не удалось скопировать. Выделите код вручную.' : 'Copy failed. Select the source manually.') + '">' + toolbarIcon('copy') + '<span>' + (ru ? 'Копировать Markdown' : 'Copy Markdown') + '</span></button>' +
    '<button type="button" data-diagram-size>' + toolbarIcon('expand') +
    '<span class="book-diagram-show-native">' + (ru ? 'Исходный размер' : 'Original size') + '</span>' +
    '<span class="book-diagram-show-fit">' + (ru ? 'Вписать в ширину' : 'Fit to width') + '</span></button></div></details></div>';
  const actionMarkup = actions.length ? '<div class="book-diagram-actions">' + actions.map(action =>
    '<button type="button" data-diagram-action="' + action.id + '"' + (isActionEnabled(source, state, action) ? '' : ' disabled') +
    '>' + escape(action.label) + '</button>').join('') + '</div>' : '';
  const controlMarkup = renderControls(controls, filename, ru, source, state) + actionMarkup;
  const markdown = '\x60\x60\x60diagram' + (format === 'toml' ? ' toml' : '') + '\n' + originalSource + '\n\x60\x60\x60';
  const sourceLabel = ru ? 'Исходник схемы' : 'Diagram source';
  const sourcePanel = '<dialog class="book-diagram-source-dialog" aria-label="' + sourceLabel + '">' +
    '<header><strong>' + sourceLabel + '</strong><div class="book-diagram-source-actions">' +
    '<button type="button" data-diagram-copy data-copy-success="' + (ru ? 'Код скопирован' : 'Source copied') +
    '" data-copy-failure="' + (ru ? 'Выделите код вручную' : 'Select the source manually') + '">' + toolbarIcon('copy') +
    '<span>' + (ru ? 'Копировать' : 'Copy') + '</span></button>' +
    '<button type="button" data-diagram-close-source aria-label="' + (ru ? 'Закрыть' : 'Close') + '">×</button></div></header>' +
    '<pre tabindex="0" data-diagram-markdown>' + escape(markdown) + '</pre><div data-diagram-copy-status role="status"></div></dialog>';
  return '<figure class="book-diagram' + (controls.length ? ' book-diagram-interactive' : '') + '" style="--book-diagram-width:' + preferredWidth + 'px"' + (diagram.align ? ' data-diagram-align="' + diagram.align + '"' : '') + interactive + '>' + toolbar +
    (controlMarkup ? '<div class="book-diagram-controls">' + controlMarkup + '</div>' : '') +
    '<div class="book-diagram-scroll" role="region" tabindex="0" aria-label="' + (ru ? 'Схема' : 'Diagram') + '">' +
    renderDiagramView(source, state).svg + '</div><div class="book-visual-inspector" data-visual-inspector hidden><div data-visual-inspector-label></div><div data-visual-inspector-description></div><div data-visual-inspector-details></div><button type="button" data-visual-clear aria-label="' + (ru ? 'Снять выделение' : 'Clear selection') + '">×</button></div><div data-diagram-error role="status" hidden></div>' + sourcePanel + '<div class="book-diagram-copy-status" data-diagram-copy-status role="status"></div></figure>';
}
