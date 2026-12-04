export type DiagramClientOptions = { openSource?: (markdown: string, title: string) => void };

/** Native toolbar and source dialog; independent of simulation state. */
export function enhanceDiagramToolbar(article: HTMLElement, options: DiagramClientOptions, closeViewport: (figure: HTMLElement) => void) {
  // Native details handles Enter/Space and works before hydration. The
  // delegated listeners add dismissal and the optional original-size view.
  const owner = article.ownerDocument;
  function closeMenu(menu: HTMLDetailsElement, restoreFocus = false) {
    menu.open = false;
    if (restoreFocus) menu.querySelector('summary')?.focus();
  }
  function openSource(figure: HTMLElement) {
    const code = figure.querySelector<HTMLElement>('[data-diagram-markdown]');
    if (!code) return;
    if (options.openSource && owner.fullscreenElement !== figure) {
      options.openSource(code.textContent ?? '', figure.querySelector('[data-diagram-title]')?.textContent ?? '');
      return;
    }
    const dialog = figure.querySelector<HTMLDialogElement>('.book-diagram-source-dialog');
    if (dialog && !dialog.open) dialog.showModal();
  }
  async function copySource(figure: HTMLElement, button: HTMLButtonElement) {
    const code = figure.querySelector<HTMLElement>('[data-diagram-markdown]');
    const status = (button.closest('dialog') ?? figure).querySelector<HTMLElement>(button.closest('dialog') ? '[data-diagram-copy-status]' : '.book-diagram-copy-status');
    if (!code || !status) return;
    try {
      const clipboard = owner.defaultView?.navigator.clipboard;
      if (!clipboard) throw new Error('Clipboard unavailable');
      await clipboard.writeText(code.textContent ?? '');
      status.textContent = button.dataset.copySuccess ?? 'Source copied';
    } catch {
      openSource(figure);
      if (options.openSource && owner.fullscreenElement !== figure) return;
      const range = owner.createRange();
      range.selectNodeContents(code);
      const selection = owner.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      status.textContent = button.dataset.copyFailure ?? 'Copy failed';
    }
  }
  function onMenuClick(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const target = event.target;
    const menu = target.closest<HTMLDetailsElement>('.book-diagram-menu');
    for (const open of article.querySelectorAll<HTMLDetailsElement>('.book-diagram-menu[open]')) {
      if (open !== menu) closeMenu(open);
    }
    const dialog = target.closest<HTMLDialogElement>('.book-diagram-source-dialog');
    if (dialog && article.contains(dialog)) {
      if (target === dialog || target.closest('[data-diagram-close-source]')) dialog.close();
      else {
        const button = target.closest<HTMLButtonElement>('[data-diagram-copy]');
        const figure = dialog.closest<HTMLElement>('.book-diagram');
        if (button && figure) void copySource(figure, button);
      }
      return;
    }
    if (!menu || !article.contains(menu)) return;
    if (target.closest('[data-diagram-open-source]')) {
      const figure = menu.closest<HTMLElement>('.book-diagram');
      closeMenu(menu, true);
      if (figure) openSource(figure);
      return;
    }
    const copyButton = target.closest<HTMLButtonElement>('[data-diagram-copy]');
    if (copyButton) {
      const figure = menu.closest<HTMLElement>('.book-diagram');
      if (figure) void copySource(figure, copyButton);
      closeMenu(menu, true);
      return;
    }
    const sizeButton = target.closest<HTMLButtonElement>('[data-diagram-size]');
    if (sizeButton) {
      const figure = menu.closest<HTMLElement>('.book-diagram');
      if (!figure) return;
      const scroll = figure.querySelector<HTMLElement>('.book-diagram-scroll');
      if (!scroll) return;
      closeViewport(figure);
      // Read the current CSS mode so the responsive breakpoint has one source
      // of truth. A manual choice overrides the default for this figure only.
      const native = owner.defaultView?.getComputedStyle(scroll).overflowX === 'auto';
      figure.dataset.diagramSizeMode = native ? 'fit' : 'native';
      if (native) scroll.scrollLeft = 0;
      closeMenu(menu, true);
    } else if (target.closest('[data-diagram-export]')) {
      closeMenu(menu, true);
    }
  }
  function onMenuKeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    const menu = article.querySelector<HTMLDetailsElement>('.book-diagram-menu[open]');
    if (!menu) return;
    const restoreFocus = menu.contains(owner.activeElement);
    closeMenu(menu, restoreFocus);
    event.preventDefault();
  }
  owner.addEventListener('click', onMenuClick);
  owner.addEventListener('keydown', onMenuKeydown);
  return () => {
    owner.removeEventListener('click', onMenuClick);
    owner.removeEventListener('keydown', onMenuKeydown);
    for (const menu of article.querySelectorAll<HTMLDetailsElement>('.book-diagram-menu[open]')) closeMenu(menu);
    for (const dialog of article.querySelectorAll<HTMLDialogElement>('.book-diagram-source-dialog[open]')) dialog.close();
  };
}
