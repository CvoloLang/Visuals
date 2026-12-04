import { animatePrimitives, animateTextChanges, primitiveSnapshots, type Primitive } from './motion/shapes.ts';
import { planSemanticMotion, swapFrames, revealFrames, flowFrames } from './motion/semantic.ts';

/** Animate independent SVG groups by stable keys. All animation state
 * belongs to the host, not the authored model or the portable SVG. */
type ShapeStyle = { fill: string; stroke: string; fillOpacity: string; strokeOpacity: string; opacity: string; transform: string };
type Snapshot = { box: DOMRect; vectorScreen?: DOMMatrix; node: SVGGElement; clone: SVGGElement; colors: ShapeStyle[]; opacity: string; primitives?: Primitive[]; remaining?: number };
type Departure = { node: SVGGElement; animation: Animation };
type Motion = { animations: Set<Animation>; cancelFrames: Set<() => void>; ghosts: Set<SVGGElement>; departures: Map<string, Departure> };
const activeMotion = new WeakMap<HTMLElement, Motion>();
// Smoothstep: zero velocity at both ends, with the same curve for SVG routes.
const timing = { duration: 400, easing: 'cubic-bezier(.333333,0,.666667,1)', fill: 'backwards' as const };
// Obsolete routes must disappear before moving nodes reach their new positions.
const edgeExitDuration = 100;

export function cancelVisualMotion(host: HTMLElement) {
  const motion = activeMotion.get(host);
  if (!motion) return;
  for (const cancel of motion.cancelFrames) cancel();
  for (const animation of motion.animations) animation.cancel();
  for (const ghost of motion.ghosts) ghost.remove();
  activeMotion.delete(host);
}

function shapes(node: SVGGElement) {
  return Array.from(node.querySelectorAll<SVGElement>('rect,ellipse,path,polygon,polyline,text,tspan'));
}

function curvedVector(node: SVGGElement): SVGPathElement | null {
  const path = node.querySelector<SVGPathElement>(':scope > path[data-vector-shape]');
  return path && /[CQA]/.test(path.getAttribute('d') ?? '') ? path : null;
}

/** Allow ordinary movement and proportional resizing of the same curve.
 * A different contour (e.g. different sector angles) cannot be recovered
 * by scaling its bounding box. Commands are renderer-generated absolute
 * M/L/Q/C/A/Z; arc radii are lengths, flags are not coordinates. */
function sameCurveShape(previous: SVGPathElement | null, current: SVGPathElement | null): boolean {
  if (!previous || !current) return false;
  const parse = (path: SVGPathElement) => Array.from((path.getAttribute('d') ?? '').matchAll(/([MLQCAZ])([^MLQCAZ]*)/g),
    match => ({ op: match[1], values: points(match[2]) }));
  const before = parse(previous), after = parse(current);
  if (!before.length || before.length !== after.length || before[0].op !== 'M' ||
    before.some((command, index) => command.op !== after[index].op || command.values.length !== after[index].values.length)) return false;
  const coordinates = (commands: ReturnType<typeof parse>) => commands.flatMap(command =>
    command.op === 'A' ? command.values.slice(5) : command.values);
  const a = coordinates(before), b = coordinates(after);
  if (a.length < 2 || a.length !== b.length || a.length % 2 || [...a, ...b].some(value => !Number.isFinite(value))) return false;
  const offset = (values: number[], index: number) => values[index] - values[index % 2];
  let largest = 0, scale = 1;
  for (let index = 2; index < b.length; index++) {
    const distance = Math.abs(offset(b, index));
    if (distance <= largest) continue;
    largest = distance;
    scale = offset(a, index) / offset(b, index);
  }
  if (!(scale > 0) || !Number.isFinite(scale)) return false;
  const near = (left: number, right: number) => Math.abs(left - right) < .001;
  if (a.some((_, index) => !near(offset(a, index), offset(b, index) * scale))) return false;
  return before.every((command, index) => {
    if (command.op !== 'A') return true;
    const next = after[index].values;
    return near(command.values[0], next[0] * scale) && near(command.values[1], next[1] * scale) &&
      command.values.slice(2, 5).every((value, i) => value === next[i + 2]);
  });
}

/** Stroke-only paths can have a zero-width or zero-height geometric box.
 * Keep them in the stable-key transition without dividing by zero. */
function motionBox(node: SVGGElement): DOMRect {
  // Firefox may include stroke extents in the client rectangle of a path.
  // Curves need the geometric bounds so proportional movement does not
  // turn a constant stroke width into a spurious change in the radius.
  const curve = curvedVector(node);
  const matrix = curve?.getScreenCTM();
  if (curve && matrix) {
    const geometry = curve.getBBox();
    const corners = [
      new DOMPoint(geometry.x, geometry.y),
      new DOMPoint(geometry.x + geometry.width, geometry.y),
      new DOMPoint(geometry.x, geometry.y + geometry.height),
      new DOMPoint(geometry.x + geometry.width, geometry.y + geometry.height)
    ].map(point => point.matrixTransform(matrix));
    const xs = corners.map(point => point.x), ys = corners.map(point => point.y);
    const left = Math.min(...xs), top = Math.min(...ys);
    const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
    if (width > 0 && height > 0) return new DOMRect(left, top, width, height);
  }
  const box = node.getBoundingClientRect();
  if ((box.width > 0 || box.height > 0) && node.querySelector(':scope > path') &&
    (!box.width || !box.height)) {
    return new DOMRect(box.x - (box.width ? 0 : .5), box.y - (box.height ? 0 : .5),
      box.width || 1, box.height || 1);
  }
  return box;
}

function snapshot(node: SVGGElement): Snapshot | undefined {
  const box = motionBox(node);
  if (box.width <= 0 || box.height <= 0) return undefined;
  const colors = shapes(node).map(shape => {
    const style = getComputedStyle(shape);
    return { fill: style.fill, stroke: style.stroke, fillOpacity: style.fillOpacity,
      strokeOpacity: style.strokeOpacity, opacity: style.opacity, transform: style.transform };
  });
  const vector = node.querySelector<SVGPathElement>(':scope > path[data-vector-shape]');
  const matrix = vector?.getScreenCTM();
  const vectorScreen = matrix ? new DOMMatrix([matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f]) : undefined;
  return { box, vectorScreen, node, clone: node.cloneNode(true) as SVGGElement, colors,
    opacity: getComputedStyle(node).opacity, primitives: primitiveSnapshots(node) };
}

function snapshots(svg: SVGSVGElement): Map<string, Snapshot> {
  const result = new Map<string, Snapshot>();
  for (const node of svg.querySelectorAll<SVGGElement>('[data-visual-key]')) {
    const item = snapshot(node);
    if (item) result.set(node.dataset.visualKey!, item);
  }
  return result;
}

/** Carry a disappearing object only for its remaining animation time. A
 * returning ID can then continue from its actual position and opacity. */
function captureDepartures(before: Map<string, Snapshot>, motion: Motion | undefined) {
  if (!motion) return;
  let retained = 0;
  for (const [key, { node, animation }] of motion.departures) {
    if (before.has(key) || !node.isConnected || retained >= 128) continue;
    const remaining = Number(animation.effect?.getTiming().duration) - Number(animation.currentTime ?? 0);
    if (!Number.isFinite(remaining) || remaining <= 0) continue;
    const item = snapshot(node);
    if (item) {
      item.remaining = remaining;
      before.set(key, item);
      retained++;
    }
  }
}

/** A clone normally contains final SVG attributes, not the current animated
 * CSS geometry. Freeze only the outgoing copy before moving it to a new SVG. */
function freezeGhost(previous: Snapshot) {
  const ghost = previous.clone;
  for (const [index, shape] of shapes(ghost).entries()) {
    const style = previous.colors[index];
    for (const property of ['fill', 'stroke', 'fillOpacity', 'strokeOpacity', 'opacity', 'transform'] as const) {
      shape.style[property] = style[property];
    }
  }
  const children = Array.from(ghost.children).filter(node => node.localName !== 'title');
  for (const [index, primitive] of (previous.primitives ?? []).entries()) {
    if (!primitive.rect) continue;
    const shape = children[index] as SVGElement;
    for (const property of ['x', 'y', 'width', 'height'] as const) {
      shape.style.setProperty(property, primitive.rect[property] + 'px');
    }
  }
  ghost.style.removeProperty('transform');
  return ghost;
}

function screenMatrix(svg: SVGSVGElement): DOMMatrix | null {
  const matrix = svg.getScreenCTM();
  if (!matrix || ![matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f].every(Number.isFinite) ||
    Math.abs(matrix.a * matrix.d - matrix.b * matrix.c) < 1e-10) return null;
  return new DOMMatrix([matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f]);
}

function transform(from: DOMRect, to: DOMRect, screen: DOMMatrix): string {
  const inverse = screen.inverse();
  const origin = new DOMPoint(from.left, from.top).matrixTransform(inverse);
  const target = new DOMPoint(to.left, to.top).matrixTransform(inverse);
  const scaleX = from.width / to.width;
  const scaleY = from.height / to.height;
  return 'matrix(' + scaleX + ',0,0,' + scaleY + ',' +
    (origin.x - target.x * scaleX) + ',' + (origin.y - target.y * scaleY) + ')';
}

function animate(motion: Motion, node: Element, frames: Keyframe[], complete?: () => void, duration = timing.duration, options: KeyframeAnimationOptions = {}) {
  const animation = node.animate(frames, { ...timing, duration, ...options });
  motion.animations.add(animation);
  const cleanup = () => {
    motion.animations.delete(animation);
    complete?.();
  };
  animation.onfinish = cleanup;
  animation.oncancel = cleanup;
  return animation;
}

function prepareGhost(node: SVGGElement) {
  for (const attribute of Array.from(node.attributes)) {
    if (attribute.name.startsWith('data-visual-') || ['tabindex', 'role', 'aria-pressed', 'aria-label'].includes(attribute.name)) {
      node.removeAttribute(attribute.name);
    }
  }
  node.setAttribute('aria-hidden', 'true');
  node.setAttribute('data-motion-ghost', '');
  node.style.pointerEvents = 'none';
  node.style.transformOrigin = '0 0';
  node.style.transformBox = 'view-box';
}

function animateColors(motion: Motion, previous: Snapshot, current: Snapshot) {
  const before = shapes(previous.clone);
  const after = shapes(current.node);
  if (before.length !== after.length || before.some((shape, index) => shape.tagName !== after[index].tagName)) return;
  after.forEach((shape, index) => {
    const oldColors = previous.colors[index];
    const newColors = current.colors[index];
    const from: Keyframe = {};
    const to: Keyframe = {};
    for (const property of ['fill', 'stroke', 'fillOpacity', 'strokeOpacity'] as const) {
      if (oldColors[property] !== newColors[property] && oldColors[property] !== 'none' && newColors[property] !== 'none') {
        from[property] = oldColors[property];
        to[property] = newColors[property];
      }
    }
    if (Object.keys(from).length) animate(motion, shape, [from, to]);
  });
}

type EdgeSnapshot = { key: string; clone: SVGGElement; markup: string; opacity: number };
function edgeSnapshots(svg: SVGSVGElement): Map<string, EdgeSnapshot> {
  return new Map(Array.from(svg.querySelectorAll<SVGGElement>('[data-visual-edge]'), node => [
    node.dataset.visualEdge!, { key: node.dataset.visualEdge!, clone: node.cloneNode(true) as SVGGElement, markup: node.innerHTML, opacity: Number(getComputedStyle(node).opacity) }
  ]));
}

function points(value: string | null): number[] {
  return (value ?? '').trim().split(/[\s,]+/).filter(Boolean).map(Number);
}

type CoordinateTransition = { shape: Element; from: number[]; to: number[]; final: string;
  attribute: 'points' | 'd'; commands?: string[] };

function linearVector(node: SVGGElement) {
  const path = node.querySelector<SVGPathElement>(':scope > path[data-vector-shape]');
  const d = path?.getAttribute('d') ?? '';
  // Multi-vertex line/area charts are ordinary renderer-generated M/L/Z paths.
  // Keep the established two-point line and curved-vector behavior.
  if (!path || /[ACQ]/.test(d) || (d.match(/L/g)?.length ?? 0) < 2) return undefined;
  return { path, d, commands: d.match(/[MLZ]/g) ?? [], coordinates: points(d.replace(/[MLZ]/g, ' ')) };
}

function interpolateLinearVector(motion: Motion, previous: Snapshot, current: Snapshot, screen: DOMMatrix): boolean {
  const a = linearVector(previous.clone), b = linearVector(current.node);
  if (!a && !b) return false;
  // Incompatible topology uses the truthful final contour, never a box stretch.
  if (!a || !b || !previous.vectorScreen || a.commands.join('') !== b.commands.join('') ||
    a.coordinates.length !== b.coordinates.length || a.coordinates.length % 2 ||
    b.commands.filter(command => command !== 'Z').length * 2 !== b.coordinates.length ||
    [...a.coordinates, ...b.coordinates].some(value => !Number.isFinite(value))) return true;
  const conversion = screen.inverse().multiply(previous.vectorScreen);
  const from: number[] = [];
  for (let i = 0; i < a.coordinates.length; i += 2) {
    const point = new DOMPoint(a.coordinates[i], a.coordinates[i + 1]).matrixTransform(conversion);
    from.push(point.x, point.y);
  }
  if (from.some((value, index) => Math.abs(value - b.coordinates[index]) > .001)) {
    animateCoordinates(motion, [{ shape: b.path, from, to: b.coordinates, final: b.d, attribute: 'd', commands: b.commands }]);
  }
  return true;
}

/** Interpolate only compatible paths (same count and orientation of
 * segments, no labels or clipping changes). Otherwise cross-fade. */
function interpolateEdge(motion: Motion, previous: SVGGElement, current: SVGGElement, conversion: DOMMatrix): boolean {
  if (previous.querySelector('text') || current.querySelector('text')) return false;
  if (previous.querySelectorAll('polyline,path').length !== 1 || current.querySelectorAll('polyline,path').length !== 1) return false;
  const oldShapes = Array.from(previous.children);
  const newShapes = Array.from(current.children);
  if (oldShapes.length !== newShapes.length) return false;
  const transitions: CoordinateTransition[] = [];
  for (const [index, shape] of newShapes.entries()) {
    const oldShape = oldShapes[index];
    if (shape.tagName !== oldShape.tagName || !['polyline', 'polygon', 'path'].includes(shape.tagName)) return false;
    if (['fill', 'stroke', 'stroke-width', 'stroke-opacity', 'fill-opacity', 'stroke-dasharray'].some(attribute =>
      shape.getAttribute(attribute) !== oldShape.getAttribute(attribute))) return false;
    const attribute = shape.tagName === 'path' ? 'd' : 'points';
    const final = shape.getAttribute(attribute) ?? '';
    const oldValue = oldShape.getAttribute(attribute) ?? '';
    // Renderer paths consist of absolute M/L/Q/C commands with paired
    // coordinates. Only identical command sequences can be interpolated.
    const commands = attribute === 'd' ? final.match(/[MLQC]/g) ?? [] : undefined;
    if (commands && commands.join('') !== (oldValue.match(/[MLQC]/g) ?? []).join('')) return false;
    const coordinates = (value: string) => points(commands ? value.replace(/[MLQC]/g, ' ') : value);
    const raw = coordinates(oldValue);
    const to = coordinates(final);
    if (commands && commands.reduce((sum, command) => sum + (command === 'C' ? 6 : command === 'Q' ? 4 : 2), 0) !== to.length) return false;
    if (raw.length !== to.length || raw.length < 4 || raw.length % 2 || [...raw, ...to].some(value => !Number.isFinite(value))) return false;
    const from: number[] = [];
    for (let position = 0; position < raw.length; position += 2) {
      const point = new DOMPoint(raw[position], raw[position + 1]).matrixTransform(conversion);
      from.push(point.x, point.y);
    }
    if (shape.tagName === 'polyline') {
      for (let position = 2; position < to.length; position += 2) {
        const oldVertical = Math.abs(from[position] - from[position - 2]) < .001;
        const newVertical = Math.abs(to[position] - to[position - 2]) < .001;
        if (oldVertical !== newVertical) return false;
      }
    }
    transitions.push({ shape, from, to, final, attribute, commands });
  }
  animateCoordinates(motion, transitions);
  return true;
}

/** Use the actual displayed coordinates for interrupted motion. The caller
 * captures them before cancellation restores the final authored geometry. */
function animateCoordinates(motion: Motion, transitions: CoordinateTransition[]) {
  let frame = 0;
  const start = performance.now();
  function restore() {
    cancelAnimationFrame(frame);
    for (const transition of transitions) transition.shape.setAttribute(transition.attribute, transition.final);
    motion.cancelFrames.delete(restore);
  }
  function draw(progress: number) {
    const eased = progress * progress * (3 - 2 * progress);
    for (const { shape, from, to, attribute, commands } of transitions) {
      const coordinates = from.map((value, index) => value + (to[index] - value) * eased);
      if (commands) {
        let index = 0;
        shape.setAttribute(attribute, commands.map(command => {
          if (command === 'Z') return 'Z';
          const count = command === 'C' ? 6 : command === 'Q' ? 4 : 2;
          const values = coordinates.slice(index, index + count);
          index += count;
          return command + ' ' + values.join(' ');
        }).join(' '));
      } else {
        const pairs: string[] = [];
        for (let index = 0; index < coordinates.length; index += 2) pairs.push(coordinates[index] + ',' + coordinates[index + 1]);
        shape.setAttribute(attribute, pairs.join(' '));
      }
    }
  }
  function tick(now: number) {
    const progress = Math.min(1, Math.max(0, (now - start) / timing.duration));
    if (progress >= 1) { restore(); return; }
    draw(progress);
    frame = requestAnimationFrame(tick);
  }
  draw(0);
  motion.cancelFrames.add(restore);
  frame = requestAnimationFrame(tick);
}

/** Animate the scroll viewport, not the SVG: geometry keeps its final
 * scale and the article follows the displayed height. On interruption
 * the next redraw starts from the current animated height. */
function animateHeight(motion: Motion, host: HTMLElement, from: number) {
  const to = parseFloat(getComputedStyle(host).height);
  if (!Number.isFinite(from) || !Number.isFinite(to) || Math.abs(from - to) < .5) return;
  host.setAttribute('data-motion-height', '');
  const animation = animate(motion, host, [
    { height: from + 'px' },
    { height: to + 'px' }
  ], undefined, timing.duration);
  // Synchronous cleanup on cancellation prevents stale callbacks from
  // removing the clipping attribute of a subsequent transition.
  const cleanup = () => {
    host.removeAttribute('data-motion-height');
    motion.cancelFrames.delete(cleanup);
  };
  motion.cancelFrames.add(cleanup);
  const finish = animation.onfinish;
  animation.onfinish = event => {
    finish?.call(animation, event);
    if (motion.cancelFrames.has(cleanup)) cleanup();
  };
}

export function replaceVisualSvg(host: HTMLElement, markup: string, animateChanges = true) {
  const old = host.querySelector('svg');
  const shouldAnimate = animateChanges && old && typeof old.animate === 'function' &&
    !host.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const oldHeight = shouldAnimate ? parseFloat(getComputedStyle(host).height) : 0;
  const before = shouldAnimate ? snapshots(old) : new Map<string, Snapshot>();
  if (shouldAnimate) captureDepartures(before, activeMotion.get(host));
  const previousEdges = shouldAnimate ? edgeSnapshots(old) : new Map<string, EdgeSnapshot>();
  const oldScreen = shouldAnimate ? screenMatrix(old) : null;
  // Capture the actual in-flight geometry before canceling the old motion.
  cancelVisualMotion(host);
  host.innerHTML = markup;
  const svg = host.querySelector('svg');
  const screen = svg ? screenMatrix(svg) : null;
  if (!shouldAnimate || !svg || !screen || !screen.a || !screen.d) return;

  const motion: Motion = { animations: new Set(), cancelFrames: new Set(), ghosts: new Set(), departures: new Map() };
  activeMotion.set(host, motion);
  animateHeight(motion, host, oldHeight);
  const after = snapshots(svg);
  const semantic = planSemanticMotion(old, svg, before, after);
  for (const [key, current] of after) {
    const previous = semantic.transfers.get(key) ?? before.get(key);
    current.node.style.transformOrigin = '0 0';
    current.node.style.transformBox = 'view-box';
    if (!previous) {
      // A newly visible filled sector must not briefly leave an empty wedge.
      if (curvedVector(current.node) && current.node.querySelector('path')?.getAttribute('fill') !== 'none') continue;
      const parent = semantic.reveals.get(key);
      animate(motion, current.node, parent ? revealFrames(parent.box, current.box, screen) : [{ opacity: 0 }, { opacity: 1 }]);
      continue;
    }
    const a = previous.box;
    const b = current.box;
    const displaced = Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.width - b.width) + Math.abs(a.height - b.height) > .5;
    const side = semantic.swaps.get(key);
    const swap = side === undefined ? undefined : swapFrames(a, b, svg, screen, side);
    if (swap) animate(motion, current.node, swap);
    const vector = !swap && interpolateLinearVector(motion, previous, current, screen);
    const primitives = swap || vector || animatePrimitives(previous.primitives, current.primitives, screen,
      (node, frames, duration) => animate(motion, node, frames, undefined, duration));
    // A changed curved contour is not an affine resize of its previous
    // bounding box. In particular, pie sectors must keep their true radii
    // and shared center. Use the final contour rather than stretching it.
    const oldCurve = curvedVector(previous.clone);
    const newCurve = curvedVector(current.node);
    const changedCurve = (oldCurve || newCurve) && !sameCurveShape(oldCurve, newCurve);
    const resize = !primitives && displaced && !changedCurve;
    if (resize || Number(previous.opacity) < .99) {
      const from: Keyframe = { opacity: Number(previous.opacity) };
      const to: Keyframe = { opacity: 1 };
      if (resize) {
        // Complex code/icon groups retain the existing whole-group fallback.
        from.transform = transform(a, b, screen);
        to.transform = 'none';
      }
      animate(motion, current.node, [from, to]);
    }
    if (!primitives || swap) {
      const textOpacities = shapes(previous.node).flatMap((shape, index) =>
        shape.localName === 'text' ? [Number(previous.colors[index].opacity)] : []);
      animateTextChanges(previous.node, current.node, textOpacities,
        (node, frames, duration) => animate(motion, node, frames, undefined, duration));
    }
    animateColors(motion, previous, current);
  }
  for (const [key, previous] of before) {
    if (after.has(key) || semantic.consumed.has(key)) continue;
    // A vanished filled curve (such as a zero-share sector) must not cover
    // a surviving sector with a stale ghost during the transition.
    const curve = curvedVector(previous.clone);
    if (curve && curve.getAttribute('fill') !== 'none') continue;
    const ghost = freezeGhost(previous);
    prepareGhost(ghost);
    svg.append(ghost);
    const box = motionBox(ghost);
    if (!box.width || !box.height) { ghost.remove(); continue; }
    ghost.style.transform = transform(previous.box, box, screen);
    motion.ghosts.add(ghost);
    const animation = animate(motion, ghost, [{ opacity: Number(previous.opacity) }, { opacity: 0 }], () => {
      ghost.remove();
      motion.ghosts.delete(ghost);
      motion.departures.delete(key);
    }, previous.remaining);
    motion.departures.set(key, { node: ghost, animation });
  }

  if (!oldScreen) return;
  const conversion = screen.inverse().multiply(oldScreen);
  const unchangedProjection = Math.abs(conversion.a - 1) + Math.abs(conversion.d - 1) +
    Math.abs(conversion.b) + Math.abs(conversion.c) + Math.abs(conversion.e) + Math.abs(conversion.f) < .001;
  const currentEdges = Array.from(svg.querySelectorAll<SVGGElement>('[data-visual-edge]'));
  function fadeOld(previous: EdgeSnapshot) {
    const ghost = previous.clone;
    prepareGhost(ghost);
    ghost.setAttribute('data-motion-edge-exit', '');
    ghost.setAttribute('transform', 'matrix(' + [conversion.a, conversion.b, conversion.c, conversion.d, conversion.e, conversion.f].join(' ') + ')');
    svg!.append(ghost);
    motion.ghosts.add(ghost);
    animate(motion, ghost, [{ opacity: previous.opacity }, { opacity: 0 }], () => {
      ghost.remove();
      motion.ghosts.delete(ghost);
    }, edgeExitDuration, { easing: 'cubic-bezier(.15,.65,.35,1)' });
  }
  for (const edge of currentEdges) {
    const key = edge.dataset.visualEdge!;
    const previous = previousEdges.get(key);
    previousEdges.delete(key);
    if (previous && previous.markup === edge.innerHTML && unchangedProjection) {
      if (previous.opacity < .99) animate(motion, edge, [{ opacity: previous.opacity }, { opacity: 1 }]);
      continue;
    }
    if (previous && interpolateEdge(motion, previous.clone, edge, conversion)) {
      // A short softening of the moving route makes a reparented branch
      // easier to follow without flashing an otherwise unchanged edge.
      animate(motion, edge, [
        { opacity: previous.opacity, offset: 0 },
        { opacity: Math.min(previous.opacity, .82), offset: .35 },
        { opacity: 1, offset: 1 }
      ]);
      continue;
    }
    if (previous) fadeOld(previous);
    animate(motion, edge, [{ opacity: 0 }, { opacity: 1 }]);
  }
  for (const previous of previousEdges.values()) fadeOld(previous);

  // A pulse follows the final route, after geometry has settled. It never
  // participates in state, inspection, or the portable SVG export.
  for (const effect of semantic.flows) {
    const edge = currentEdges.find(node => node.dataset.visualEdge === effect.from + ':' + effect.to + ':0');
    if (!edge) continue;
    const frames = flowFrames(edge);
    if (!frames.length) continue;
    const marker = svg.ownerDocument.createElementNS(svg.namespaceURI, 'g') as SVGGElement;
    const dot = svg.ownerDocument.createElementNS(svg.namespaceURI, 'circle');
    prepareGhost(marker);
    marker.setAttribute('data-motion-flow', '');
    dot.setAttribute('r', '4');
    const shaft = edge.querySelector('polyline,path');
    const head = edge.querySelector('polygon');
    dot.setAttribute('fill', shaft ? getComputedStyle(shaft).stroke : head ? getComputedStyle(head).fill : 'var(--book-diagram-owner)');
    marker.append(dot);
    svg.append(marker);
    motion.ghosts.add(marker);
    animate(motion, marker, frames, () => {
      marker.remove();
      motion.ghosts.delete(marker);
    }, 420, { delay: effect.delay ?? timing.duration, easing: 'linear' });
  }
}
