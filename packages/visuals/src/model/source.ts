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
export function root(source: string): JsonObject {
  if (source.length > 64000) fail('source exceeds 64,000 characters');
  let parsed: unknown;
  try { parsed = JSON.parse(source); }
  catch (cause) { fail(cause instanceof Error ? cause.message : 'invalid JSON'); }
  return object(parsed, 'root');
}
export function validId(value: unknown): string {
  const id = text(value, 'control id');
  if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(id) || ['constructor','prototype','__proto__'].includes(id)) fail('invalid control id ' + id);
  return id;
}
export function allowed(item: JsonObject, names: string[], location: string) {
  for (const key of Object.keys(item)) if (!names.includes(key)) fail(location + ': unknown property ' + key);
}
