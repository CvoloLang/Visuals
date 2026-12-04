/** Named styles are plain data. Resolve once per materialized state, before
 * lowering composite elements. No inheritance graph or CSS selectors. */
export type StyleMap = Record<string, Record<string, unknown>>;

const colorProperties = ['color', 'fill', 'stroke', 'textColor'] as const;
const numericRanges = {
  fillOpacity: [0, 1], strokeOpacity: [0, 1], strokeWidth: [0, 8],
  radius: [0, 80], fontSize: [10, 32], valueSize: [10, 40], padding: [0, 80]
} as const;

function object(value: unknown, location: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Diagram: ' + location + ' must be an object');
  return value as Record<string, unknown>;
}

function invalid(location: string, message: string): never {
  throw new Error('Diagram: ' + location + ': ' + message);
}

export function styleName(value: unknown, location: string): string {
  if (typeof value !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(value) ||
      ['constructor', 'prototype', '__proto__'].includes(value)) invalid(location, 'invalid style name');
  return value;
}

/** The same property validation serves named and inline styles. */
export function validateStyle(value: unknown, location = 'style'): Record<string, unknown> {
  const style = object(value, location);
  for (const [key, property] of Object.entries(style)) {
    const path = location + '.' + key;
    if ((colorProperties as readonly string[]).includes(key)) {
      if (typeof property !== 'string' || !/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})(?![\s\S])/i.test(property)) {
        invalid(path, 'expected a hex color');
      }
    } else if (Object.hasOwn(numericRanges, key)) {
      const [min, max] = numericRanges[key as keyof typeof numericRanges];
      if (typeof property !== 'number' || !Number.isFinite(property) || property < min || property > max) {
        invalid(path, 'expected a number between ' + min + ' and ' + max);
      }
    } else if (key === 'dashed') {
      if (typeof property !== 'boolean') invalid(path, 'expected a boolean');
    } else if (key === 'textAlign') {
      if (!['start', 'center', 'end'].includes(String(property)) || typeof property !== 'string') invalid(path, 'expected start, center or end');
    } else {
      invalid(path, 'unknown style property');
    }
  }
  return style;
}

export function readStyles(value: unknown, location = 'styles'): StyleMap {
  if (value === undefined) return {};
  const definitions = object(value, location);
  if (Object.keys(definitions).length > 64) invalid(location, 'at most 64 named styles');
  return Object.fromEntries(Object.entries(definitions).map(([name, style]) => [
    styleName(name, location), validateStyle(style, location + '.' + name)
  ]));
}

export function resolveNamedStyles(value: unknown): Record<string, unknown> {
  const document = object(value, 'root');
  if (document.styleLibrary !== undefined) invalid('styleLibrary', 'resolve the library in the host before rendering');
  const styles = readStyles(document.styles);
  const { styles: _styles, layout, sections, ...diagram } = document;
  // Root shorthand is normalized before resolving references; the body form
  // remains the canonical composable representation.
  if (layout !== undefined || sections !== undefined) {
    if (layout !== 'stackFlow' || !Array.isArray(sections) || diagram.body !== undefined) {
      invalid('root', 'layout stackFlow requires sections instead of body');
    }
    diagram.body = { kind: 'stackFlow', children: sections.map(section => {
      const entry = object(section, 'section');
      if (entry.kind !== undefined && entry.kind !== 'section') invalid('section.kind', 'expected section');
      return { ...entry, kind: 'section' };
    }) };
  }

  function apply(value: unknown, location: string): Record<string, unknown> {
    const item = object(value, location);
    const { styleRef, ...result } = item;
    const local = item.style === undefined ? undefined : validateStyle(item.style, location + '.style');
    if (styleRef !== undefined) {
      const name = styleName(styleRef, location + '.styleRef');
      if (!Object.hasOwn(styles, name)) invalid(location + '.styleRef', 'unknown style ' + name);
      result.style = { ...styles[name], ...local };
    }
    return result;
  }

  function element(value: unknown, location: string): Record<string, unknown> {
    const result = apply(value, location);
    if (result.kind === 'section' && result.rows !== undefined) {
      if (result.children !== undefined) invalid(location, 'use either rows or children');
      result.children = result.rows;
      delete result.rows;
    }
    if (result.kind === 'stackFlow' && result.connector !== undefined) result.connector = apply(result.connector, location + '.connector');
    if ((result.kind === 'cardRow' || result.kind === 'chipGrid') && Array.isArray(result.items)) {
      result.items = result.items.map((item, index) => typeof item === 'string' ? item : apply(item, location + '.items[' + index + ']'));
    }
    if (result.kind === 'chart') {
      for (const key of ['series', 'slices', 'intervals']) {
        const entries = result[key];
        if (Array.isArray(entries)) result[key] = entries.map((entry, index) => apply(entry, location + '.' + key + '[' + index + ']'));
      }
    }
    if (Array.isArray(result.children)) result.children = result.children.map((child, index) => element(child, location + '.children[' + index + ']'));
    if (Array.isArray(result.segments)) result.segments = result.segments.map((segment, index) => apply(segment, location + '.segments[' + index + ']'));
    // Tree branches contain ordinary visual nodes before lowering.
    function branch(value: unknown, path: string): Record<string, unknown> {
      const item = object(value, path);
      return { ...item, node: element(item.node, path + '.node'),
        ...(Array.isArray(item.children) ? { children: item.children.map((child, index) => branch(child, path + '.children[' + index + ']')) } : {}) };
    }
    if (result.kind === 'tree') result.root = branch(result.root, location + '.root');
    return result;
  }
  const resolved = apply(diagram, 'root');
  if (resolved.body !== undefined) resolved.body = element(resolved.body, 'body');
  if (Array.isArray(resolved.edges)) resolved.edges = resolved.edges.map((edge, index) => apply(edge, 'edges[' + index + ']'));
  return resolved;
}

/** Host adapter: merge literal external styles with authored JSON definitions.
 * Local definitions can contain expressions; validate them after expansion. */
export function mergeStyleLibrary(source: string, library: unknown): string {
  const document = object(JSON.parse(source), 'root');
  const external = readStyles(library, 'styleLibrary');
  const local = document.styles === undefined ? {} : object(document.styles, 'styles');
  const combined: Record<string, unknown> = { ...external };
  for (const [name, value] of Object.entries(local)) {
    styleName(name, 'styles');
    const override = object(value, 'styles.' + name);
    combined[name] = Object.keys(override).some(key => key.startsWith('$')) ? override : { ...external[name], ...override };
  }
  const { styleLibrary: _library, ...rest } = document;
  return JSON.stringify({ ...rest, styles: combined });
}
