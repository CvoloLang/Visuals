import { parsePlayback, type PlaybackOptions } from '../playback.ts';
import { parseFieldControl, readFieldRows, type FieldControl, type FieldRow } from '../field-editor.ts';
import { parseNumberControl, readNumberGrid, type NumberGrid, type NumberControl } from '../number-editor.ts';
import { parseMaskControl, readMask, type MaskControl } from '../mask-editor.ts';
import { parseValueControl, readValueControl, type ValueControl } from '../state-values.ts';
import type { Scalar } from '../state-expressions.ts';
import { fail, object, text, finite, root, validId, allowed, type JsonObject } from './source.ts';

/** View-only paging is separate from authored numerical state. */
export type NumberWindows = Record<string, { rowOffset: number; columnOffset: number }>;
export type State = Record<string, Scalar | Scalar[] | FieldRow[] | NumberGrid>;
export type Option = { label: string; value: string | number };
export type ChoiceControl = { kind: 'tabs' | 'select' | 'steps'; id: string; label: string; options: Option[]; default: string | number; playback?: PlaybackOptions };
export type RangeControl = { id: string; label: string; min: number; max: number; step: number; default: number } & ({ kind: 'slider'; playbackRate?: number } | { kind: 'number' });
export type ControlConditions = {
  visibleWhen?: unknown;
  enabledWhen?: unknown;
};
export type Control = (ChoiceControl | RangeControl | FieldControl | NumberControl | MaskControl | ValueControl) & ControlConditions;

function onStep(value: number, min: number, step: number) {
  return Math.abs((value - min) / step - Math.round((value - min) / step)) < 1e-7;
}

export function controlsFrom(value: unknown): Control[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 12) fail('controls must be an array of at most 12 controls');
  const ids = new Set<string>();
  return value.map((raw): Control => {
    const { visibleWhen, enabledWhen, ...item } = object(raw, 'control');
    const conditions = { visibleWhen, enabledWhen };
    const id = validId(item.id);
    if (ids.has(id)) fail('duplicate control ' + id);
    ids.add(id);
    const label = text(item.label, 'control label');
    if (item.kind === 'bits' || item.kind === 'blocks') return { ...parseMaskControl(item,id,label), ...conditions };
    if (item.kind === 'array' || item.kind === 'matrix') return { ...parseNumberControl(item,id,label), ...conditions };
    if (item.kind === 'fields') return { ...parseFieldControl(item,id,label), ...conditions };
    if (item.kind === 'toggle' || item.kind === 'text' || item.kind === 'list') return { ...parseValueControl(item, id, label), ...conditions };
    if (item.kind === 'slider' || item.kind === 'number') {
      allowed(item, ['kind','id','label','min','max','step','default', ...(item.kind === 'slider' ? ['playbackRate'] : [])], 'slider');
      const min = finite(item.min, 'min'), max = finite(item.max, 'max'), step = finite(item.step ?? 1, 'step');
      const initial = finite(item.default, 'default');
      if (max <= min || step <= 0 || initial < min || initial > max || !onStep(initial,min,step) ||
        !onStep(max,min,step) || (max-min)/step > 1000000) fail('invalid slider range or default');
      const playbackRate = item.playbackRate === undefined ? undefined : finite(item.playbackRate, 'playbackRate');
      if (playbackRate !== undefined && (playbackRate < .001 || playbackRate > 1000)) fail('playbackRate must be .001–1000 units per second');
      return item.kind === 'slider'
        ? { kind: 'slider', id, label, min, max, step, default:initial, ...(playbackRate === undefined ? {} : { playbackRate }), ...conditions }
        : { kind: 'number', id, label, min, max, step, default:initial, ...conditions };
    }
    if (item.kind !== 'tabs' && item.kind !== 'select' && item.kind !== 'steps') fail('unknown control kind');
    allowed(item, ['kind','id','label','options','default', ...(item.kind === 'steps' ? ['playback'] : [])], 'choice');
    const playback = item.kind === 'steps' ? parsePlayback(item.playback) : undefined;
    if (!Array.isArray(item.options) || !item.options.length || item.options.length > 12) fail('choice requires 1–12 options');
    const options = item.options.map((rawOption): Option => {
      const option = object(rawOption, 'option');
      allowed(option, ['label','value'], 'option');
      const value = typeof option.value === 'number' ? finite(option.value,'option value') : text(option.value,'option value');
      return { value, label:text(option.label,'option label') };
    });
    if (new Set(options.map((option) => String(option.value))).size !== options.length) fail('duplicate option value');
    const initial = options.find((option) => option.value === item.default);
    if (!initial) fail('default must match an option value');
    return { kind:item.kind, id, label, options, default:initial.value, playback, ...conditions };
  });
}

const definitions = new WeakMap<JsonObject, Control[]>();

/** Internal read-only control definitions tied to the cached authored document. */
export function readControlDefinitions(input: JsonObject): Control[] {
  const cached = definitions.get(input);
  if (cached) return cached;
  const controls = controlsFrom(input.controls);
  definitions.set(input, controls);
  return controls;
}

/** Preserve the public API's independent, mutable return values. */
export function getControls(source: string): Control[] {
  return structuredClone(readControlDefinitions(root(source)));
}

export function getState(controls: Control[], overrides: Record<string, unknown> = {}): State {
  const state: State = Object.create(null);
  for (const key of Object.keys(overrides)) if (!controls.some((control) => control.id === key)) fail('unknown control ' + key);
  for (const control of controls) {
    const value = Object.hasOwn(overrides, control.id) ? overrides[control.id] : control.default;
    if (control.kind === 'bits' || control.kind === 'blocks') {
      state[control.id] = readMask(control,value);
      continue;
    }
    if (control.kind === 'array' || control.kind === 'matrix') {
      state[control.id] = readNumberGrid(control,value);
      continue;
    }
    if (control.kind === 'fields') {
      state[control.id] = readFieldRows(control,value);
      continue;
    }
    if (control.kind === 'toggle' || control.kind === 'text' || control.kind === 'list') {
      state[control.id] = readValueControl(control, value);
      continue;
    }
    if (control.kind === 'slider' || control.kind === 'number') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < control.min || value > control.max || !onStep(value, control.min, control.step)) {
        fail('invalid value for ' + control.id);
      }
      state[control.id] = value;
      continue;
    }
    const option = control.options.find(entry => entry.value === value);
    if (!option) fail('invalid option for ' + control.id);
    state[control.id] = option.value;
  }
  return state;
}

/** Enumerates finite choices; sliders and editors retain their declared defaults. */
export function getVariants(source: string): State[] {
  const controls = readControlDefinitions(root(source));
  let variants: State[] = [getState(controls)];
  for (const control of controls) {
    const values = control.kind === 'toggle' ? [false, true] :
      control.kind === 'tabs' || control.kind === 'select' || control.kind === 'steps' ? control.options.map(option => option.value) : [];
    if (!values.length) continue;
    if (variants.length * values.length > 48) fail('at most 48 finite state combinations');
    variants = variants.flatMap(state => values.map(value => ({ ...state, [control.id]: value })));
  }
  return variants;
}
