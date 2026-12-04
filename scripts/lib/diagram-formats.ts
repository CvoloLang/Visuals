import { parse, stringify } from 'smol-toml';

export type DiagramFormat = 'json' | 'toml';

/** Select a format explicitly. The original diagram fence is JSON by default. */
export function diagramFenceFormat(info: string): DiagramFormat | undefined {
  const parts = info.trim().split(/\s+/);
  if (parts[0].toLowerCase() !== 'diagram') return undefined;
  if (parts.length === 1) return 'json';
  const match = /^(?:format=)?(json|toml)$/i.exec(parts[1]);
  if (parts.length !== 2 || !match) throw new Error('Diagram: expected diagram, diagram json or diagram toml');
  return match[1].toLowerCase() as DiagramFormat;
}

export function diagramFileFormat(filename: string): DiagramFormat | undefined {
  if (/\.json$/i.test(filename)) return 'json';
  if (/\.toml$/i.test(filename)) return 'toml';
  return undefined;
}

/** Accept only values which can be represented faithfully in the JSON model.
 * TOML dates, non-finite numbers and unsafe integer values are not diagram data. */
function assertPortable(value: unknown, location: string, depth: number, budget: { remaining: number }): void {
  if (--budget.remaining < 0 || depth > 40) throw new Error('Diagram: document is too complex');
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number' && Number.isFinite(value) &&
      (!Number.isInteger(value) || Number.isSafeInteger(value))) return;
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertPortable(item, location + '[' + index + ']', depth + 1, budget));
    return;
  }
  if (value && typeof value === 'object' &&
      (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)) {
    for (const [key, child] of Object.entries(value)) {
      if (['__proto__', 'constructor', 'prototype'].includes(key)) throw new Error('Diagram: reserved property at ' + location + '.' + key);
      assertPortable(child, location + '.' + key, depth + 1, budget);
    }
    return;
  }
  throw new Error('Diagram: non-JSON value at ' + location);
}

export function parseDiagramDocument(source: string, format: DiagramFormat = 'json'): Record<string, unknown> {
  if (source.length > 64000) throw new Error('Diagram: source exceeds 64,000 characters');
  const document: unknown = format === 'toml'
    ? parse(source, { integersAsBigInt: 'asNeeded', unsafeKeyBehaviour: 'throw', maxDepth: 40 })
    : JSON.parse(source);
  if (!document || typeof document !== 'object' || Array.isArray(document)) throw new Error('Diagram: expected a document object');
  assertPortable(document, 'root', 0, { remaining: 16000 });
  return document as Record<string, unknown>;
}

export function normalizeDiagramDocument(source: string, format: DiagramFormat = 'json'): string {
  return JSON.stringify(parseDiagramDocument(source, format));
}


/** Convert authored documents, not materialized state. TOML cannot represent
 * null; reject conversions that would silently discard or change data. */
export function convertDiagramDocument(source: string, from: DiagramFormat, to: DiagramFormat): string {
  const document = parseDiagramDocument(source, from);
  if (to === 'json') return JSON.stringify(document, null, 2);
  function rejectNull(value: unknown, path: string): void {
    if (value === null) throw new Error('Diagram: TOML cannot represent null at ' + path);
    if (Array.isArray(value)) value.forEach((item, i) => rejectNull(item, path + '[' + i + ']'));
    else if (value && typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) rejectNull(child, path + '.' + key);
    }
  }
  function canonical(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === 'object') return Object.fromEntries(
      Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, child]) => [key, canonical(child)]));
    return value;
  }
  rejectNull(document, 'root');
  const result = stringify(document as Parameters<typeof stringify>[0]);
  const parsed = parseDiagramDocument(result, 'toml');
  if (JSON.stringify(canonical(parsed)) !== JSON.stringify(canonical(document))) {
    throw new Error('Diagram: TOML conversion would change document data');
  }
  return result;
}

/** Accept the original Markdown fence emitted by the figure source viewer. */
export function readDiagramFence(markdown: string): { source: string; format: DiagramFormat } {
  const lines = markdown.replace(/\r\n/g, '\n').trimEnd().split('\n');
  const opening = /^\x60{3}(.*)$/.exec(lines[0] ?? '');
  const format = opening && diagramFenceFormat(opening[1]);
  if (!format || lines.at(-1) !== '\x60\x60\x60') throw new Error('Diagram: expected a complete diagram fence');
  const source = lines.slice(1, -1).join('\n');
  if (source.length > 64000) throw new Error('Diagram: source exceeds 64,000 characters');
  return { source, format };
}
