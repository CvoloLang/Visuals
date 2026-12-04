import { enhancePlayback, enhanceRangePlayback } from './playback.ts';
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
import { buildDiagramViews } from './render/document.ts';
import { syncAvailability, syncActions, syncControlInputs, onNumberStep, syncSteps, onStepClick, activateDiagramControls } from './client/controls.ts';
import { enhanceDiagramToolbar, type DiagramClientOptions } from './client/toolbar.ts';
import { enhanceDiagramViewport } from './client/viewport.ts';

/** Coordinate delegated article events, validated state and batched redraws. */
export function enhanceDiagrams(article: HTMLElement, options: DiagramClientOptions = {}) {
  const inspection = enhanceVisualInspection(article);
  const states = new WeakMap<HTMLElement, State>();
  let frame = 0;
  let pending = new Set<HTMLElement>();
  let synchronizingControls = false;
  let destroyed = false;
  const activeHosts = new Set<HTMLElement>();
  function redraw(figure: HTMLElement, animate = true) {
    const source = figure.dataset.diagramSource;
    if (!source) return;
    const error = figure.querySelector<HTMLElement>('[data-diagram-error]');
    try {
      const controls = getControls(source);
      const state = states.get(figure) ?? getState(controls);
      syncActions(figure, source, state);
      syncAvailability(figure, source, state);
      const windows = numberEditorWindows(figure);
      const { embedded, portable } = buildDiagramViews(source, state, windows);
      const view = { title: embedded.title, svg: embedded.svg('book') };
      const exports = (['light', 'dark'] as const).map(theme => ({
        theme, svg: portable.svg(theme)
      }));
      const scroll = figure.querySelector<HTMLElement>('.book-diagram-scroll');
      if (scroll) {
        const focused = scroll.contains(figure.ownerDocument.activeElement)
          ? (figure.ownerDocument.activeElement as SVGElement | null)?.dataset.visualKey : undefined;
        replaceVisualSvg(scroll, view.svg, animate);
        activeHosts.add(scroll);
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

  function syncControls(figure: HTMLElement, source: string, state: State, changed: string[]) {
    synchronizingControls = true;
    try {
      syncControlInputs(figure, source, state, changed);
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
      // A time-driven figure describes an instantaneous physical state.
      // Do not interpolate again or let an older queued frame overwrite it.
      if (getControls(update.source).some(control => control.kind === 'slider' && control.playbackRate !== undefined)) {
        pending.delete(update.figure);
        redraw(update.figure, false);
      } else queueRedraw(update.figure);
    }
  }

  function showError(figure: HTMLElement, cause: unknown) {
    const error = figure.querySelector<HTMLElement>('[data-diagram-error]');
    if (error) {
      error.hidden = false;
      error.textContent = cause instanceof Error ? cause.message : String(cause);
    }
  }

  function onAction(event: Event) {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('button[data-diagram-action]');
    const node = event.target.closest<SVGGElement>('[data-visual-action]');
    const target = button ?? node;
    const figure = target?.closest<HTMLElement>('[data-diagram-source]');
    const source = figure?.dataset.diagramSource;
    const actionId = button?.dataset.diagramAction ?? node?.dataset.visualAction;
    if (!target || button?.disabled || node?.getAttribute('aria-disabled') === 'true' ||
      !figure || !source || !actionId || !article.contains(figure)) return;
    try {
      const previous = states.get(figure) ?? getState(getControls(source));
      commitState(figure, source, previous, applyAction(source, previous, actionId), true);
    } catch (cause) {
      showError(figure, cause);
    }
  }

  function onActionKeydown(event: KeyboardEvent) {
    if (!(event.target instanceof Element) || !event.target.closest('[data-visual-action]') ||
      (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    onAction(event);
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

  // A download immediately following a slider change must use that exact
  // state, even if the scheduled animation frame has not run yet.
  function beforeDownload(event: MouseEvent) {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('[data-diagram-export]');
    const figure = link?.closest<HTMLElement>('[data-diagram-source]');
    if (figure && pending.delete(figure)) redraw(figure);
    if (link?.getAttribute('aria-disabled') === 'true') event.preventDefault();
  }

  const viewport = enhanceDiagramViewport(article);
  // The host may replace article HTML without unmounting the runtime.
  // Cancel detached animations and discard strong references immediately.
  const lifecycle = new MutationObserver(records => {
    if (!records.some(record => record.removedNodes.length)) return;
    for (const host of activeHosts) {
      if (article.contains(host)) continue;
      cancelVisualMotion(host);
      activeHosts.delete(host);
    }
    for (const figure of pending) if (!article.contains(figure)) pending.delete(figure);
    inspection.prune();
    viewport.prune();
  });
  lifecycle.observe(article, { childList: true, subtree: true });
  const destroyToolbar = enhanceDiagramToolbar(article, options, viewport.close);
  article.addEventListener('click',beforeDownload);
  article.addEventListener('input',onInput);
  article.addEventListener('change',onInput);
  article.addEventListener('click',onAction);
  article.addEventListener('keydown', onActionKeydown);
  article.addEventListener('click',onNumberStep);
  const destroyFieldEditors = enhanceFieldEditors(article);
  const destroyNumberEditors = enhanceNumberEditors(article);
  const destroyMaskEditors = enhanceMaskEditors(article);
  article.addEventListener('click',onStepClick);
  const destroyPlayback = enhancePlayback(article);
  const destroyRangePlayback = enhanceRangePlayback(article);
  const deactivateControls = activateDiagramControls(article);
  // Server-rendered markup may be visible before the host attaches listeners.
  article.setAttribute('data-visuals-ready', '');
  return () => {
    if (destroyed) return;
    destroyed = true;
    lifecycle.disconnect();
    article.removeAttribute('data-visuals-ready');
    deactivateControls();
    destroyToolbar();
    viewport.destroy();
    article.removeEventListener('click',beforeDownload);
    article.removeEventListener('input',onInput);
    article.removeEventListener('change',onInput);
    article.removeEventListener('click',onAction);
    article.removeEventListener('keydown', onActionKeydown);
    article.removeEventListener('click',onNumberStep);
    for (const scroll of activeHosts) cancelVisualMotion(scroll);
    activeHosts.clear();
    destroyPlayback();
    destroyRangePlayback();
    inspection.destroy();
    destroyFieldEditors();
    destroyNumberEditors();
    destroyMaskEditors();
    article.removeEventListener('click',onStepClick);
    if (frame) cancelAnimationFrame(frame);
    pending.clear();
  };
}
