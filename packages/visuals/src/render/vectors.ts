import type { Kind, Point, Rect } from './types.ts';
import { fail } from './validation.ts';

export const vectorKinds = ['line', 'polyline', 'polygon', 'path', 'arc'] as const;
type VectorKind = typeof vectorKinds[number];

type PathCommand =
  | { op: 'M' | 'L'; x: number; y: number }
  | { op: 'Q'; x: number; y: number; x1: number; y1: number }
  | { op: 'C'; x: number; y: number; x1: number; y1: number; x2: number; y2: number }
  | { op: 'Z' };

export type VectorGeometry =
  | { kind: 'line' | 'polyline' | 'polygon'; points: Point[] }
  | { kind: 'path'; commands: PathCommand[] }
  | { kind: 'arc'; diameter: number; startAngle: number; sweepAngle: number };

function record(value: unknown, name: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(name + ' must be an object');
  return value as Record<string, unknown>;
}

function number(value: unknown, name: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    fail(name + ' must be a finite number between ' + min + ' and ' + max);
  }
  return value;
}

function point(value: Record<string, unknown>, suffix = ''): Point {
  return { x: number(value['x' + suffix], 'x' + suffix, 0, 1200),
    y: number(value['y' + suffix], 'y' + suffix, 0, 800) };
}

function exact(item: Record<string, unknown>, keys: string[], name: string) {
  if (Object.keys(item).length !== keys.length || keys.some(key => !Object.hasOwn(item, key))) {
    fail(name + ' requires exactly ' + keys.join(', '));
  }
}

function parseCommands(value: unknown): PathCommand[] {
  if (!Array.isArray(value) || value.length < 2 || value.length > 128) fail('path requires 2–128 commands');
  let open = false;
  let drawn = false;
  return value.map<PathCommand>(raw => {
    const item = record(raw, 'path command');
    const op = item.op;
    if (op === 'M') {
      if (open && !drawn) fail('empty path subpath');
      exact(item, ['op', 'x', 'y'], 'M');
      open = true;
      drawn = false;
      return { op, ...point(item) };
    }
    if (!open) fail('path subpath must begin with M');
    if (op === 'Z') {
      exact(item, ['op'], 'Z');
      if (!drawn) fail('cannot close an empty path');
      open = false;
      return { op };
    }
    if (op === 'L') {
      exact(item, ['op', 'x', 'y'], 'L');
      drawn = true;
      return { op, ...point(item) };
    }
    if (op === 'Q' || op === 'C') {
      exact(item, op === 'Q' ? ['op', 'x', 'y', 'x1', 'y1'] : ['op', 'x', 'y', 'x1', 'y1', 'x2', 'y2'], op);
      const end = point(item), control = point(item, '1');
      drawn = true;
      if (op === 'Q') return { op, ...end, x1: control.x, y1: control.y };
      const second = point(item, '2');
      return { op, ...end, x1: control.x, y1: control.y, x2: second.x, y2: second.y };
    }
    fail('unknown path command');
  }).map((command, index, commands) => {
    if (index === commands.length - 1 && command.op === 'M') fail('empty path subpath');
    return command;
  });
}

/** Validate only structured finite geometry. No authored SVG strings, URLs,
 * transforms or executable properties reach the painter. */
export function parseVector(kind: Kind, item: Record<string, unknown>): VectorGeometry | undefined {
  const vector = vectorKinds.includes(kind as VectorKind);
  if (item.points !== undefined && !['line', 'polyline', 'polygon'].includes(kind)) fail('points require line, polyline or polygon');
  if (item.commands !== undefined && kind !== 'path') fail('commands require path');
  if ((item.startAngle !== undefined || item.sweepAngle !== undefined) && kind !== 'arc') fail('angles require arc');
  if (!vector) return undefined;
  if (['gap', 'align', 'moved', 'scale', 'value', 'max'].some(key => item[key] !== undefined)) fail('unsupported vector layout property');
  if (item.height !== undefined || (kind !== 'arc' && item.width !== undefined)) fail('vector dimensions are derived from coordinates; arc requires width as diameter');
  if (kind === 'arc') {
    const diameter = number(item.width, 'arc width', 8, 800);
    const startAngle = number(item.startAngle, 'startAngle', 0, 360);
    const sweepAngle = number(item.sweepAngle, 'sweepAngle', -360, 360);
    if (sweepAngle === 0) fail('arc sweepAngle must be nonzero');
    return { kind, diameter, startAngle, sweepAngle };
  }
  if (kind === 'path') return { kind, commands: parseCommands(item.commands) };
  if (kind !== 'line' && kind !== 'polyline' && kind !== 'polygon') fail('unknown vector kind');
  const min = kind === 'polygon' ? 3 : 2;
  const max = kind === 'line' ? 2 : 128;
  if (!Array.isArray(item.points) || item.points.length < min || item.points.length > max) fail(kind + ' requires ' + min + '–' + max + ' points');
  const points = item.points.map(raw => {
    const entry = record(raw, 'point');
    exact(entry, ['x', 'y'], 'point');
    return point(entry);
  });
  return { kind, points };
}

/** Reserve the control-point hull rather than guessing a curve's extrema.
 * Local coordinates remain unchanged, including intentional leading space. */
export function vectorSize(vector: VectorGeometry): { w: number; h: number } {
  if (vector.kind === 'arc') return { w: vector.diameter, h: vector.diameter };
  const points = vector.kind === 'path' ? vector.commands.flatMap(command => {
    if (command.op === 'Z') return [];
    const result = [{ x: command.x, y: command.y }];
    if (command.op === 'Q' || command.op === 'C') result.push({ x: command.x1, y: command.y1 });
    if (command.op === 'C') result.push({ x: command.x2, y: command.y2 });
    return result;
  }) : vector.points;
  return { w: Math.max(1, ...points.map(p => p.x)), h: Math.max(1, ...points.map(p => p.y)) };
}

/** Translate local coordinates to the measured SVG without an extra SVG
 * transform: stable-ID transitions use the same document coordinate space. */
export function vectorPath(vector: VectorGeometry, bounds: Rect): string {
  const pair = (x: number, y: number) => (bounds.x + x) + ' ' + (bounds.y + y);
  if (vector.kind === 'arc') {
    const radius = vector.diameter / 2;
    const at = (degrees: number) => {
      const angle = degrees * Math.PI / 180;
      const round = (value: number) => Math.round(value * 1e6) / 1e6;
      return pair(round(radius + radius * Math.cos(angle)), round(radius + radius * Math.sin(angle)));
    };
    // SVG cannot draw a full circle with one arc whose endpoints coincide.
    const count = Math.abs(vector.sweepAngle) === 360 ? 2 : 1;
    const sweep = vector.sweepAngle / count;
    let result = 'M ' + at(vector.startAngle);
    for (let i = 1; i <= count; i++) {
      result += ' A ' + radius + ' ' + radius + ' 0 ' + (Math.abs(sweep) > 180 ? 1 : 0) +
        ' ' + (sweep > 0 ? 1 : 0) + ' ' + at(vector.startAngle + i * sweep);
    }
    return result;
  }
  if (vector.kind === 'path') {
    return vector.commands.map(command => {
      if (command.op === 'Z') return 'Z';
      const end = pair(command.x, command.y);
      if (command.op === 'Q') return 'Q ' + pair(command.x1, command.y1) + ' ' + end;
      if (command.op === 'C') return 'C ' + pair(command.x1, command.y1) + ' ' + pair(command.x2, command.y2) + ' ' + end;
      return command.op + ' ' + end;
    }).join(' ');
  }
  return vector.points.map((point, index) => (index ? 'L ' : 'M ') + pair(point.x, point.y)).join(' ') +
    (vector.kind === 'polygon' ? ' Z' : '');
}
