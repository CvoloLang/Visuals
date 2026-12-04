import { getState, type Control, type State } from './model.ts';
import { readControlDefinitions } from './model/controls.ts';
import { root } from './model/source.ts';
import { supportsStateUpdates } from './state-actions.ts';

export type SharedScope = {
  scope: string;
  controls: string[];
};

function fail(message: string): never {
  throw new Error('Diagram: ' + message);
}

export function getSharedScope(source: string): SharedScope | undefined {
  const document = root(source);
  const controls = readControlDefinitions(document);
  const raw = document.shared;
  if (raw === undefined) return undefined;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('shared must be an object');
  const input = raw as Record<string, unknown>;
  if (Object.keys(input).some(key => key !== 'scope' && key !== 'controls')) fail('unknown shared property');
  const scope = input.scope;
  if (typeof scope !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,79}$/.test(scope) ||
      ['constructor', 'prototype', '__proto__'].includes(scope)) fail('invalid shared scope');
  if (!Array.isArray(input.controls) || !input.controls.length || input.controls.length > controls.length) {
    fail('shared requires a list of control IDs');
  }
  const ids = input.controls.map((id: unknown) => {
    const control = controls.find(entry => entry.id === id);
    if (!control || !supportsStateUpdates(control)) fail('unsupported shared control ' + String(id));
    return control.id;
  });
  if (new Set(ids).size !== ids.length) fail('duplicate shared control');
  return { scope, controls: ids };
}

/** Captions may differ between views, but shared values must have the same
 * default, type, options and constraints. Never silently pick one schema. */
function controlSignature(control: Control): string {
  const { label: _label, visibleWhen: _visible, enabledWhen: _enabled, ...definition } = control;
  if ('options' in definition) {
    const { playback: _playback, ...choice } = definition;
    return JSON.stringify({ ...choice, options: definition.options.map(option => option.value) });
  }
  if (definition.kind === 'slider') {
    const { playbackRate: _rate, ...range } = definition;
    return JSON.stringify(range);
  }
  return JSON.stringify(definition);
}

/** Produce a validated peer update without mutating either state.
 * The caller owns the scope lifetime (one article or standalone document). */
export function projectSharedState(
  source: string,
  state: State,
  targetSource: string,
  targetState: State,
  changedControls: readonly string[]
): State | undefined {
  const origin = getSharedScope(source);
  const target = getSharedScope(targetSource);
  if (!origin || !target || origin.scope !== target.scope) return undefined;

  const sourceControls = readControlDefinitions(root(source));
  const targetControls = readControlDefinitions(root(targetSource));
  const sharedIds = origin.controls.filter(id => target.controls.includes(id));
  for (const id of sharedIds) {
    const sourceControl = sourceControls.find(control => control.id === id)!;
    const targetControl = targetControls.find(control => control.id === id)!;
    if (controlSignature(sourceControl) !== controlSignature(targetControl)) {
      fail('incompatible shared control ' + origin.scope + '/' + id);
    }
  }

  const changedIds = sharedIds.filter(id => changedControls.includes(id));
  if (!changedIds.length) return undefined;

  const validated = getState(sourceControls, state);
  const overrides = Object.fromEntries(changedIds.map(id => [id, validated[id]]));
  return getState(targetControls, { ...targetState, ...overrides });
}
