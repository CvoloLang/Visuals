import { parseDiagramDocument, convertDiagramDocument, type DiagramFormat } from '../../../scripts/lib/diagram-formats.ts';

type Node = Record<string, unknown>;
export type ElementPath = number[];
export type TreeEntry = { path: ElementPath; kind: string; label: string; depth: number; opaque: boolean };

export const palette = ['node', 'text', 'metric', 'math', 'rect', 'circle', 'line', 'row', 'column', 'group', 'grid', 'canvas'] as const;
export type PaletteKind = typeof palette[number];
const containers = new Set(['row', 'column', 'group', 'cells', 'ellipse', 'grid', 'canvas', 'section', 'stackFlow']);

function object(value: unknown): Node | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Node : undefined;
}

function literal(value: unknown): Node | undefined {
  const node = object(value);
  return node && typeof node.kind === 'string' && !Object.keys(node).some(key => key.startsWith('$')) ? node : undefined;
}

/** Walk authored elements only. A directive may produce many runtime nodes;
 * editing those nodes would destroy the template, so keep it opaque. */
export function elementTree(document: Node): TreeEntry[] {
  const result: TreeEntry[] = [];
  function visit(value: unknown, path: ElementPath) {
    const node = literal(value);
    if (!node) {
      result.push({ path, kind: 'expression', label: 'Expression / template', depth: path.length, opaque: true });
      return;
    }
    result.push({ path, kind: String(node.kind), label: typeof node.title === 'string' ? node.title : typeof node.id === 'string' ? node.id : String(node.kind), depth: path.length, opaque: false });
    if (Array.isArray(node.children)) node.children.forEach((child, i) => visit(child, [...path, i]));
    else if (node.children !== undefined) result.push({ path: [...path, -1], kind: 'expression', label: 'Generated children', depth: path.length + 1, opaque: true });
  }
  if (document.body !== undefined) visit(document.body, []);
  return result;
}

export function elementAt(document: Node, path: ElementPath): Node | undefined {
  let node = literal(document.body);
  for (const i of path) {
    if (!node || !Array.isArray(node.children) || i < 0) return undefined;
    node = literal(node.children[i]);
  }
  return node;
}

export function canAppend(node: Node | undefined): boolean {
  return Boolean(node && containers.has(String(node.kind)) && Array.isArray(node.children));
}

function newElement(kind: PaletteKind): Node {
  switch (kind) {
    case 'node': return { kind, title: 'Node' };
    case 'text': return { kind, text: 'Text' };
    case 'metric': return { kind, title: 'Value', code: '0' };
    case 'math': return { kind, latex: 'x^2' };
    case 'rect': return { kind, width: 100, height: 60 };
    case 'circle': return { kind, width: 48 };
    case 'line': return { kind, points: [{ x: 0, y: 0 }, { x: 80, y: 30 }] };
    case 'grid': return { kind, columns: 2, children: [newElement('node')] };
    case 'canvas': return { kind, width: 360, height: 220, children: [{ ...newElement('node'), x: 12, y: 12 }] };
    default: return { kind, children: [newElement('node')] };
  }
}

export function appendElement(document: Node, path: ElementPath, kind: PaletteKind): ElementPath {
  const parent = elementAt(document, path);
  if (!parent || !canAppend(parent)) throw new Error('Select a container with literal children');
  if (parent.kind === 'cells' && kind !== 'node') throw new Error('Cells accept only nodes');
  const children = parent.children as unknown[];
  const next = newElement(kind);
  if (parent.kind === 'canvas') {
    // Place new elements on a small staggered grid. Authors can adjust
    // coordinates in the inspector; this is not an automatic layout.
    next.x = 12 + (children.length % 3) * 120;
    next.y = 12 + Math.floor(children.length / 3) * 90;
  }
  children.push(next);
  return [...path, children.length - 1];
}

export function removeElement(document: Node, path: ElementPath): ElementPath {
  if (!path.length || !elementAt(document, path)) throw new Error('Cannot remove the root or a generated element');
  const parentPath = path.slice(0, -1);
  const parent = elementAt(document, parentPath);
  if (!parent || !Array.isArray(parent.children)) throw new Error('No editable parent');
  if (parent.children.length === 1) throw new Error('A container needs at least one child');
  parent.children.splice(path[path.length - 1], 1);
  return parentPath;
}

export const textProperties = ['title', 'text', 'code', 'latex'] as const;
export const numericProperties = ['x', 'y', 'width', 'height', 'gap', 'columns'] as const;
export type Property = typeof textProperties[number] | typeof numericProperties[number];

export function availableProperties(node: Node, parent: Node | undefined): Property[] {
  const kind = String(node.kind);
  const result: Property[] = [];
  if (['node', 'text', 'metric', 'group', 'ellipse', 'section'].includes(kind)) result.push('title');
  if (['node', 'text', 'group', 'ellipse'].includes(kind)) result.push('text');
  if (['node', 'metric'].includes(kind)) result.push('code');
  if (kind === 'math') result.push('latex');
  if (parent?.kind === 'canvas') result.push('x', 'y');
  if (!['line', 'polyline', 'polygon', 'path', 'arc'].includes(kind)) result.push('width');
  if (!['circle', 'line', 'polyline', 'polygon', 'path', 'arc', 'section', 'stackFlow', 'cardRow', 'chipGrid'].includes(kind)) result.push('height');
  if (containers.has(kind) && kind !== 'canvas') result.push('gap');
  if (kind === 'grid') result.push('columns');
  return result;
}

export function setElementProperty(document: Node, path: ElementPath, property: Property, input: string): void {
  const node = elementAt(document, path);
  const parent = path.length ? elementAt(document, path.slice(0, -1)) : undefined;
  if (!node || !availableProperties(node, parent).includes(property)) throw new Error('Property is not editable for this element');
  const previous = node[property];
  if (previous !== undefined && typeof previous !== 'string' && typeof previous !== 'number') throw new Error('Computed properties must be edited in source');
  if (!input.trim()) { delete node[property]; return; }
  if ((numericProperties as readonly string[]).includes(property)) {
    const value = Number(input);
    if (!Number.isFinite(value)) throw new Error('Expected a finite number');
    node[property] = value;
  } else node[property] = input;
}

/** Serialize the authored document with the shared lossless format converter. */
export function editDocument(source: string, format: DiagramFormat, edit: (document: Node) => void): string {
  const document = parseDiagramDocument(source, format);
  edit(document);
  return convertDiagramDocument(JSON.stringify(document), 'json', format);
}
