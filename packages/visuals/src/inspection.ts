import { parseInspector, type InspectorDetails, type InspectorProperty, type SourceRange } from './inspector-model.ts';

/** Persistent selection and transient hover are separate. Source links
 * are resolved inside this article only, never by global DOM IDs. */
export function enhanceVisualInspection(container: HTMLElement) {
  const selected = new Map<HTMLElement, { key?: string; link?: string; node: SVGGElement }>();
  const owner = container.ownerDocument;

  function items(figure: HTMLElement) {
    return Array.from(figure.querySelectorAll<SVGGElement>('[data-visual-inspect]'));
  }

  function details(node: SVGGElement): InspectorDetails | undefined {
    const raw = node.dataset.visualDetails;
    if (!raw) return undefined;
    try { return parseInspector(JSON.parse(raw)); } catch { return undefined; }
  }

  function sourceMatches(range: SourceRange, line: HTMLElement) {
    return line.closest<HTMLElement>('[data-visual-code-block]')?.dataset.visualCodeBlock === range.block &&
      Number(line.dataset.visualCodeLine) >= range.from && Number(line.dataset.visualCodeLine) <= range.to;
  }

  function related(figure: HTMLElement, node: SVGGElement) {
    return items(figure).filter(candidate => candidate === node ||
      Boolean(node.dataset.visualLink && candidate.dataset.visualLink === node.dataset.visualLink));
  }

  function paintSources(attribute: string, ranges: SourceRange[]) {
    for (const line of container.querySelectorAll<HTMLElement>('[data-visual-code-line]')) {
      line.toggleAttribute(attribute, ranges.some(range => sourceMatches(range, line)));
    }
  }

  function updateSources() {
    const ranges = Array.from(selected.values()).flatMap(selection => {
      const figure = selection.node.closest<HTMLElement>('.book-diagram');
      return figure ? related(figure, selection.node).flatMap(node => {
        const source = details(node)?.source;
        return source ? [source] : [];
      }) : [];
    });
    paintSources('data-visual-code-selected', ranges);
  }

  function propertyRow(property: InspectorProperty): HTMLElement {
    const row = owner.createElement('div');
    row.className = 'book-inspector-property';
    const label = owner.createElement('span');
    label.textContent = property.label;
    const value = owner.createElement('span');
    value.textContent = property.value ?? '';
    row.append(label, value);
    if (!property.children?.length) return row;
    const disclosure = owner.createElement('details');
    const summary = owner.createElement('summary');
    summary.append(row);
    disclosure.append(summary, ...property.children.map(propertyRow));
    return disclosure;
  }

  function show(figure: HTMLElement, node?: SVGGElement, revealSource = false) {
    const panel = figure.querySelector<HTMLElement>('[data-visual-inspector]');
    if (!panel) return;
    if (node) selected.set(figure, { key: node.dataset.visualKey, link: node.dataset.visualLink, node });
    else selected.delete(figure);
    const active = node ? related(figure, node) : [];
    for (const candidate of items(figure)) candidate.setAttribute('aria-pressed', String(active.includes(candidate)));
    panel.hidden = !node;
    const label = panel.querySelector('[data-visual-inspector-label]');
    const description = panel.querySelector('[data-visual-inspector-description]');
    const content = panel.querySelector<HTMLElement>('[data-visual-inspector-details]');
    if (label) label.textContent = node?.dataset.visualLabel ?? '';
    if (description) description.textContent = node?.dataset.visualDescription ?? '';
    if (content) {
      const metadata = node ? details(node) : undefined;
      const rows = metadata?.properties.map(propertyRow) ?? [];
      const links = metadata?.links.map(link => {
        const anchor = owner.createElement('a');
        anchor.href = link.href;
        anchor.textContent = link.label;
        if (!link.href.startsWith('#')) { anchor.target = '_blank'; anchor.rel = 'noopener noreferrer'; }
        return anchor;
      }) ?? [];
      content.replaceChildren(...rows, ...links);
    }
    updateSources();
    if (revealSource && node) {
      const range = details(node)?.source;
      const line = range && Array.from(container.querySelectorAll<HTMLElement>('[data-visual-code-line]')).find(candidate => sourceMatches(range, candidate));
      if (line) {
        const tab = line.closest<HTMLElement>('[data-code-tab-panel][hidden]');
        if (tab) tab.parentElement?.parentElement?.querySelector<HTMLButtonElement>('[data-code-tab-button][data-tab-index="' + tab.dataset.tabIndex + '"]')?.click();
        line.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  }

  function refresh(figure: HTMLElement) {
    const selection = selected.get(figure);
    if (!selection) return;
    const all = items(figure);
    const node = (selection.key ? all.find(candidate => candidate.dataset.visualKey === selection.key) : undefined) ??
      (selection.link ? all.find(candidate => candidate.dataset.visualLink === selection.link) : undefined);
    show(figure, node);
  }

  function activate(event: Event) {
    if (!(event.target instanceof Element)) return;
    const line = event.target.closest<HTMLElement>('[data-visual-code-line]');
    if (line && !event.target.closest('a,button')) {
      for (const figure of container.querySelectorAll<HTMLElement>('.book-diagram')) {
        const match = items(figure).find(node => {
          const range = details(node)?.source;
          return range && sourceMatches(range, line);
        });
        if (match) show(figure, match);
      }
      return;
    }
    const node = event.target.closest<SVGGElement>('[data-visual-inspect]');
    const clear = event.target.closest('[data-visual-clear]');
    const figure = event.target.closest<HTMLElement>('.book-diagram');
    if ((!node && !clear) || !figure || !container.contains(figure)) return;
    show(figure, node ?? undefined, Boolean(node));
    if (clear) figure.querySelector<HTMLElement>('.book-diagram-scroll')?.focus();
  }

  function hover(event: Event) {
    if (!(event.target instanceof Element)) return;
    const node = event.target.closest<SVGGElement>('[data-visual-inspect]');
    const line = event.target.closest<HTMLElement>('[data-visual-code-line]');
    const leaving = event.type === 'pointerout' || event.type === 'focusout';
    if (leaving && event instanceof FocusEvent && event.relatedTarget instanceof Node && event.target.contains(event.relatedTarget)) return;
    if (leaving && event instanceof PointerEvent && event.relatedTarget instanceof Node && (node ?? line)?.contains(event.relatedTarget)) return;
    if (!node && !line && !leaving) return;
    const ranges: SourceRange[] = [];
    for (const figure of container.querySelectorAll<HTMLElement>('.book-diagram')) {
      const active = !leaving && node && figure.contains(node) ? related(figure, node) :
        !leaving && line ? items(figure).filter(candidate => {
          const range = details(candidate)?.source;
          return range && sourceMatches(range, line);
        }) : [];
      for (const candidate of items(figure)) candidate.toggleAttribute('data-visual-hover', active.includes(candidate));
      for (const candidate of active) {
        const range = details(candidate)?.source;
        if (range) ranges.push(range);
      }
    }
    paintSources('data-visual-code-hover', ranges);
  }

  function keydown(event: KeyboardEvent) {
    if (!(event.target instanceof Element) || !event.target.closest('[data-visual-inspect],[data-visual-code-line]') || event.target.closest('a,button')) return;
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(event); }
  }

  container.addEventListener('click', activate);
  container.addEventListener('keydown', keydown);
  for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) container.addEventListener(type, hover);
  return {
    refresh,
    prune() {
      let changed = false;
      for (const [figure, selection] of selected) {
        if (!container.contains(figure)) { selected.delete(figure); changed = true; }
        else if (!figure.contains(selection.node)) refresh(figure);
      }
      if (changed) updateSources();
    },
    destroy: () => {
      container.removeEventListener('click', activate);
      container.removeEventListener('keydown', keydown);
      for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) container.removeEventListener(type, hover);
      for (const figure of Array.from(selected.keys())) show(figure);
      selected.clear();
      paintSources('data-visual-code-hover', []);
      for (const node of container.querySelectorAll('[data-visual-hover]')) node.removeAttribute('data-visual-hover');
    }
  };
}
