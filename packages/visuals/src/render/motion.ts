import type { Edge, Element, MotionEffect } from './types.ts';
import { fail } from './validation.ts';

const kinds = ['move', 'copy', 'swap', 'reveal', 'flow'] as const;

function identifier(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 64 && /^[A-Za-z][A-Za-z0-9_.-]*(?![\\s\\S])/.test(value);
}

/** Motion describes arrival in the materialized state. Its source may belong
 * to the preceding state; the renderer never reconstructs that state. */
export function parseMotion(value: unknown, body: Element, edges: Edge[]): MotionEffect[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 8) fail('motion requires an array of at most 8 effects');

  const ids = new Set<string>();
  const visible = new Set<string>();
  function visit(element: Element) {
    if (element.id) {
      ids.add(element.id);
      if (element.vector || ['node', 'group', 'ellipse', 'icon', 'code', 'bar', 'rect', 'circle', 'image'].includes(element.kind) ||
        (['metric', 'text', 'row', 'column', 'cells'].includes(element.kind) &&
          (element.title !== undefined || element.code !== undefined || element.text !== undefined))) {
        visible.add(element.id);
      }
    }
    element.children.forEach(visit);
  }
  visit(body);

  const targets = new Set<string>();
  const consumed = new Set<string>();
  const flows = new Set<string>();

  return value.map((raw, index) => {
    const location = 'motion[' + index + ']';
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(location + ' must be an object');
    const item = raw as Record<string, unknown>;
    if (Object.keys(item).some(key => !['kind', 'from', 'to', 'delay'].includes(key))) fail(location + ': unknown property');
    const { kind, from, to, delay } = item;
    if (typeof kind !== 'string' || !kinds.includes(kind as typeof kinds[number])) fail(location + ': unknown kind');
    if (!identifier(from) || !identifier(to) || from === to) fail(location + ': expected distinct element identifiers');

    if (delay !== undefined && (kind !== 'flow' || typeof delay !== 'number' || !Number.isInteger(delay) || delay < 0 || delay > 400)) {
      fail(location + ': delay requires a flow and an integer between 0 and 400 milliseconds');
    }
    if (kind === 'flow') {
      const pair = from + ':' + to;
      if (edges.filter(edge => edge.from === from && edge.to === to).length !== 1 || flows.has(pair)) {
        fail(location + ': flow requires one unambiguous directed edge');
      }
      flows.add(pair);
    } else {
      if (!visible.has(to)) fail(location + ': target must have visible keyed shapes');
      if (kind === 'move') {
        if (ids.has(from) || consumed.has(from)) fail(location + ': move source must leave the new state exactly once');
        consumed.add(from);
      } else if (!visible.has(from)) {
        fail(location + ': source must remain visible in the new state');
      }
      const affected = kind === 'swap' ? [from, to] : [to];
      for (const id of affected) {
        if (targets.has(id)) fail(location + ': conflicting effects for ' + id);
        targets.add(id);
      }
    }
    return { kind: kind as MotionEffect['kind'], from, to, ...(typeof delay === 'number' ? { delay } : {}) };
  });
}
