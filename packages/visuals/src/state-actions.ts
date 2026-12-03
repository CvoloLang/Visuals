import { evaluateExpression, getState, type Control, type State } from './model.ts';
import { readControlDefinitions } from './model/controls.ts';
import { root, type JsonObject } from './model/source.ts';
import { boolean, resolveOperation } from './state-expressions.ts';

type Update = {
  target: string;
  op: 'set' | 'increment' | 'toggle' | 'append' | 'remove' | 'reset';
  value?: unknown;
  index?: unknown;
};

export type DiagramAction = {
  id: string;
  label: string;
  enabledWhen?: unknown;
  toolbar?: boolean;
  updates: Update[];
};

function fail(message: string): never {
  throw new Error('Diagram: ' + message);
}

function record(value: unknown, properties: string[], location: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(location + ' must be an object');
  const result = value as Record<string, unknown>;
  if (Object.keys(result).some(key => !properties.includes(key))) fail('unknown property in ' + location);
  return result;
}

function identifier(value: unknown): string {
  if (typeof value !== 'string' || value.length > 120 || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(value) ||
      ['constructor', 'prototype', '__proto__'].includes(value)) fail('invalid action identifier');
  return value;
}

/** Complex editor controls manage their own DOM and validation for now.
 * Only controls with a generic state-to-input adapter are action targets. */
export function supportsStateUpdates(control: Control): boolean {
  return ['tabs', 'select', 'steps', 'slider', 'number', 'toggle', 'text', 'list'].includes(control.kind);
}

const actionDefinitions = new WeakMap<JsonObject, DiagramAction[]>();

function readActions(source: string): DiagramAction[] {
  const document = root(source);
  const controls = readControlDefinitions(document);
  const cached = actionDefinitions.get(document);
  if (cached) return cached;
  const input = document.actions;
  if (input === undefined) return [];
  if (!Array.isArray(input) || input.length > 12) fail('actions must be an array of at most 12 actions');
  const identifiers = new Set<string>();
  const actions = input.map(raw => {
    const action = record(raw, ['id', 'label', 'enabledWhen', 'updates', 'toolbar'], 'action');
    const id = identifier(action.id);
    if (identifiers.has(id)) fail('duplicate action ' + id);
    identifiers.add(id);
    if (action.toolbar !== undefined && typeof action.toolbar !== 'boolean') fail('action toolbar must be boolean');
    const label = action.label;
    if (typeof label !== 'string' || !label.trim() || label.length > 120) fail('invalid action label');
    if (!Array.isArray(action.updates) || action.updates.length < 1 || action.updates.length > 8) {
      fail('action requires 1–8 updates');
    }
    const updates = action.updates.map((rawUpdate): Update => {
      const update = record(rawUpdate, ['target', 'op', 'value', 'index'], 'action update');
      const target = identifier(update.target);
      const control = controls.find(entry => entry.id === target);
      if (!control || !supportsStateUpdates(control)) fail('unsupported action target ' + target);
      const op = update.op;
      if (op !== 'set' && op !== 'increment' && op !== 'toggle' && op !== 'append' && op !== 'remove' && op !== 'reset') {
        fail('unknown action operation');
      }
      if ((op === 'append' || op === 'remove') && control.kind !== 'list') fail(op + ' requires a list');
      if (op === 'toggle' && control.kind !== 'toggle') fail('toggle requires a toggle control');
      if (op === 'increment' && control.kind !== 'number' && control.kind !== 'slider') fail('increment requires a numeric control');
      if ((op === 'set' || op === 'append') && !Object.hasOwn(update, 'value')) fail(op + ' requires a value');
      if (op !== 'set' && op !== 'append' && op !== 'increment' && Object.hasOwn(update, 'value')) fail('unexpected action value');
      if (op !== 'remove' && Object.hasOwn(update, 'index')) fail('unexpected action index');
      return { target, op, value: update.value, index: update.index };
    });
    return { id, label, enabledWhen: action.enabledWhen, toolbar: action.toolbar as boolean | undefined, updates };
  });
  actionDefinitions.set(document, actions);
  return actions;
}

export function getActions(source: string): DiagramAction[] {
  return structuredClone(readActions(source));
}

export function isActionEnabled(source: string, state: State, action: DiagramAction): boolean {
  return action.enabledWhen === undefined || boolean(evaluateExpression(source, state, action.enabledWhen));
}

/** Transactional, pure state update: either every operation validates, or
 * the original state is left intact. Each expression sees earlier updates. */
export function applyAction(source: string, current: State, actionId: string): State {
  const controls = readControlDefinitions(root(source));
  const action = readActions(source).find(entry => entry.id === actionId);
  if (!action) fail('unknown action ' + actionId);
  let nextState = getState(controls, current);
  if (!isActionEnabled(source, nextState, action)) fail('action is disabled: ' + actionId);

  for (const update of action.updates) {
    const control = controls.find(entry => entry.id === update.target)!;
    const previous = nextState[update.target];
    const evaluate = (expression: unknown) => evaluateExpression(source, nextState, expression);
    let value: unknown;
    switch (update.op) {
      case 'set': value = evaluate(update.value); break;
      case 'increment': value = resolveOperation('add', [previous, update.value === undefined ? 1 : evaluate(update.value)]); break;
      case 'toggle': value = !boolean(previous); break;
      case 'reset': value = control.default; break;
      case 'append':
        if (!Array.isArray(previous)) fail('append requires a list');
        value = [...previous, evaluate(update.value)];
        break;
      case 'remove': {
        if (!Array.isArray(previous)) fail('remove requires a list');
        const index = update.index === undefined ? previous.length - 1 : evaluate(update.index);
        if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= previous.length) {
          fail('invalid removal index');
        }
        value = previous.filter((_, position) => position !== index);
        break;
      }
    }
    nextState = getState(controls, { ...nextState, [update.target]: value });
  }
  return nextState;
}
