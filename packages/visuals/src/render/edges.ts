import { escapeXml } from '../markup.ts';
import type { Edge, Layout, Point, Rect, Side, Theme } from './types.ts';
import { linesHeight, textWidth } from './layout.ts';
import { color } from './svg.ts';
import { fail } from './validation.ts';
import { crosses, direction, findDetour, routeConflicts } from './routing.ts';
import { directRoute, roundedPath, curvedPath, flowPoints } from './edge-curves.ts';
export { flowPoints as edgeFlowPoints };

function contains(outer: Rect, inner: Rect) {
  return outer.x <= inner.x && outer.y <= inner.y && outer.x + outer.w >= inner.x + inner.w && outer.y + outer.h >= inner.y + inner.h;
}

function anchor(rect: Rect, side: Side): Point {
  switch (side) {
    case 'top': return { x: rect.x + rect.w / 2, y: rect.y };
    case 'bottom': return { x: rect.x + rect.w / 2, y: rect.y + rect.h };
    case 'left': return { x: rect.x, y: rect.y + rect.h / 2 };
    case 'right': return { x: rect.x + rect.w, y: rect.y + rect.h / 2 };
  }
}

function outward(point: Point, side: Side, distance = 6): Point {
  return {
    x: point.x + (side === 'right' ? distance : side === 'left' ? -distance : 0),
    y: point.y + (side === 'bottom' ? distance : side === 'top' ? -distance : 0)
  };
}

function automaticSides(from: Rect, to: Rect): [Side, Side] {
  if (from.y + from.h <= to.y) return ['bottom', 'top'];
  if (to.y + to.h <= from.y) return ['top', 'bottom'];
  if (from.x + from.w <= to.x) return ['right', 'left'];
  if (to.x + to.w <= from.x) return ['left', 'right'];
  return ['bottom', 'top'];
}

function same(a: Point, b: Point) { return a.x === b.x && a.y === b.y; }

function simplify(points: Point[]) {
  const result: Point[] = [];
  for (const point of points) {
    if (result.length && same(result[result.length - 1], point)) continue;
    const a = result[result.length - 2], b = result[result.length - 1];
    // Remove collinear intermediate points only when the path does not turn back.
    if (a && b && ((a.x === b.x && b.x === point.x && (b.y - a.y) * (point.y - b.y) >= 0) ||
      (a.y === b.y && b.y === point.y && (b.x - a.x) * (point.x - b.x) >= 0))) result.pop();
    result.push(point);
  }
  return result;
}


// Unframed annotations are soft obstacles, unlike actual memory and node
// boundaries. Use the same estimated text metrics as the painter.
function annotationBounds(layout: Layout): Rect[] {
  const { element, bounds, lines } = layout;
  if (element.kind !== 'text' && element.kind !== 'metric') return [];
  let y = bounds.y + (bounds.h - linesHeight(lines)) / 2;
  const align = element.style.textAlign ?? 'center';
  return lines.flatMap((line) => {
    const width = textWidth(line.value, line.size, line.mono);
    const x = align === 'start' ? bounds.x : align === 'end'
      ? bounds.x + bounds.w - width : bounds.x + (bounds.w - width) / 2;
    const rect = { x: x - 4, y: y - 3, w: width + 8, h: line.size + 9 };
    y += line.size + 6;
    return line.value.trim() ? [rect] : [];
  });
}

export function edgeAnnotations(edge: Edge, items: Layout[]): Rect[] {
  return items.filter(({ element }) => element.id !== edge.from && element.id !== edge.to)
    .flatMap(annotationBounds);
}

export function route(edge: Edge, items: Layout[], canvas: Rect, previous: { edge: Edge; points: Point[] }[] = []): Point[] {
  const source = items.find((item) => item.element.id === edge.from)!;
  const target = items.find((item) => item.element.id === edge.to)!;
  const from = source.bounds;
  const to = target.bounds;
  const automatic = automaticSides(from, to);
  if (edge.mode === 'straight' || edge.mode === 'bezier') {
    const fromSide = edge.fromSide ?? automatic[0], toSide = edge.toSide ?? automatic[1];
    return directRoute(edge, anchor(from, fromSide), anchor(to, toSide), fromSide, toSide, canvas);
  }
  const unrelated = previous.filter(item => item.edge.mode !== 'straight' && item.edge.mode !== 'bezier' &&
    ![item.edge.from, item.edge.to].some(id => id === edge.from || id === edge.to)).map(item => item.points);
  const conflict = (a: Point, b: Point) => routeConflicts(a, b, unrelated);
  function attempt(fromSide: Side, toSide: Side): Point[] | undefined {
    const start = anchor(from, fromSide);
    const end = anchor(to, toSide);
    // For composite memory regions, align the port with the incoming pointer
    // when possible. This avoids an unnecessary bend and does not imply that
    // the arrow points at any particular member of the composite value.
    if (target.element.kind === 'cells' || target.element.kind === 'group') {
      if (toSide === 'top' || toSide === 'bottom') {
        end.x = Math.max(to.x + 12, Math.min(to.x + to.w - 12, start.x));
      } else {
        end.y = Math.max(to.y + 12, Math.min(to.y + to.h - 12, start.y));
      }
    }
    const a = outward(start, fromSide), b = outward(end, toSide);
    const blockers = items.filter(({ element, bounds }) =>
      ['group', 'node', 'ellipse', 'code', 'memory-layout', 'bar', 'icon', 'rect', 'circle', 'image'].includes(element.kind) &&
      bounds !== from && bounds !== to && !contains(bounds, from) && !contains(bounds, to) &&
      !contains(from, bounds) && !contains(to, bounds))
      .map(({ bounds }) => ({ x: bounds.x - 4, y: bounds.y - 4, w: bounds.w + 8, h: bounds.h + 8 }));
    const annotations = edgeAnnotations(edge, items);
    const corridors = [...blockers, ...annotations];
    // Try straight, elbow and corridor paths. Candidate corridors are derived
    // from obstacle boundaries; no pixel-based search or unbounded recursion.
    const routeVertices = unrelated.flat();
    const xs = Array.from(new Set([(a.x + b.x) / 2, 10, canvas.w - 10,
      ...corridors.flatMap(r => [r.x - 3, r.x + r.w + 3]),
      ...routeVertices.flatMap(p => [p.x - 8, p.x + 8])]));
    const ys = Array.from(new Set([(a.y + b.y) / 2, 10, canvas.h - 10,
      ...corridors.flatMap(r => [r.y - 3, r.y + r.h + 3]),
      ...routeVertices.flatMap(p => [p.y - 8, p.y + 8])]));
    const middleY = (start.y + end.y) / 2;
    const centeredBranch = !edge.arrow && fromSide === 'bottom' && toSide === 'top' && start.y < end.y;
    const candidates: Point[][] = [
      ...(centeredBranch ? [[a, { x: a.x, y: middleY }, { x: b.x, y: middleY }, b]] : []),
      [a, { x: a.x, y: b.y }, b],
      [a, { x: b.x, y: a.y }, b],
      ...xs.map((x) => [a, { x, y: a.y }, { x, y: b.y }, b]),
      ...ys.map((y) => [a, { x: a.x, y }, { x: b.x, y }, b])
    ];
    const obstacles = [...blockers, from, to];
    let best: Point[] | undefined;
    let cost = Infinity;
    function consider(middle: Point[]) {
      const points = simplify([start, ...middle, end]);
      if (points.length < 2) return;
      if (points.slice(2).some((point, i) => (direction(points[i], points[i + 1]) + 2) % 4 === direction(points[i + 1], point))) return;
      if (points.some((p) => p.x < 4 || p.y < 4 || p.x > canvas.w - 4 || p.y > canvas.h - 4)) return;
      if (points.slice(1).some((point, i) => obstacles.some((rect) => crosses(points[i], point, rect)))) return;
      const length = points.slice(1).reduce((sum, point, i) =>
        sum + Math.abs(point.x - points[i].x) + Math.abs(point.y - points[i].y), 0) + 20 * (points.length - 2);
      // Prefer clear routes when comparable, but do not create several
      // unnecessary bends just to avoid an unframed text annotation.
      const intersections = annotations.filter((rect) =>
        points.slice(1).some((point, i) => crosses(points[i], point, rect))).length;
      // Short terminal legs shrink the arrowhead and put it on the corner.
      // Prefer a corridor with room for the shaft, head and endpoint gap.
      const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
      const firstLeg = distance(points[0], points[1]);
      const lastLeg = distance(points[points.length - 2], points[points.length - 1]);
      const clearance = edge.arrow && points.length > 2
        ? 4 * (Math.max(0, edge.gap + 12 - firstLeg) + Math.max(0, edge.gap + 18 - lastLeg))
        : 0;
      // Prefer a shared horizontal branch centered in the whitespace rather
      // than a short terminal leg right against a child node.
      const branchPenalty = centeredBranch && start.x !== end.x
        ? points.slice(1).reduce((sum, point, index) => {
          const previous = points[index];
          return sum + (point.y === previous.y ? Math.abs(point.y - middleY) * .25 : 0);
        }, 0) : 0;
      const conflicts = points.slice(1).reduce((sum, point, i) => sum + conflict(points[i], point), 0);
      const score = length + intersections * 8 + clearance + branchPenalty + conflicts;
      if (score < cost) { best = points; cost = score; }
    }
    for (const candidate of candidates) consider(candidate);
    if (!best || best.slice(1).some((point, i) => conflict(best![i], point) > 0)) {
      const detour = findDetour(a, b, direction(start, a), direction(b, end), obstacles, canvas, conflict);
      if (detour) consider(detour);
    }
    return best;
  }

  const preferred = attempt(edge.fromSide ?? automatic[0], edge.toSide ?? automatic[1]);
  if (preferred) return insetEdgeEndpoints(preferred, edge.gap);
  // Explicit ports are a contract. Only unspecified ports may be retried.
  const sides: Side[] = ['top', 'right', 'bottom', 'left'];
  let best: Point[] | undefined;
  let cost = Infinity;
  for (const fromSide of edge.fromSide ? [edge.fromSide] : sides) {
    for (const toSide of edge.toSide ? [edge.toSide] : sides) {
      if (fromSide === (edge.fromSide ?? automatic[0]) && toSide === (edge.toSide ?? automatic[1])) continue;
      const points = attempt(fromSide, toSide);
      if (!points) continue;
      const score = points.slice(1).reduce((sum, p, i) => sum + Math.abs(p.x - points[i].x) +
        Math.abs(p.y - points[i].y) + conflict(points[i], p), 0) + 20 * (points.length - 2);
      if (score < cost) { best = points; cost = score; }
    }
  }
  if (!best) fail('cannot route ' + edge.from + ' → ' + edge.to + '; increase gaps or specify edge sides');
  return insetEdgeEndpoints(best, edge.gap);
}

/** Leave breathing room at both endpoints without rerouting the edge.
 * Cap the inset for short legs so even tightly packed nodes remain connected.
 * A straight path shares its available length between the two insets.
 */
function insetEdgeEndpoints(points: Point[], gap: number): Point[] {
  if (gap === 0 || points.length < 2) return points;
  const inset = (point: Point, neighbor: Point): Point => {
    const length = Math.abs(neighbor.x - point.x) + Math.abs(neighbor.y - point.y);
    const distance = Math.min(gap, length / (points.length === 2 ? 3 : 2));
    return {
      x: point.x + Math.sign(neighbor.x - point.x) * distance,
      y: point.y + Math.sign(neighbor.y - point.y) * distance
    };
  };
  const last = points.length - 1;
  return [inset(points[0], points[1]), ...points.slice(1, last), inset(points[last], points[last - 1])];
}

/** Hide only the parts of a shaft behind text, not the underlying diagram.
 * Geometric clipping avoids opaque backgrounds and document-wide SVG IDs.
 */
function visibleShaft(points: Point[], annotations: Rect[]): Point[][] {
  if (!annotations.some((rect) => points.slice(1).some((p, i) => crosses(points[i], p, rect)))) {
    return [points];
  }
  const result: Point[][] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const vertical = a.x === b.x;
    const start = vertical ? a.y : a.x;
    const end = vertical ? b.y : b.x;
    const length = Math.abs(end - start);
    if (!length) continue;
    const direction = Math.sign(end - start);
    const pointAt = (distance: number): Point => vertical
      ? { x: a.x, y: start + direction * distance }
      : { x: start + direction * distance, y: a.y };
    const hidden = annotations.filter((rect) => crosses(a, b, rect)).map((rect) => {
      const low = vertical ? rect.y : rect.x;
      const high = low + (vertical ? rect.h : rect.w);
      return {
        from: Math.max(0, Math.min((low - start) * direction, (high - start) * direction)),
        to: Math.min(length, Math.max((low - start) * direction, (high - start) * direction))
      };
    }).sort((a, b) => a.from - b.from);
    function append(from: number, to: number) {
      if (to <= from) return;
      const first = pointAt(from), last = pointAt(to);
      const previous = result[result.length - 1];
      if (previous && same(previous[previous.length - 1], first)) previous.push(last);
      else result.push([first, last]);
    }
    let cursor = 0;
    for (const interval of hidden) {
      append(cursor, interval.from);
      cursor = Math.max(cursor, interval.to);
    }
    append(cursor, length);
  }
  return result;
}

export function paintEdge(points: Point[], edge: Edge, theme: Theme, annotations: Rect[]) {
  if (edge.mode === 'straight' || edge.mode === 'bezier') {
    const path = curvedPath(points, edge);
    const stroke = edge.style.stroke ?? edge.style.color ?? color(theme, edge.tone);
    const opacity = edge.style.strokeOpacity ?? 1;
    const width = edge.style.strokeWidth ?? 1.8;
    const label = edge.label ? '<text x="' + path.label.x + '" y="' + (path.label.y - 7) +
      '" font-size="13" text-anchor="middle" fill="' + (edge.style.textColor ?? color(theme, 'foreground')) +
      '">' + escapeXml(edge.label) + '</text>' : '';
    return '<path d="' + path.d + '" fill="none" stroke="' + stroke + '" stroke-opacity="' + opacity +
      '" stroke-width="' + width + '" stroke-linecap="butt"' + (edge.style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>' +
      (path.head ? '<polygon points="' + path.head.map(p => p.x + ',' + p.y).join(' ') +
        '" fill="' + stroke + '" fill-opacity="' + opacity + '"/>' : '') + label;
  }
  const end = points[points.length - 1], prev = points[points.length - 2];
  const dx = Math.sign(end.x - prev.x), dy = Math.sign(end.y - prev.y);
  const tipLength = edge.arrow ? Math.min(9, Math.abs(end.x - prev.x) + Math.abs(end.y - prev.y)) : 0;
  const halfHead = Math.min(4, tipLength * 4 / 9);
  const base = { x: end.x - tipLength * dx, y: end.y - tipLength * dy };
  const stroke = edge.style.stroke ?? edge.style.color ?? color(theme, edge.tone);
  const opacity = edge.style.strokeOpacity ?? 1;
  const width = edge.style.strokeWidth ?? 1.8;
  const longest = points.slice(1).map((p, i) => ({a: points[i], b: p, length: Math.abs(p.x - points[i].x) + Math.abs(p.y - points[i].y)})).sort((a,b) => b.length - a.length)[0];
  const label = edge.label ? '<text x="' + ((longest.a.x + longest.b.x)/2 + (longest.a.x === longest.b.x ? 8 : 0)) + '" y="' + ((longest.a.y + longest.b.y)/2 - 7) + '" font-size="13" text-anchor="' + (longest.a.x === longest.b.x ? 'start' : 'middle') + '" fill="' + (edge.style.textColor ?? color(theme, 'foreground')) + '">' + escapeXml(edge.label) + '</text>' : '';
  const shaft = visibleShaft([...points.slice(0, -1), base], annotations);
  return shaft.map((part) => (edge.mode === 'rounded' && shaft.length === 1 && !annotations.some(rect => points.slice(1).some((point, i) => crosses(points[i], point, rect)))
    ? '<path d="' + roundedPath(part).d + '"'
    : '<polyline points="' + part.map((p) => p.x + ',' + p.y).join(' ') + '"') +
    ' fill="none" stroke="' + stroke + '" stroke-opacity="' + opacity + '" stroke-width="' + width + '" stroke-linejoin="round" stroke-linecap="round"' + (edge.style.dashed ? ' stroke-dasharray="6 4"' : '') + '/>').join('') +
    (edge.arrow ? '<polygon points="' + end.x + ',' + end.y + ' ' + (base.x - halfHead * dy) + ',' + (base.y + halfHead * dx) +
    ' ' + (base.x + halfHead * dy) + ',' + (base.y - halfHead * dx) + '" fill="' + stroke + '" fill-opacity="' + opacity + '"/>' : '') + label;
}
