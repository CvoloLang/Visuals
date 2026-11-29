/** Animate independent SVG groups by stable keys. The final SVG remains
 * authoritative: animation is a browser-only enhancement, never exported. */
type Snapshot = { box: DOMRect; node: SVGGElement; clone: SVGGElement };

function snapshots(svg: SVGSVGElement): Map<string, Snapshot> {
  const result = new Map<string, Snapshot>();
  for (const node of svg.querySelectorAll<SVGGElement>('[data-visual-key]')) {
    const box = node.getBoundingClientRect();
    if (box.width > 0 && box.height > 0) {
      result.set(node.dataset.visualKey!, { box, node, clone: node.cloneNode(true) as SVGGElement });
    }
  }
  return result;
}

function transform(from: DOMRect, to: DOMRect, screen: DOMMatrix): string {
  // Convert screen-space displacement to SVG user units. Use the viewport
  // origin so resizing the figure and changing its viewBox both work.
  const inverse = screen.inverse();
  const a = new DOMPoint(from.left, from.top).matrixTransform(inverse);
  const b = new DOMPoint(to.left, to.top).matrixTransform(inverse);
  const sx = from.width / to.width, sy = from.height / to.height;
  return 'matrix('+sx+',0,0,'+sy+','+(a.x-b.x*sx)+','+(a.y-b.y*sy)+')';
}

export function replaceVisualSvg(host: HTMLElement, markup: string) {
  const old = host.querySelector('svg');
  const animate = old && typeof old.animate === 'function' &&
    !host.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const before = animate ? snapshots(old) : new Map<string, Snapshot>();
  host.innerHTML = markup;
  const svg = host.querySelector('svg');
  const screen = svg?.getScreenCTM();
  if (!animate || !svg || !screen || !screen.is2D || !screen.a || !screen.d) return;
  const after = snapshots(svg);
  const timing = { duration: 240, easing: 'cubic-bezier(.2,.7,.2,1)' };
  for (const [key, current] of after) {
    const previous = before.get(key);
    current.node.style.transformOrigin = '0 0';
    current.node.style.transformBox = 'view-box';
    if (!previous) {
      current.node.animate([{opacity:0},{opacity:1}],timing);
      continue;
    }
    const a=previous.box,b=current.box;
    if (Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.width-b.width)+Math.abs(a.height-b.height) > .5) {
      current.node.animate([{transform:transform(a,b,screen)},{transform:'none'}],timing);
    }
  }
  for (const [key, previous] of before) {
    if (after.has(key)) continue;
    const ghost = previous.clone;
    ghost.removeAttribute('data-visual-key');
    ghost.removeAttribute('data-visual-inspect');
    ghost.removeAttribute('data-visual-link');
    ghost.removeAttribute('tabindex');
    ghost.removeAttribute('role');
    ghost.removeAttribute('aria-pressed');
    ghost.setAttribute('aria-hidden','true');
    ghost.style.pointerEvents='none';
    ghost.style.transformOrigin='0 0';
    ghost.style.transformBox='view-box';
    svg.append(ghost);
    const box=ghost.getBoundingClientRect();
    if (!box.width || !box.height) { ghost.remove(); continue; }
    const matrix=transform(previous.box,box,screen);
    ghost.style.transform=matrix;
    const animation=ghost.animate([{opacity:1},{opacity:0}],timing);
    animation.onfinish=()=>ghost.remove();
    animation.oncancel=()=>ghost.remove();
  }
}
