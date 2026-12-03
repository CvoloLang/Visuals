/** Animate compatible primitive shapes independently so resizing a frame
 * never stretches its label, and a bar can grow from zero width. */
export type Primitive = {
  node: SVGElement;
  box: DOMRect;
  opacity: string;
  rect?: { x: number; y: number; width: number; height: number };
};

type Animator = (node: SVGElement, frames: Keyframe[], duration?: number) => void;
const textDuration = 160;

function animateLabel(previous: SVGElement | undefined, current: SVGElement, opacity: number, animate: Animator) {
  const changed = previous?.textContent !== current.textContent;
  const from = changed ? Math.min(.3, opacity) : opacity;
  if (from < .99) animate(current, [{ opacity: from }, { opacity: 1 }], textDuration);
}

/** Complex groups such as syntax-highlighted code have nested text lines.
 * Fade only changed lines; the surrounding frame retains its own motion. */
export function animateTextChanges(previous: SVGGElement, current: SVGGElement, animate: Animator) {
  const before = Array.from(previous.querySelectorAll<SVGElement>('text'));
  const after = Array.from(current.querySelectorAll<SVGElement>('text'));
  after.forEach((node, index) => animateLabel(before[index], node, before[index] ? Number(getComputedStyle(before[index]).opacity) : 0, animate));
}

function rectangle(node: SVGRectElement) {
  const style = getComputedStyle(node);
  const values = ['x', 'y', 'width', 'height'].map(name =>
    parseFloat(style.getPropertyValue(name) || node.getAttribute(name) || '0'));
  if (!values.every(Number.isFinite)) return undefined;
  const [x, y, width, height] = values;
  return { x, y, width, height };
}

export function primitiveSnapshots(group: SVGGElement): Primitive[] | undefined {
  const children = Array.from(group.children).filter(node => node.localName !== 'title');
  if (!children.length || children.some(node => !['rect', 'ellipse', 'text'].includes(node.localName))) return undefined;
  return children.map(child => {
    const node = child as SVGElement;
    let box = node.getBoundingClientRect();
    const rect = node.localName === 'rect' ? rectangle(node as SVGRectElement) : undefined;
    // A zero-width rectangle still has an origin. Some engines return an
    // empty client rect for it; use its current SVG geometry instead.
    if (rect) {
      const matrix = (node as SVGRectElement).getScreenCTM();
      if (matrix) {
        const screen = new DOMMatrix([matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f]);
        const a = new DOMPoint(rect.x, rect.y).matrixTransform(screen);
        const b = new DOMPoint(rect.x + rect.width, rect.y + rect.height).matrixTransform(screen);
        box = new DOMRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      }
    }
    return { node, box, opacity: getComputedStyle(node).opacity, rect };
  });
}

function anchor(shape: Primitive) {
  const { box, node } = shape;
  const alignment = node.getAttribute('text-anchor');
  return new DOMPoint(alignment === 'middle' ? box.x + box.width / 2 :
    alignment === 'end' ? box.right : box.x, box.y + box.height / 2);
}

function position(node: SVGElement) {
  node.style.transformOrigin = '0 0';
  node.style.transformBox = 'view-box';
}

/** Return false for structurally different groups; their caller uses a
 * conservative group transition rather than pairing unrelated shapes. */
export function animatePrimitives(before: Primitive[] | undefined, after: Primitive[] | undefined,
  screen: DOMMatrix, animate: Animator): boolean {
  if (!before || !after || before.length !== after.length ||
    before.some((shape, index) => shape.node.localName !== after[index].node.localName)) return false;
  const inverse = screen.inverse();

  for (const [index, current] of after.entries()) {
    const previous = before[index];
    const a = previous.box, b = current.box;
    const origin = new DOMPoint(a.x, a.y).matrixTransform(inverse);
    const target = new DOMPoint(b.x, b.y).matrixTransform(inverse);
    const from: Keyframe = {}, to: Keyframe = {};

    if (previous.rect && current.rect) {
      const end = new DOMPoint(a.right, a.bottom).matrixTransform(inverse);
      const old = { x: origin.x, y: origin.y, width: Math.abs(end.x - origin.x), height: Math.abs(end.y - origin.y) };
      for (const property of ['x', 'y', 'width', 'height'] as const) {
        if (Math.abs(old[property] - current.rect[property]) > .05) {
          from[property] = old[property] + 'px';
          to[property] = current.rect[property] + 'px';
        }
      }
    } else if (current.node.localName === 'text') {
      const start = anchor(previous).matrixTransform(inverse);
      const finish = anchor(current).matrixTransform(inverse);
      const dx = start.x - finish.x, dy = start.y - finish.y;
      if (Math.abs(dx) + Math.abs(dy) > .05) {
        position(current.node);
        from.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        to.transform = 'none';
      }
      // Values change immediately to the truthful final text, then settle.
      // Do not display invented numeric intermediates or overlapping labels.
      animateLabel(previous.node, current.node, Number(previous.opacity), animate);
    } else if (a.width > 0 && a.height > 0 && b.width > 0 && b.height > 0 &&
      Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.width - b.width) + Math.abs(a.height - b.height) > .5) {
      const sx = a.width / b.width, sy = a.height / b.height;
      position(current.node);
      from.transform = 'matrix(' + sx + ',0,0,' + sy + ',' +
        (origin.x - target.x * sx) + ',' + (origin.y - target.y * sy) + ')';
      to.transform = 'none';
    }

    if (Object.keys(from).length) animate(current.node, [from, to]);
  }
  return true;
}
