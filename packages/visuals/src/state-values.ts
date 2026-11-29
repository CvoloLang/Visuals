import { scalar, boolean, type Scalar } from './state-expressions.ts';

export type ValueControl = { id: string; label: string } & (
  | { kind: 'toggle'; default: boolean }
  | { kind: 'text'; default: string; maxLength: number }
  | { kind: 'list'; default: Scalar[]; maxLength: number; itemType: 'number' | 'string' | 'boolean' }
);

function fail(message: string): never {
  throw new Error('Diagram: ' + message);
}

function lengthLimit(value: unknown, maximum: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > maximum) {
    fail('maxLength must be an integer between 1 and ' + maximum);
  }
  return value;
}

export function parseValueControl(input: Record<string, unknown>, id: string, label: string): ValueControl {
  const allowed = ['kind', 'id', 'label', 'default'];
  if (input.kind !== 'toggle') allowed.push('maxLength');
  if (input.kind === 'list') allowed.push('itemType');
  if (Object.keys(input).some(key => !allowed.includes(key))) fail('unknown property in ' + id);

  if (input.kind === 'toggle') return { kind: 'toggle', id, label, default: boolean(input.default) };
  if (input.kind === 'text') {
    const control: ValueControl = { kind: 'text', id, label, maxLength: lengthLimit(input.maxLength ?? 120, 256), default: '' };
    control.default = readText(control, input.default);
    return control;
  }

  const itemType = input.itemType ?? 'number';
  if (itemType !== 'number' && itemType !== 'string' && itemType !== 'boolean') fail('invalid list itemType');
  const control: ValueControl = {
    kind: 'list', id, label, itemType,
    maxLength: lengthLimit(input.maxLength ?? 32, 128), default: []
  };
  control.default = readList(control, input.default);
  return control;
}

function readText(control: Extract<ValueControl, { kind: 'text' }>, value: unknown): string {
  if (typeof value !== 'string' || value.length > control.maxLength) fail('invalid text for ' + control.id);
  return value;
}

function readList(control: Extract<ValueControl, { kind: 'list' }>, value: unknown): Scalar[] {
  if (!Array.isArray(value) || value.length > control.maxLength) fail('invalid list length for ' + control.id);
  return value.map(entry => {
    const item = scalar(entry);
    if (typeof item !== control.itemType || (typeof item === 'string' && item.length > 256)) {
      fail('invalid list item for ' + control.id);
    }
    return item;
  });
}

export function readValueControl(control: ValueControl, value: unknown): Scalar | Scalar[] {
  switch (control.kind) {
    case 'toggle': return boolean(value);
    case 'text': return readText(control, value);
    case 'list': return readList(control, value);
  }
}
