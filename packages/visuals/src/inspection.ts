/** Selection is figure-local, with optional cross-highlighting via link IDs. */
export function enhanceVisualInspection(container: HTMLElement) {
  const selected = new WeakMap<HTMLElement,{key?: string; link?: string; index:number}>();
  function items(figure: HTMLElement) {
    return Array.from(figure.querySelectorAll<SVGGElement>('[data-visual-inspect]'));
  }
  function show(figure: HTMLElement, node?: SVGGElement) {
    const panel=figure.querySelector<HTMLElement>('[data-visual-inspector]');
    if (!panel) return;
    const all=items(figure);
    if (node) selected.set(figure,{key:node.dataset.visualKey,link:node.dataset.visualLink,index:all.indexOf(node)});
    else selected.delete(figure);
    for (const candidate of all) {
      const active = !!node && (candidate===node || !!node.dataset.visualLink && candidate.dataset.visualLink===node.dataset.visualLink);
      candidate.setAttribute('aria-pressed',String(active));
    }
    panel.hidden=!node;
    const label=panel.querySelector('[data-visual-inspector-label]');
    const description=panel.querySelector('[data-visual-inspector-description]');
    if (label) label.textContent=node?.dataset.visualLabel ?? '';
    if (description) description.textContent=node?.dataset.visualDescription ?? '';
  }
  function refresh(figure: HTMLElement) {
    const selection=selected.get(figure);
    if (!selection) return;
    const all=items(figure);
    const node=selection.key ? all.find(n=>n.dataset.visualKey===selection.key)
      : selection.link ? all.find(n=>n.dataset.visualLink===selection.link) : undefined;
    show(figure,node);
  }
  function activate(event: Event) {
    if (!(event.target instanceof Element)) return;
    const node=event.target.closest<SVGGElement>('[data-visual-inspect]');
    const clear=event.target.closest('[data-visual-clear]');
    if (!node && !clear) return;
    const figure=event.target.closest<HTMLElement>('.book-diagram');
    if (!figure || !container.contains(figure)) return;
    show(figure,node ?? undefined);
    if (clear) figure.querySelector<HTMLElement>('.book-diagram-scroll')?.focus();
  }
  function keydown(event: KeyboardEvent) {
    if (!(event.target instanceof Element) || !event.target.closest('[data-visual-inspect]')) return;
    if (event.key==='Enter' || event.key===' ') { event.preventDefault(); activate(event); }
  }
  container.addEventListener('click',activate);
  container.addEventListener('keydown',keydown);
  return {refresh,destroy:()=>{
    container.removeEventListener('click',activate);
    container.removeEventListener('keydown',keydown);
  }};
}
