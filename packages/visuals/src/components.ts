/**
 * Convenience components are lowered into the existing layout primitives.
 * Trees use ordinary nodes, containers and routed edges; legends use icons
 * and text. There is no second geometry or interaction engine.
 */
type DocumentObject = Record<string, unknown>;

function fail(message: string): never {
  throw new Error('Diagram: ' + message);
}

function object(value: unknown, location: string): DocumentObject {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(location + ' must be an object');
  return value as DocumentObject;
}

function allowed(value: DocumentObject, properties: readonly string[], location: string) {
  for (const key of Object.keys(value)) {
    if (!properties.includes(key)) fail(location + ': unknown property ' + key);
  }
}

function gap(value: unknown, fallback: number, location: string): number {
  if (value === undefined) return fallback;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 160) fail('invalid ' + location);
  return value;
}

function lowerLegend(element: DocumentObject): DocumentObject {
  allowed(element, ['kind', 'id', 'items', 'columns', 'gap', 'title', 'align'], 'legend');
  const items = element.items;
  const columns = element.columns ?? 2;
  if (!Array.isArray(items) || items.length < 1 || items.length > 12) fail('legend requires 1–12 items');
  if (typeof columns !== 'number' || !Number.isInteger(columns) || columns < 1 || columns > 4) fail('legend columns must be 1–4');
  const spacing = gap(element.gap, 16, 'legend gap');
  const entries = items.map(entry => {
    const item = object(entry, 'legend item');
    allowed(item, ['label', 'tone', 'color', 'icon'], 'legend item');
    if (typeof item.label !== 'string' || !item.label.trim()) fail('legend item requires a label');
    return {
      kind: 'row', gap: 6, children: [
        { kind: 'icon', icon: item.icon ?? 'square', tone: item.tone, width: 16, height: 16, style: { color: item.color } },
        { kind: 'text', text: item.label, style: { textAlign: 'start' } }
      ]
    };
  });
  // Columns are arranged vertically so adjacent rows have aligned starts.
  const rows = Math.ceil(entries.length / columns);
  return {
    kind: 'row', id: element.id, title: element.title, align: element.align ?? 'start', gap: spacing,
    children: Array.from({ length: Math.min(columns, entries.length) }, (_, column) => ({
      kind: 'column', align: 'start', gap: 6, children: entries.slice(column * rows, (column + 1) * rows)
    })).filter(column => column.children.length)
  };
}

function lowerTree(element: DocumentObject, edges: DocumentObject[]): DocumentObject {
  allowed(element, ['kind', 'root', 'levelGap', 'siblingGap', 'id'], 'tree');
  const levelGap = gap(element.levelGap, 44, 'tree levelGap');
  const siblingGap = gap(element.siblingGap, 18, 'tree siblingGap');
  let nodeCount = 0;
  const identifiers = new Set<string>();

  function subtree(value: unknown, parent?: string, depth = 0): DocumentObject {
    if (++nodeCount > 18 || depth > 4) fail('tree requires at most 18 nodes and five levels');
    const branch = object(value, 'tree branch');
    allowed(branch, ['node', 'children'], 'tree branch');
    const node = object(branch.node, 'tree node');
    if (node.kind !== 'node' || typeof node.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_.-]{0,63}$/.test(node.id)) {
      fail('tree node requires kind node and an explicit id');
    }
    if (identifiers.has(node.id)) fail('duplicate tree node id ' + node.id);
    identifiers.add(node.id);
    if (parent) edges.push({ from: parent, to: node.id, fromSide: 'bottom', toSide: 'top', arrow: false, gap: 3 });
    if (branch.children === undefined) return node;
    if (!Array.isArray(branch.children)) fail('tree children must be an array');
    if (!branch.children.length) return node;
    return {
      kind: 'column', gap: levelGap, children: [
        node,
        { kind: 'row', gap: siblingGap, align: 'start',
          children: branch.children.map(child => subtree(child, node.id as string, depth + 1)) }
      ]
    };
  }

  const result = subtree(element.root);
  return element.id === undefined ? result : { kind: 'column', id: element.id, children: [result] };
}

/** Lower only the visual body after expressions have been resolved. */
export function lowerComponents(value: unknown): DocumentObject {
  const document = object(value, 'diagram');
  const generatedEdges: DocumentObject[] = [];
  function visit(raw: unknown): DocumentObject {
    const element = object(raw, 'element');
    if (element.kind === 'legend') return lowerLegend(element);
    if (element.kind === 'tree') return lowerTree(element, generatedEdges);
    if (Array.isArray(element.children)) return { ...element, children: element.children.map(visit) };
    return element;
  }
  // Expressions can also be evaluated separately through the public API;
  // do not impose renderer-specific requirements on those expressions.
  if (document.body === undefined) return document;
  const body = visit(document.body);
  if (!generatedEdges.length) return { ...document, body };
  if (document.edges !== undefined && !Array.isArray(document.edges)) fail('edges must be an array');
  return { ...document, body, edges: [...(document.edges as unknown[] | undefined ?? []), ...generatedEdges] };
}
