import type { DiagramMessages } from '../localization.ts';
import { escapeXml } from '../markup.ts';
import { renderPlayback } from '../playback.ts';
import { renderMaskEditor } from '../mask-editor-view.ts';
import { renderNumberEditor } from '../number-editor-view.ts';
import { renderFieldEditor } from '../field-editor-view.ts';
import { getControlAvailability, type Control, type State } from '../model.ts';

/** Server-rendered controls, default SVG and portable downloads. */
export function renderControls(controls: Control[], id: string, messages: DiagramMessages, source: string, state: State) {
  function renderControl(control: Control): string {
    const name = escapeXml(id + '-' + control.id);
    const label = escapeXml(control.label);
    if (control.kind === 'bits' || control.kind === 'blocks') return renderMaskEditor(control,messages);
    if (control.kind === 'array' || control.kind === 'matrix') return renderNumberEditor(control,messages);
    if (control.kind === 'fields') return renderFieldEditor(control,messages);
    if (control.kind === 'list') return '';
    if (control.kind === 'toggle') {
      return '<label class="book-diagram-control book-diagram-toggle"><input type="checkbox" data-diagram-control="' + control.id + '"' +
        (control.default ? ' checked' : '') + '><span>' + label + '</span></label>';
    }
    if (control.kind === 'number' || control.kind === 'text') {
      const attributes = control.kind === 'number'
        ? 'type="number" min="' + control.min + '" max="' + control.max + '" step="' + control.step + '"'
        : 'type="text" maxlength="' + control.maxLength + '"';
      const input = '<input class="book-diagram-value-input" aria-label="' + label + '" ' + attributes +
        ' data-diagram-control="' + control.id + '" value="' + escapeXml(String(control.default)) + '">';
      if (control.kind === 'text') return '<label class="book-diagram-control"><span>' + label + '</span>' + input + '</label>';
      const button = (direction: number, disabled: boolean) =>
        '<button type="button" data-diagram-number-step="' + direction + '" aria-label="' +
        (direction < 0 ? (escapeXml(messages.decrease)) : (escapeXml(messages.increase))) +
        ' ' + label + '"' + (disabled ? ' disabled' : '') + '>' + (direction < 0 ? '−' : '+') + '</button>';
      return '<div class="book-diagram-control"><span>' + label + '</span><div class="book-number-stepper book-scalar-stepper">' +
        button(-1, control.default <= control.min) + input + button(1, control.default >= control.max) + '</div></div>';
    }
    if (control.kind === 'slider') {
      return '<label class="book-diagram-control"><span>' + label + ' <output data-diagram-output="' + control.id + '">' + control.default + '</output></span>' +
        '<input type="range" name="' + name + '" data-diagram-control="' + control.id + '" min="' + control.min + '" max="' + control.max + '" step="' + control.step + '" value="' + control.default + '"></label>' +
        (control.playbackRate === undefined ? '' : '<div class="book-diagram-actions"><button type="button" data-range-playback="' + control.id +
          '" data-rate="' + control.playbackRate + '" aria-pressed="false" data-play-label="' + (escapeXml(messages.play)) +
          '" data-pause-label="' + (escapeXml(messages.pause)) + '">' + (escapeXml(messages.play)) + '</button></div>');
    }
    if (control.kind === 'steps') {
      const index = control.options.findIndex((option) => option.value === control.default);
      return '<fieldset class="book-diagram-control"><legend>' + label + '</legend><div class="book-diagram-steps">' +
        '<button type="button" data-diagram-step="-1" aria-label="' + (escapeXml(messages.previousStep)) + '"' + (index === 0 ? ' disabled' : '') + '><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></button>' +
        '<select aria-label="' + label + '" name="' + name + '" data-diagram-control="' + control.id + '">' +
        control.options.map((option, i) => '<option value="' + i + '"' + (i === index ? ' selected' : '') + '>' + (i + 1) + '. ' + escapeXml(option.label) + '</option>').join('') +
        '</select><span data-diagram-step-count aria-live="polite">' + (index + 1) + ' / ' + control.options.length + '</span>' +
        '<button type="button" data-diagram-step="1" aria-label="' + (escapeXml(messages.nextStep)) + '"' + (index === control.options.length - 1 ? ' disabled' : '') + '><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></button></div>' +
        (control.playback ? renderPlayback(control.playback.interval, index, control.options.length, messages) : '') + '</fieldset>';
    }
    if (control.kind === 'select') {
      return '<label class="book-diagram-control"><span>' + label + '</span><select name="' + name + '" data-diagram-control="' + control.id + '">' +
        control.options.map((option,i) => '<option value="' + i + '"' + (option.value === control.default ? ' selected' : '') + '>' + escapeXml(option.label) + '</option>').join('') + '</select></label>';
    }
    return '<fieldset class="book-diagram-control"><legend>' + label + '</legend><div class="book-diagram-options">' +
      control.options.map((option,i) => '<label><input type="radio" name="' + name + '" data-diagram-control="' + control.id + '" value="' + i + '"' +
        (option.value === control.default ? ' checked' : '') + '><span>' + escapeXml(option.label) + '</span></label>').join('') + '</div></fieldset>';
  }

  return controls.map(control => {
    const markup = renderControl(control);
    if (!markup) return '';
    const availability = getControlAvailability(source, state, control);
    return '<div class="book-diagram-control-slot" data-diagram-control-slot="' + control.id + '"' +
      (availability.visible ? '' : ' hidden') + (availability.enabled ? '' : ' inert aria-disabled="true"') +
      '>' + markup + '</div>';
  }).join('');
}
