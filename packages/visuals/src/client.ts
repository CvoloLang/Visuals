import { enhancePlayback } from './playback.ts';
import { getSharedScope, projectSharedState } from './shared-state.ts';
import { applyAction, getActions, isActionEnabled, supportsStateUpdates } from './state-actions.ts';
import { enhanceMaskEditors } from './mask-editor-view.ts';
import { readMask } from './mask-editor.ts';
import { replaceVisualSvg, cancelVisualMotion } from './motion.ts';
import { enhanceVisualInspection } from './inspection.ts';
import { enhanceNumberEditors, numberEditorWindows } from './number-editor-view.ts';
import { readNumberGrid } from './number-editor.ts';
import { enhanceFieldEditors } from './field-editor-view.ts';
import { readFieldRows } from './field-editor.ts';
import { getControls, getState, getControlAvailability, type State } from './model.ts';
import { renderDiagramSvg, renderDiagramView } from './render.ts';

/** One delegated listener per article; native form controls retain focus. */
export function enhanceDiagrams(article: HTMLElement, options: { openSource?: (markdown: string, title: string) => void } = {}) {
  const inspection = enhanceVisualInspection(article);
  const states = new WeakMap<HTMLElement, State>();
  let frame = 0;
  let pending = new Set<HTMLElement>();
  let synchronizingControls = false;
  function redraw(figure: HTMLElement) {
    const source = figure.dataset.diagramSource;
    if (!source) return;
    const error = figure.querySelector<HTMLElement>('[data-diagram-error]');
    try {
      const controls = getControls(source);
      const state = states.get(figure) ?? getState(controls);
      syncActions(figure, source, state);
      syncAvailability(figure, source, state);
      const windows = numberEditorWindows(figure);
      const view = renderDiagramView(source, state, windows);
      const exports = ['light','dark'].map((theme) => ({
        theme, svg:renderDiagramSvg(source,theme as 'light' | 'dark',state,windows)
      }));
      const scroll = figure.querySelector<HTMLElement>('.book-diagram-scroll');
      if (scroll) {
        const focused = scroll.contains(figure.ownerDocument.activeElement)
          ? (figure.ownerDocument.activeElement as SVGElement | null)?.dataset.visualKey : undefined;
        replaceVisualSvg(scroll, view.svg);
        if (focused) {
          const replacement = Array.from(scroll.querySelectorAll<SVGGElement>('[data-visual-key]'))
            .find(node=>node.dataset.visualKey===focused);
          (replacement ?? scroll).focus({preventScroll:true});
        }
      }
      inspection.refresh(figure);
      const heading = figure.querySelector<HTMLElement>('[data-diagram-title]');
      if (heading) heading.textContent = view.title || heading.dataset.fallbackTitle || 'Diagram';
      for (const {theme,svg: portable} of exports) {
        const link = figure.querySelector<HTMLAnchorElement>('[data-diagram-export="' + theme + '"]');
        if (link) {
          link.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(portable);
          link.removeAttribute('aria-disabled');
        }
      }
      if (error) { error.hidden=true; error.textContent=''; }
    } catch (cause) {
      if (error) { error.hidden=false; error.textContent=cause instanceof Error ? cause.message : String(cause); }
      for (const link of figure.querySelectorAll<HTMLAnchorElement>('[data-diagram-export]')) {
        link.removeAttribute('href');
        link.setAttribute('aria-disabled','true');
      }
    }
  }
  function queueRedraw(figure: HTMLElement) {
    pending.add(figure);
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const current = pending;
      pending = new Set();
      for (const item of current) if (article.contains(item)) redraw(item);
    });
  }

  function syncAvailability(figure: HTMLElement, source: string, state: State) {
    for (const control of getControls(source)) {
      const slot = figure.querySelector<HTMLElement>('[data-diagram-control-slot="' + control.id + '"]');
      if (!slot) continue;
      const availability = getControlAvailability(source, state, control);
      slot.hidden = !availability.visible;
      slot.inert = !availability.enabled;
      slot.toggleAttribute('aria-disabled', !availability.enabled);
      if (!availability.enabled) slot.setAttribute('aria-disabled', 'true');
      if (control.kind === 'number') {
        const value = Number(state[control.id]);
        const previous = slot.querySelector<HTMLButtonElement>('[data-diagram-number-step="-1"]');
        const next = slot.querySelector<HTMLButtonElement>('[data-diagram-number-step="1"]');
        if (previous) previous.disabled = value <= control.min;
        if (next) next.disabled = value >= control.max;
      }
    }
  }

  function syncActions(figure: HTMLElement, source: string, state: State) {
    for (const action of getActions(source)) {
      const button = figure.querySelector<HTMLButtonElement>('[data-diagram-action="' + action.id + '"]');
      if (button) button.disabled = !isActionEnabled(source, state, action);
    }
  }

  function syncControls(figure: HTMLElement, source: string, state: State, changed: string[]) {
    synchronizingControls = true;
    try {
      for (const control of getControls(source)) {
        if (!changed.includes(control.id) || !supportsStateUpdates(control) || control.kind === 'list') continue;
        const value = state[control.id];
        for (const input of figure.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-diagram-control="' + control.id + '"]')) {
          if (control.kind === 'toggle' && input instanceof HTMLInputElement) input.checked = value === true;
          else if (control.kind === 'tabs' || control.kind === 'select' || control.kind === 'steps') {
            const index = control.options.findIndex(option => option.value === value);
            if (input instanceof HTMLInputElement && input.type === 'radio') input.checked = Number(input.value) === index;
            else input.value = String(index);
            if (input instanceof HTMLSelectElement) {
              if (control.kind === 'steps') syncSteps(input);
              // Notify Book's optional custom select without applying a second update.
              input.dispatchEvent(new Event('input', { bubbles: true }));
            }
          } else {
            input.value = String(value);
            input.removeAttribute('aria-invalid');
          }
        }
        const output = figure.querySelector<HTMLOutputElement>('[data-diagram-output="' + control.id + '"]');
        if (output) output.value = String(value);
      }
    } finally {
      synchronizingControls = false;
    }
  }

  function changedControls(previous: State, next: State): string[] {
    return Object.keys(next).filter(id => JSON.stringify(previous[id]) !== JSON.stringify(next[id]));
  }

  function commitState(figure: HTMLElement, source: string, previous: State, next: State, sync: boolean) {
    const changed = changedControls(previous, next);
    const updates = [{ figure, source, state: next, changed, sync }];

    if (getSharedScope(source)) {
      for (const peer of article.querySelectorAll<HTMLElement>('[data-diagram-source]')) {
        const peerSource = peer.dataset.diagramSource;
        if (peer === figure || !peerSource) continue;
        const peerPrevious = states.get(peer) ?? getState(getControls(peerSource));
        const peerNext = projectSharedState(source, next, peerSource, peerPrevious, changed);
        if (peerNext) {
          updates.push({ figure: peer, source: peerSource, state: peerNext,
            changed: changedControls(peerPrevious, peerNext), sync: true });
        }
      }
    }

    // Validate every peer and every action condition before publishing any
    // state. Rendering can then remain batched in the existing animation frame.
    for (const update of updates) {
      for (const control of getControls(update.source)) getControlAvailability(update.source, update.state, control);
      for (const action of getActions(update.source)) {
        isActionEnabled(update.source, update.state, action);
      }
    }
    for (const update of updates) states.set(update.figure, update.state);
    for (const update of updates) {
      if (update.sync) syncControls(update.figure, update.source, update.state, update.changed);
      syncActions(update.figure, update.source, update.state);
      syncAvailability(update.figure, update.source, update.state);
      queueRedraw(update.figure);
    }
  }

  function showError(figure: HTMLElement, cause: unknown) {
    const error = figure.querySelector<HTMLElement>('[data-diagram-error]');
    if (error) {
      error.hidden = false;
      error.textContent = cause instanceof Error ? cause.message : String(cause);
    }
  }

  function onAction(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('[data-diagram-action]');
    const figure = button?.closest<HTMLElement>('[data-diagram-source]');
    const source = figure?.dataset.diagramSource;
    const actionId = button?.dataset.diagramAction;
    if (!button || button.disabled || !figure || !source || !actionId || !article.contains(figure)) return;
    try {
      const previous = states.get(figure) ?? getState(getControls(source));
      commitState(figure, source, previous, applyAction(source, previous, actionId), true);
    } catch (cause) {
      showError(figure, cause);
    }
  }

  function onInput(event: Event) {
    if (synchronizingControls) return;
    const input = event.target;
    if (!(input instanceof HTMLInputElement || input instanceof HTMLSelectElement)) return;
    const figure = input.closest<HTMLElement>('[data-diagram-source]');
    const id = input.dataset.diagramControl;
    const source = figure?.dataset.diagramSource;
    if (!figure || !source || !id || !article.contains(figure)) return;
    const controls = getControls(source);
    const control = controls.find(item => item.id === id);
    if (!control || control.kind === 'list') return;
    // The number input is committed on change, allowing incomplete typing.
    if (control.kind === 'number' && event.type !== 'change') return;
    if (control.kind !== 'number' && event.type === 'change') return;
    const previous = states.get(figure) ?? getState(controls);
    try {
      const availability = getControlAvailability(source, previous, control);
      if (!availability.visible || !availability.enabled) {
        if (supportsStateUpdates(control)) syncControls(figure, source, previous, [id]);
        return;
      }
      let value: unknown;
      if (control.kind === 'bits' || control.kind === 'blocks') {
        value = readMask(control, Number(input.value));
      } else if (control.kind === 'array' || control.kind === 'matrix') {
        value = readNumberGrid(control, JSON.parse(input.value));
      } else if (control.kind === 'fields') {
        value = readFieldRows(control, JSON.parse(input.value));
      } else if (control.kind === 'number' || control.kind === 'slider') {
        value = input instanceof HTMLInputElement ? input.valueAsNumber : Number(input.value);
      } else if (control.kind === 'toggle') {
        value = input instanceof HTMLInputElement && input.checked;
      } else if (control.kind === 'text') {
        value = input.value;
      } else {
        const option = control.options[Number(input.value)];
        if (!option) return;
        value = option.value;
      }
      const next = getState(controls, { ...previous, [id]: value });
      if (control.kind === 'steps' && input instanceof HTMLSelectElement) syncSteps(input);
      const output = figure.querySelector<HTMLOutputElement>('[data-diagram-output="' + id + '"]');
      if (output) output.value = String(value);
      input.removeAttribute('aria-invalid');
      commitState(figure, source, previous, next, false);
    } catch (cause) {
      if (supportsStateUpdates(control)) syncControls(figure, source, previous, [id]);
      input.setAttribute('aria-invalid', 'true');
      showError(figure, cause);
    }
  }
  function onNumberStep(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('[data-diagram-number-step]');
    const slot = button?.closest<HTMLElement>('[data-diagram-control-slot]');
    const input = slot?.querySelector<HTMLInputElement>('input[type="number"]');
    if (!button || button.disabled || !slot || slot.hidden || slot.inert || !input) return;
    // Native stepUp/stepDown apply the same min/max/step rules as typing.
    if (button.dataset.diagramNumberStep === '1') input.stepUp();
    else input.stepDown();
    input.dispatchEvent(new Event('change', { bubbles: true }));
    if (button.disabled) input.focus({ preventScroll: true });
  }

  function syncSteps(select: HTMLSelectElement) {
    const steps = select.closest('.book-diagram-steps');
    if (!steps) return;
    const previous = steps.querySelector<HTMLButtonElement>('[data-diagram-step="-1"]');
    const next = steps.querySelector<HTMLButtonElement>('[data-diagram-step="1"]');
    const counter = steps.querySelector<HTMLElement>('[data-diagram-step-count]');
    if (previous) previous.disabled = select.selectedIndex <= 0;
    if (next) next.disabled = select.selectedIndex >= select.options.length - 1;
    if (counter) counter.textContent = (select.selectedIndex + 1) + ' / ' + select.options.length;
  }
  function onStepClick(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('[data-diagram-step]');
    if (!button || button.disabled) return;
    const select = button.closest('.book-diagram-steps')?.querySelector<HTMLSelectElement>('select');
    if (!select) return;
    const index = select.selectedIndex + Number(button.dataset.diagramStep);
    if (index < 0 || index >= select.options.length) return;
    select.selectedIndex = index;
    select.dispatchEvent(new Event('input', { bubbles: true }));
    if (button.disabled) {
      const trigger = select.parentElement?.querySelector<HTMLElement>('[data-diagram-select-host] button');
      (trigger ?? select).focus();
    }
  }
  // A download immediately following a slider change must use that exact
  // state, even if the scheduled animation frame has not run yet.
  function beforeDownload(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('[data-diagram-export]');
    const figure = link?.closest<HTMLElement>('[data-diagram-source]');
    if (figure && pending.delete(figure)) redraw(figure);
    if (link?.getAttribute('aria-disabled') === 'true') event.preventDefault();
  }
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
    if (options.openSource) {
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
      if (options.openSource) return;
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
  article.addEventListener('click',beforeDownload);
  article.addEventListener('input',onInput);
  article.addEventListener('change',onInput);
  article.addEventListener('click',onAction);
  article.addEventListener('click',onNumberStep);
  const destroyFieldEditors = enhanceFieldEditors(article);
  const destroyNumberEditors = enhanceNumberEditors(article);
  const destroyMaskEditors = enhanceMaskEditors(article);
  article.addEventListener('click',onStepClick);
  const destroyPlayback = enhancePlayback(article);
  return () => {
    owner.removeEventListener('click', onMenuClick);
    owner.removeEventListener('keydown', onMenuKeydown);
    article.removeEventListener('click',beforeDownload);
    article.removeEventListener('input',onInput);
    article.removeEventListener('change',onInput);
    article.removeEventListener('click',onAction);
    article.removeEventListener('click',onNumberStep);
    for (const scroll of article.querySelectorAll<HTMLElement>('.book-diagram-scroll')) cancelVisualMotion(scroll);
    destroyPlayback();
    inspection.destroy();
    destroyFieldEditors();
    destroyNumberEditors();
    destroyMaskEditors();
    article.removeEventListener('click',onStepClick);
    if (frame) cancelAnimationFrame(frame);
    pending.clear();
  };
}
