import { lowerCartesianChart } from './charts.ts';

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
  const levelGap = gap(element.levelGap, 56, 'tree levelGap');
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

/** Architecture recipes use the same containers, equal-cell grid and routed
 * edges as ordinary diagrams. Widths are minimums, so text never gets clipped. */
function lowerSection(element: DocumentObject): DocumentObject {
  allowed(element, ['kind', 'id', 'title', 'subtitle', 'children', 'width', 'gap', 'align', 'tone', 'style'], 'section');
  if (typeof element.title !== 'string' || !element.title.trim()) fail('section requires a title');
  if (element.subtitle !== undefined && typeof element.subtitle !== 'string') fail('section subtitle must be a string');
  if (element.children !== undefined && !Array.isArray(element.children)) fail('section children must be an array');
  const children = [
    { kind: 'text', title: element.title, style: { fontSize: 16, textAlign: element.align ?? 'center' } },
    ...(element.children as unknown[] | undefined ?? []),
    ...(element.subtitle === undefined ? [] : [{ kind: 'text', text: element.subtitle, style: { textAlign: element.align ?? 'center' } }])
  ];
  return {
    kind: 'group', id: element.id, width: element.width, tone: element.tone, gap: gap(element.gap, 8, 'section gap'),
    stretch: true, children,
    style: { padding: 12, radius: 8, fillOpacity: .035, strokeWidth: 1, strokeOpacity: .6, ...element.style as DocumentObject }
  };
}

function lowerCards(element: DocumentObject): DocumentObject {
  allowed(element, ['kind', 'id', 'items', 'columns', 'width', 'gap', 'style'], String(element.kind));
  const items = element.items;
  if (!Array.isArray(items) || items.length < 1 || items.length > 24) fail('card layout requires 1–24 items');
  const compact = element.kind === 'chipGrid';
  if (!compact && (items.length > 5 || element.columns !== undefined)) fail('cardRow accepts 1–5 items and no columns property');
  const columns = compact ? element.columns ?? 3 : items.length;
  if (typeof columns !== 'number' || !Number.isInteger(columns) || columns < 1 || columns > 6) fail('chipGrid columns must be 1–6');
  const children = items.map(raw => {
    const item = typeof raw === 'string' ? { label: raw } : object(raw, 'card item');
    allowed(item, ['label', 'id', 'tone', 'style', 'description', 'link', 'inspector'], 'card item');
    if (typeof item.label !== 'string' || !item.label.trim()) fail('card item requires a label');
    const { label, style, ...rest } = item;
    return {
      kind: 'node', title: label, height: compact ? 36 : 44, ...rest,
      style: { fontSize: 14, padding: 7, radius: 6, fillOpacity: .16, strokeWidth: 0,
        ...element.style as DocumentObject, ...style as DocumentObject }
    };
  });
  return { kind: 'grid', id: element.id, width: element.width, gap: gap(element.gap, 10, 'card gap'), columns, children };
}

/** Lower only the visual body after expressions have been resolved. */
export function lowerComponents(value: unknown): DocumentObject {
  const document = object(value, 'diagram');
  const generatedEdges: DocumentObject[] = [];
  // Generated IDs must never collide with explicit IDs anywhere in the body.
  const identifiers = new Set<string>();
  function reserve(value: unknown): void {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) { value.forEach(reserve); return; }
    const item = value as DocumentObject;
    if (typeof item.id === 'string') identifiers.add(item.id);
    Object.values(item).forEach(reserve);
  }
  reserve(document.body);
  let nextId = 0;
  function sectionId(): string {
    let id: string;
    do { id = 'flow-section-' + ++nextId; } while (identifiers.has(id));
    identifiers.add(id);
    return id;
  }

  function visit(raw: unknown): DocumentObject {
    const element = object(raw, 'element');
    if (element.kind === 'stackFlow') {
      allowed(element, ['kind', 'id', 'width', 'gap', 'children', 'connector'], 'stackFlow');
      if (!Array.isArray(element.children) || !element.children.length || element.children.length > 12) fail('stackFlow requires 1–12 sections');
      const spacing = gap(element.gap, 32, 'stackFlow gap');
      if (spacing < 24) fail('stackFlow gap must be at least 24');
      const connector = element.connector === undefined ? {} : object(element.connector, 'stackFlow connector');
      allowed(connector, ['tone', 'style'], 'stackFlow connector');
      const sections = element.children.map(raw => {
        const section = object(raw, 'stackFlow section');
        if (section.kind !== 'section') fail('stackFlow accepts only sections');
        return { ...section, id: section.id ?? sectionId() };
      });
      for (let index = 1; index < sections.length; index++) {
        generatedEdges.push({
          from: sections[index - 1].id, to: sections[index].id,
          fromSide: 'bottom', toSide: 'top', arrow: true, gap: 5, tone: 'neutral',
          style: { strokeWidth: 1.4 }, ...connector
        });
      }
      return { kind: 'column', id: element.id, width: element.width ?? 760, gap: spacing, stretch: true, children: sections.map(visit) };
    }
    if (element.kind === 'chart') return lowerCartesianChart(element);
    if (element.kind === 'section') return visit(lowerSection(element));
    if (element.kind === 'cardRow' || element.kind === 'chipGrid') return lowerCards(element);
    if (element.kind === 'legend') return lowerLegend(element);
    if (element.kind === 'tree') return lowerTree(element, generatedEdges);
    if (element.kind === 'canvas' && Array.isArray(element.children)) {
      return { ...element, children: element.children.map(raw => {
        const { x, y, ...child } = object(raw, 'canvas child');
        return { ...visit(child), x, y };
      }) };
    }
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
