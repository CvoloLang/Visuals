/** Shared validation for authored documents and expressions. */
export type JsonObject = Record<string, unknown>;

export function fail(message: string): never { throw new Error('Diagram: ' + message); }
export function object(value: unknown, name: string): JsonObject {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(name + ' must be an object');
  return value as JsonObject;
}
export function text(value: unknown, name: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 120) fail(name + ' must be a nonempty string (max 120 characters)');
  return value;
}
export function finite(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) fail(name + ' must be a finite safe number');
  return value;
}
// Cache only authored JSON, never reader state, expanded data or geometry.
const sourceCache = new Map<string, JsonObject>();
const MaxCachedSources = 16;

/** Internal read-only document. The cache is bounded by the source length limit
 * and LRU entry count; public model APIs must not expose its mutable objects. */
export function root(source: string): JsonObject {
  if (source.length > 64000) fail('source exceeds 64,000 characters');
  const cached = sourceCache.get(source);
  if (cached) {
    sourceCache.delete(source);
    sourceCache.set(source, cached);
    return cached;
  }
  let parsed: unknown;
  try { parsed = JSON.parse(source); }
  catch (cause) { fail(cause instanceof Error ? cause.message : 'invalid JSON'); }
  const document = object(parsed, 'root');
  sourceCache.set(source, document);
  if (sourceCache.size > MaxCachedSources) {
    const oldest = sourceCache.keys().next();
    if (!oldest.done) sourceCache.delete(oldest.value);
  }
  return document;
}
export function validId(value: unknown): string {
  const id = text(value, 'control id');
  if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(id) || ['constructor','prototype','__proto__'].includes(id)) fail('invalid control id ' + id);
  return id;
}
export function allowed(item: JsonObject, names: string[], location: string) {
  for (const key of Object.keys(item)) if (!names.includes(key)) fail(location + ': unknown property ' + key);
}
