import type { Point, Rect } from './types.ts';

/** Axis-aligned segments may touch an obstacle boundary, but never enter it. */
export function crosses(a: Point, b: Point, rect: Rect) {
  if (a.x === b.x) return a.x > rect.x && a.x < rect.x + rect.w &&
    Math.min(a.y, b.y) < rect.y + rect.h && Math.max(a.y, b.y) > rect.y;
  if (a.y === b.y) return a.y > rect.y && a.y < rect.y + rect.h &&
    Math.min(a.x, b.x) < rect.x + rect.w && Math.max(a.x, b.x) > rect.x;
  return true;
}

type Entry = { state: number; cost: number; priority: number };

class MinHeap {
  private entries: Entry[] = [];

  push(entry: Entry) {
    const items = this.entries;
    let index = items.length;
    items.push(entry);
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (items[parent].priority <= entry.priority) break;
      items[index] = items[parent];
      index = parent;
    }
    items[index] = entry;
  }

  pop(): Entry | undefined {
    const items = this.entries;
    const first = items[0];
    const last = items.pop();
    if (!last || !items.length) return first;
    let index = 0;
    while (index * 2 + 1 < items.length) {
      let child = index * 2 + 1;
      if (child + 1 < items.length && items[child + 1].priority < items[child].priority) child++;
      if (items[child].priority >= last.priority) break;
      items[index] = items[child];
      index = child;
    }
    items[index] = last;
    return first;
  }
}

type Direction = 0 | 1 | 2 | 3;
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

export function direction(a: Point, b: Point): Direction {
  return b.x > a.x ? 0 : b.y > a.y ? 1 : b.x < a.x ? 2 : 3;
}

const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** A* over a compressed orthogonal visibility grid, not canvas pixels.
 * Coordinates come from obstacle boundaries and endpoint ports. Direction
 * is part of the search state so turns have a cost and U-turns are excluded.
 * A finite visit budget bounds exceptional, densely obstructed diagrams. */
export function findDetour(start: Point, end: Point, incoming: Direction, outgoing: Direction,
  obstacles: Rect[], canvas: Rect, extraCost: (a: Point, b: Point) => number = () => 0): Point[] | undefined {
  const axis = (values: number[], max: number) =>
    Array.from(new Set([4, max - 4, ...values])).filter(value => value >= 4 && value <= max - 4).sort((a, b) => a - b);
  const xs = axis([start.x, end.x, ...obstacles.flatMap(r => [r.x, r.x + r.w])], canvas.w);
  const ys = axis([start.y, end.y, ...obstacles.flatMap(r => [r.y, r.y + r.h])], canvas.h);
  const width = xs.length;
  const at = (x: number, y: number) => y * width + x;
  const x0 = xs.indexOf(start.x), y0 = ys.indexOf(start.y);
  const x1 = xs.indexOf(end.x), y1 = ys.indexOf(end.y);
  if ([x0, y0, x1, y1].some(index => index < 0)) return;
  const size = width * ys.length;
  if (size > 18000) return;
  const point = (index: number): Point => ({ x: xs[index % width], y: ys[Math.floor(index / width)] });
  const blocked = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    const p = point(i);
    blocked[i] = Number(obstacles.some(r => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h));
  }
  const origin = at(x0, y0), goal = at(x1, y1);
  if (blocked[origin] || blocked[goal]) return;
  const costs = new Float64Array(size * 4).fill(Infinity);
  const parents = new Int32Array(size * 4).fill(-1);
  const heap = new MinHeap();
  const initial = origin * 4 + incoming;
  costs[initial] = 0;
  heap.push({ state: initial, cost: 0, priority: distance(start, end) });
  let best = -1, bestCost = Infinity;
  for (let visited = 0; visited < 40000; visited++) {
    const current = heap.pop();
    if (!current || current.priority >= bestCost) break;
    if (current.cost !== costs[current.state]) continue;
    const index = Math.floor(current.state / 4);
    const last = current.state % 4;
    const p = point(index);
    if (index === goal && (last + 2) % 4 !== outgoing) {
      const cost = current.cost + (last === outgoing ? 0 : 20);
      if (cost < bestCost) { best = current.state; bestCost = cost; }
      continue;
    }
    for (let next = 0; next < directions.length; next++) {
      if ((last + 2) % 4 === next) continue;
      const [dx, dy] = directions[next];
      const x = index % width + dx, y = Math.floor(index / width) + dy;
      if (x < 0 || x >= width || y < 0 || y >= ys.length) continue;
      const neighbor = at(x, y);
      if (blocked[neighbor]) continue;
      const q = point(neighbor);
      if (obstacles.some(rect => crosses(p, q, rect))) continue;
      const state = neighbor * 4 + next;
      const cost = current.cost + distance(p, q) + (last === next ? 0 : 20) + extraCost(p, q);
      if (cost >= costs[state]) continue;
      costs[state] = cost;
      parents[state] = current.state;
      heap.push({ state, cost, priority: cost + distance(q, end) });
    }
  }
  if (best < 0) return;
  const result: Point[] = [];
  for (let state = best; state >= 0; state = parents[state]) result.push(point(Math.floor(state / 4)));
  return result.reverse();
}

/** Penalize transverse crossings and shared interior lanes of unrelated
 * connections, not intentional common-endpoint branches. */
export function routeConflicts(a: Point, b: Point, routes: Point[][]) {
  let penalty = 0;
  for (const points of routes) {
    for (let i = 1; i < points.length; i++) {
      const c = points[i - 1], d = points[i];
      const vertical = a.x === b.x, otherVertical = c.x === d.x;
      if (vertical === otherVertical) {
        if (vertical ? a.x !== c.x : a.y !== c.y) continue;
        const [p, q, r, s] = vertical ? [a.y, b.y, c.y, d.y] : [a.x, b.x, c.x, d.x];
        const overlap = Math.min(Math.max(p, q), Math.max(r, s)) - Math.max(Math.min(p, q), Math.min(r, s));
        if (overlap > 0) penalty += overlap * 2;
      } else {
        const [v1, v2, h1, h2] = vertical ? [a, b, c, d] : [c, d, a, b];
        if (v1.x >= Math.min(h1.x, h2.x) && v1.x <= Math.max(h1.x, h2.x) &&
          h1.y >= Math.min(v1.y, v2.y) && h1.y <= Math.max(v1.y, v2.y)) penalty += 240;
      }
    }
  }
  return penalty;
}
