export type SourceRange = { block: string; from: number; to: number };
export type InspectorProperty = { label: string; value?: string; children?: InspectorProperty[] };
export type InspectorLink = { label: string; href: string };
export type InspectorDetails = { properties: InspectorProperty[]; links: InspectorLink[]; source?: SourceRange };

function fail(message: string): never {
  throw new Error('Diagram: ' + message);
}

function record(value: unknown, keys: string[], location: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(location + ' must be an object');
  const item = value as Record<string, unknown>;
  if (Object.keys(item).some(key => !keys.includes(key))) fail('unknown property in ' + location);
  return item;
}

function text(value: unknown, limit: number, location: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > limit) fail('invalid ' + location);
  return value;
}

function parseSource(value: unknown): SourceRange | undefined {
  if (value === undefined) return undefined;
  const item = record(value, ['block', 'from', 'to'], 'inspector source');
  const block = text(item.block, 64, 'source block');
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(block)) fail('invalid source block');
  const from = item.from;
  const to = item.to ?? from;
  if (typeof from !== 'number' || typeof to !== 'number' || !Number.isInteger(from) ||
      !Number.isInteger(to) || from < 1 || to < from || to > 10000) fail('invalid source line range');
  return { block, from, to };
}

export function parseInspector(value: unknown): InspectorDetails | undefined {
  if (value === undefined) return undefined;
  const item = record(value, ['properties', 'links', 'source'], 'inspector');
  let count = 0;
  function properties(input: unknown, depth: number): InspectorProperty[] {
    if (input === undefined) return [];
    if (!Array.isArray(input) || depth > 3 || input.length > 16) fail('invalid inspector properties');
    return input.map(raw => {
      if (++count > 48) fail('too many inspector properties');
      const property = record(raw, ['label', 'value', 'children'], 'inspector property');
      const label = text(property.label, 80, 'property label');
      const value = property.value;
      if (value !== undefined && typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') fail('invalid property value');
      const formatted = value === undefined ? undefined : String(value);
      if (formatted !== undefined && formatted.length > 400) fail('property value too long');
      const children = properties(property.children, depth + 1);
      if (formatted === undefined && !children.length) fail('property requires a value or children');
      return { label, value: formatted, ...(children.length ? { children } : {}) };
    });
  }
  const rawLinks = item.links ?? [];
  if (!Array.isArray(rawLinks) || rawLinks.length > 8) fail('invalid inspector links');
  const links = rawLinks.map(raw => {
    const link = record(raw, ['label', 'href'], 'inspector link');
    const href = text(link.href, 500, 'link href');
    if (!/^#[A-Za-z0-9_.-]+$/.test(href)) {
      let url: URL;
      try { url = new URL(href); } catch { return fail('invalid inspector link URL'); }
      if (url.protocol !== 'https:' && url.protocol !== 'http:') fail('unsafe inspector link URL');
    }
    return { label: text(link.label, 80, 'link label'), href };
  });
  return { properties: properties(item.properties, 0), links, source: parseSource(item.source) };
}
