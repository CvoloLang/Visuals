import { codeBlockSize } from '../code-block.ts';
import { vectorSize } from './vectors.ts';
import type { Element, Layout, TextLine } from './types.ts';

// Deterministic text metrics with deliberately generous glyph widths. This
// keeps server rendering independent of installed fonts; authors may widen
// a block when they need more room for an unusually wide identifier.
export function textWidth(value: string, size: number, mono: boolean) {
  return [...value].reduce((width, char) => width + size * (
    mono ? .66 : /[ilI.,:;!| ]/.test(char) ? .39 : /[MW@ЖШЩЮ]/.test(char) ? .90 : .65
  ), 0);
}

export function wrap(value: string, maxWidth: number, size: number, mono: boolean): string[] {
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

/** Unbroken words and code lines define the minimum usable text width. */
function minimumTextWidth(element: Element) {
  return Math.max(0, ...textLines(element, Infinity).flatMap(line =>
    (line.mono ? [line.value] : line.value.split(/\s+/)).map(value => textWidth(value, line.size, line.mono))));
}

export function linesHeight(lines: TextLine[]) {
  return lines.reduce((sum, line) => sum + line.size + 6, 0);
}

export function shift(layout: Layout, x: number, y: number) {
  layout.bounds.x += x;
  layout.bounds.y += y;
  for (const child of layout.children) shift(child, x, y);
}

export function elementPadding(element: Element): number {
  return element.style.padding ?? (element.kind === 'ellipse' ? 44 : element.kind === 'group' ? 18 : element.kind === 'node' ? 14 : 0);
}

/** One common cell width keeps all column starts aligned. Measure rows
 * independently, align their contents and retain empty final-row tracks.
 * Non-node cells keep their own intrinsic height rather than distorting plots. */
function measureGrid(element: Element, minimumWidth: number): Layout {
  const columns = Math.min(element.columns!, element.children.length);
  const gap = element.gap;
  const natural = element.children.map(child => measure(child));
  const padding = elementPadding(element);
  const headingWidth = minimumTextWidth(element);
  const cellWidth = Math.ceil(Math.max(...natural.map(child => child.bounds.w),
    (Math.max(minimumWidth, element.width ?? 0, headingWidth + 2 * padding + 2) - 2 * padding - (columns - 1) * gap) / columns));
  const cells = element.children.map((child, index) =>
    child.kind !== 'node' || natural[index].bounds.w === cellWidth ? natural[index] : measure(child, cellWidth));
  const contentWidth = columns * cellWidth + (columns - 1) * gap;
  const w = contentWidth + 2 * padding;
  const lines = textLines(element, Math.max(20, w - 2 * padding));
  const header = linesHeight(lines) + (lines.length ? 12 : 0);
  const rows = Math.ceil(cells.length / columns);
  const rowHeights = Array.from({ length: rows }, (_, row) =>
    Math.max(...cells.slice(row * columns, (row + 1) * columns).map(cell => cell.bounds.h)));
  const naturalHeight = header + rowHeights.reduce((sum, height) => sum + height, 0) + (rows - 1) * gap + 2 * padding;
  const h = Math.ceil(Math.max(element.height ?? 0, naturalHeight));
  let y = padding + header + (h - naturalHeight) / 2;
  for (let row = 0; row < rows; row++) {
    const height = rowHeights[row];
    const rowCells = cells.slice(row * columns, (row + 1) * columns);
    for (const [column, cell] of rowCells.entries()) {
      const extra = height - cell.bounds.h;
      const offset = element.align === 'start' ? 0 : element.align === 'end' ? extra : extra / 2;
      if (cell.element.kind === 'node') {
        cell.bounds.h = height;
        shift(cell, padding + column * (cellWidth + gap), y);
      } else {
        shift(cell, padding + column * (cellWidth + gap) + (cellWidth - cell.bounds.w) / 2, y + offset);
      }
    }
    y += height + gap;
  }
  return { element, bounds: { x: 0, y: 0, w, h }, children: cells, lines };
}

/** The strip preserves byte proportions. Labels have an independent lane
 * so even one-byte segments remain legible without changing their size. */
export function verticalMemoryGeometry(element: Element) {
  const total = element.segments.reduce((sum, segment) => sum + segment.bytes, 0);
  const scale = element.scale ?? Math.min(64, 600 / total);
  const offsetWidth = textWidth(String(total), 12, false);
  const stripX = 12 + offsetWidth + 12;
  const stripWidth = 76;
  const labelX = stripX + stripWidth + 18;
  let offset = 0;
  let previousLabel = -12;
  const segments = element.segments.map(segment => {
    const y = offset * scale;
    const height = segment.bytes * scale;
    const labelY = Math.max(y + height / 2, previousLabel + 22, 10);
    previousLabel = labelY;
    const entry = { segment, offset, y, height, labelY, label: segment.name
      ? segment.name + ' · ' + segment.bytes + ' B' : segment.bytes + ' B' };
    offset += segment.bytes;
    return entry;
  });
  const width = labelX + Math.max(...segments.map(entry => textWidth(entry.label, 14, false))) + 12;
  return { total, scale, stripX, stripWidth, labelX, segments, width,
    height: Math.max(total * scale + 12, previousLabel + 12) };
}

/** Canvas placements are top-left local coordinates. Children retain their
 * normal intrinsic size; the canvas grows rather than clipping them. */
function measureCanvas(element: Element, minimumWidth: number): Layout {
  const children = element.children.map(child => {
    const layout = measure(child);
    shift(layout, child.position!.x, child.position!.y);
    return layout;
  });
  const w = Math.ceil(Math.max(minimumWidth, element.width ?? 0, ...children.map(child => child.bounds.x + child.bounds.w)));
  const h = Math.ceil(Math.max(element.height ?? 0, ...children.map(child => child.bounds.y + child.bounds.h)));
  return { element, bounds: { x: 0, y: 0, w, h }, children, lines: [] };
}

export function measure(element: Element, minimumWidth = 0): Layout {
  if (element.kind === 'canvas') return measureCanvas(element, minimumWidth);
  if (element.math) {
    const padding = element.style.padding ?? 4;
    return { element, bounds: { x: 0, y: 0, w: Math.ceil(Math.max(minimumWidth, element.width ?? 0, element.math.width + 2 * padding)),
      h: Math.ceil(Math.max(element.height ?? 0, element.math.ascent + element.math.descent + 2 * padding)) }, children: [], lines: [] };
  }
  if (element.vector) return { element, bounds: { x: 0, y: 0, ...vectorSize(element.vector) }, children: [], lines: [] };
  if (element.kind === 'rect' || element.kind === 'circle' || element.kind === 'image') {
    const w = element.width!;
    const h = element.kind === 'circle' ? w : element.height!;
    return { element, bounds: { x: 0, y: 0, w, h }, children: [], lines: [] };
  }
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
    const headingWidth = minimumTextWidth(element) + 24;
    if (element.orientation === 'vertical') {
      const memory = kind === 'memory-layout' ? verticalMemoryGeometry(element) : undefined;
      const w = Math.ceil(Math.max(minimumWidth, element.width ?? 0, headingWidth, memory?.width ?? 120));
      const lines = textLines(element, w - 24);
      const h = Math.ceil(Math.max(element.height ?? 0, linesHeight(lines) + 24 + (memory?.height ?? 160)));
      return { element, bounds: { x: 0, y: 0, w, h }, children, lines };
    }
    const bytes = element.segments.reduce((sum, segment) => sum + segment.bytes, 0);
    const plotWidth = kind === 'memory-layout' ? bytes * (element.scale ?? Math.min(64, 600 / bytes)) + 24 : 320;
    const w = Math.ceil(Math.max(minimumWidth, element.width ?? 0, headingWidth, plotWidth));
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

export function collect(layout: Layout, result: Layout[] = []): Layout[] {
  result.push(layout);
  for (const child of layout.children) collect(child, result);
  return result;
}
