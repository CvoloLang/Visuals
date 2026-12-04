import { getControls, getControlAvailability, type State } from '../model.ts';
import { getActions, isActionEnabled, supportsStateUpdates } from '../state-actions.ts';

/** Synchronize native inputs after a committed state change. */
export function syncAvailability(figure: HTMLElement, source: string, state: State) {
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

export function syncActions(figure: HTMLElement, source: string, state: State) {
  for (const action of getActions(source)) {
    const button = figure.querySelector<HTMLButtonElement>('[data-diagram-action="' + action.id + '"]');
    if (button) button.disabled = !isActionEnabled(source, state, action);
  }
}

export function syncControlInputs(figure: HTMLElement, source: string, state: State, changed: string[]) {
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
}

export function onNumberStep(event: MouseEvent) {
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

export function syncSteps(select: HTMLSelectElement) {
  const steps = select.closest('.book-diagram-steps');
  if (!steps) return;
  const previous = steps.querySelector<HTMLButtonElement>('[data-diagram-step="-1"]');
  const next = steps.querySelector<HTMLButtonElement>('[data-diagram-step="1"]');
  const counter = steps.querySelector<HTMLElement>('[data-diagram-step-count]');
  if (previous) previous.disabled = select.selectedIndex <= 0;
  if (next) next.disabled = select.selectedIndex >= select.options.length - 1;
  if (counter) counter.textContent = (select.selectedIndex + 1) + ' / ' + select.options.length;
}

export function onStepClick(event: MouseEvent) {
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

/** SSR controls are inert until their delegated handlers are installed.
 * Svelte may replace article HTML without remounting the runtime, so also
 * activate newly inserted control groups. Leave nested conditional slots alone.
 */
export function activateDiagramControls(article: HTMLElement) {
  const selector = '[data-diagram-pending]';

  function activate(container: Element) {
    const groups = Array.from(container.querySelectorAll<HTMLElement>(selector));
    if (container instanceof HTMLElement && container.matches(selector)) groups.unshift(container);
    for (const group of groups) {
      group.removeAttribute('data-diagram-pending');
      group.inert = false;
    }
  }

  activate(article);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof HTMLElement) activate(node);
      }
    }
  });
  observer.observe(article, { childList: true, subtree: true });

  return () => {
    observer.disconnect();
    for (const group of article.querySelectorAll<HTMLElement>('.book-diagram-controls')) {
      group.setAttribute('data-diagram-pending', '');
      group.inert = true;
    }
  };
}
