import type { MotionEffect } from '../render/types.ts';

type Located = { box: DOMRect; node: SVGGElement };
type LocationMap<T extends Located> = Map<string, T>;

function readEffects(svg: SVGSVGElement): MotionEffect[] {
  try {
    const value = JSON.parse(svg.getAttribute('data-visual-motion') ?? '[]');
    return Array.isArray(value) ? value.slice(0, 8) : [];
  } catch {
    return [];
  }
}

function signature(effect: MotionEffect) {
  return effect.kind + ':' + effect.from + ':' + effect.to;
}

function center(box: DOMRect) {
  return new DOMPoint(box.x + box.width / 2, box.y + box.height / 2);
}

/** An explicit swap must actually reverse the pair's relative position.
 * A skipped step or a backwards jump need not satisfy that contract. */
function exchanged(a: Located, b: Located, nextA: Located, nextB: Located) {
  const x = center(a.box), y = center(b.box);
  const u = center(nextA.box), v = center(nextB.box);
  return (x.x - y.x) * (u.x - v.x) + (x.y - y.y) * (u.y - v.y) < -1;
}

export function planSemanticMotion<T extends Located>(old: SVGSVGElement, svg: SVGSVGElement,
  before: LocationMap<T>, after: LocationMap<T>) {
  const previous = new Set(readEffects(old).map(signature));
  const transfers = new Map<string, T>();
  const consumed = new Set<string>();
  const swaps = new Map<string, number>();
  const reveals = new Map<string, T>();
  const flows: MotionEffect[] = [];

  for (const effect of readEffects(svg)) {
    if (previous.has(signature(effect))) continue;
    const from = 'element:' + effect.from, to = 'element:' + effect.to;
    const source = before.get(from), target = after.get(to);
    if (effect.kind === 'flow') {
      flows.push(effect);
    } else if (effect.kind === 'swap') {
      const other = before.get(to), nextSource = after.get(from);
      if (source && target && other && nextSource && exchanged(source, other, nextSource, target)) {
        const a = center(source.box), b = center(other.box), next = center(nextSource.box);
        // Keep unequal-height items on the side they already occupy.
        const side = (a.x - b.x) * (a.y - next.y) + (a.y - b.y) * (next.x - a.x) < 0 ? -1 : 1;
        swaps.set(from, side);
        swaps.set(to, side);
      }
    } else if (source && target && !before.has(to)) {
      if (effect.kind === 'reveal' && after.has(from)) {
        reveals.set(to, source);
      } else if ((effect.kind === 'move' && !after.has(from)) || (effect.kind === 'copy' && after.has(from))) {
        transfers.set(to, source);
        if (effect.kind === 'move') consumed.add(from);
      }
    }
  }
  return { transfers, consumed, swaps, reveals, flows };
}

function localCenter(box: DOMRect, inverse: DOMMatrix) {
  return center(box).matrixTransform(inverse);
}

/** Move equal-size snapshots through separate lanes: lift, exchange,
 * settle. Each item takes the opposite side of the travel axis. */
export function swapFrames(from: DOMRect, to: DOMRect, svg: SVGSVGElement, screen: DOMMatrix, side: number): Keyframe[] | undefined {
  const inverse = screen.inverse();
  const a = localCenter(from, inverse), b = localCenter(to, inverse);
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length < 1 || Math.abs(from.width - to.width) > .5 || Math.abs(from.height - to.height) > .5) return;
  const nx = -dy / length * side, ny = dx / length * side;
  const view = svg.viewBox.baseVal;
  const left = Math.min(from.left, to.left), right = Math.max(from.right, to.right);
  const top = Math.min(from.top, to.top), bottom = Math.max(from.bottom, to.bottom);
  const min = new DOMPoint(left, top).matrixTransform(inverse);
  const max = new DOMPoint(right, bottom).matrixTransform(inverse);
  const roomX = nx > 0 ? (view.x + view.width - max.x - 4) / nx : nx < 0 ? (min.x - view.x - 4) / -nx : Infinity;
  const roomY = ny > 0 ? (view.y + view.height - max.y - 4) / ny : ny < 0 ? (min.y - view.y - 4) / -ny : Infinity;
  const halfWidth = to.width / Math.abs(screen.a) / 2;
  const halfHeight = to.height / Math.abs(screen.d) / 2;
  const amplitude = Math.min(80, Math.abs(nx) * halfWidth + Math.abs(ny) * halfHeight + 5, roomX, roomY);
  if (amplitude < 1) return;
  const translate = (x: number, y: number) => 'translate(' + x + 'px,' + y + 'px)';
  // Overlap lift and travel with rounded corners, keeping the full lane
  // clearance during the exchange. Avoid abrupt velocity changes at bends.
  const smooth = (value: number) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  };
  return Array.from({ length: 25 }, (_, index) => {
    const offset = index / 24;
    const travel = smooth((offset - .16) / .68);
    const lift = amplitude * smooth(offset / .32) * smooth((1 - offset) / .32);
    return { offset, transform: translate(-dx * (1 - travel) + nx * lift, -dy * (1 - travel) + ny * lift) };
  });
}

/** Reveal from the parent direction without implying a copy of the parent. */
export function revealFrames(from: DOMRect, to: DOMRect, screen: DOMMatrix): Keyframe[] {
  const inverse = screen.inverse();
  const a = localCenter(from, inverse), b = localCenter(to, inverse);
  const dx = a.x - b.x, dy = a.y - b.y;
  const length = Math.hypot(dx, dy);
  const fraction = length ? Math.min(1, 24 / length) : 0;
  return [
    { opacity: 0, transform: 'translate(' + dx * fraction + 'px,' + dy * fraction + 'px)' },
    { opacity: 1, transform: 'none' }
  ];
}

/** Travel by distance, not vertex count, along the actual routed edge.
 * Include interior samples so even a straight route fades in and out. */
export function flowFrames(edge: SVGGElement): Keyframe[] {
  const coordinates = (edge.getAttribute('data-visual-flow-path') ?? '').trim().split(/[\s,]+/).filter(Boolean).map(Number);
  if (coordinates.length < 4 || coordinates.length % 2 || coordinates.some(value => !Number.isFinite(value))) return [];
  const points: { x: number; y: number; distance: number }[] = [];
  let distance = 0;
  for (let index = 0; index < coordinates.length; index += 2) {
    const x = coordinates[index], y = coordinates[index + 1];
    const previous = points[points.length - 1];
    if (previous) distance += Math.hypot(x - previous.x, y - previous.y);
    if (!previous || distance > previous.distance) points.push({ x, y, distance });
  }
  if (!distance) return [];
  const offsets = Array.from(new Set([0, .12, .88, 1, ...points.map(point => point.distance / distance)])).sort((a, b) => a - b);
  return offsets.map(offset => {
    const target = offset * distance;
    const found = points.findIndex(point => point.distance >= target);
    const index = found < 0 ? points.length - 1 : Math.max(1, found);
    const a = points[index - 1], b = points[index];
    const fraction = (target - a.distance) / (b.distance - a.distance);
    const x = a.x + (b.x - a.x) * fraction, y = a.y + (b.y - a.y) * fraction;
    return { offset, transform: 'translate(' + x + 'px,' + y + 'px)', opacity: Math.min(1, offset / .12, (1 - offset) / .12) };
  });
}
