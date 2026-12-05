/**
 * Pure, bounded expression operations. No coercion, evaluation of source code,
 * or access to inherited or executable object properties is permitted.
 */
export type Scalar = string | number | boolean;

function fail(message: string): never {
  throw new Error('Diagram: ' + message);
}

function number(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) {
    fail('expected a finite safe number');
  }
  return value;
}

function integer(value: unknown, minimum: number, maximum: number): number {
  const result = number(value);
  if (!Number.isInteger(result) || result < minimum || result > maximum) {
    fail('expected an integer between ' + minimum + ' and ' + maximum);
  }
  return result;
}

export function boolean(value: unknown): boolean {
  if (typeof value !== 'boolean') fail('expected a boolean');
  return value;
}

export function scalar(value: unknown): Scalar {
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  return number(value);
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) fail('expected an array');
  return value;
}

function arity(values: unknown[], count: number) {
  if (values.length !== count) fail('operation requires ' + count + ' operands');
}

function unsigned(value: unknown, width: number): number {
  return integer(value, 0, 2 ** width - 1);
}

/** Bitwise operands are unsigned, with an explicit width of 1–32 bits. */
function bitOperation(operator: string, values: unknown[]): number {
  const unary = operator === 'bitNot';
  arity(values, unary ? 2 : 3);
  const width = integer(values[values.length - 1], 1, 32);
  const left = unsigned(values[0], width);
  const mask = 2 ** width - 1;
  if (unary) return (~left >>> 0) % (mask + 1);

  if (operator === 'shiftLeft' || operator === 'shiftRight') {
    const shift = integer(values[1], 0, width);
    if (shift === width) return 0;
    return operator === 'shiftLeft'
      ? ((left << shift) >>> 0) % (mask + 1)
      : left >>> shift;
  }

  const right = unsigned(values[1], width);
  switch (operator) {
    case 'bitAnd': return (left & right) >>> 0;
    case 'bitOr': return (left | right) >>> 0;
    case 'bitXor': return (left ^ right) >>> 0;
    default: return fail('unknown bit operation');
  }
}

export function resolveOperation(operator: unknown, values: unknown[]): unknown {
  switch (operator) {
    case 'not':
      arity(values, 1);
      return !boolean(values[0]);
    case 'and':
    case 'or': {
      arity(values, 2);
      const left = boolean(values[0]);
      const right = boolean(values[1]);
      return operator === 'and' ? left && right : left || right;
    }
    case 'eq':
    case 'ne': {
      arity(values, 2);
      const equal = scalar(values[0]) === scalar(values[1]);
      return operator === 'eq' ? equal : !equal;
    }
    case 'length':
      arity(values, 1);
      return typeof values[0] === 'string' ? values[0].length : list(values[0]).length;
    case 'at': {
      arity(values, 2);
      const collection = list(values[0]);
      return collection[integer(values[1], 0, collection.length - 1)];
    }
    case 'field': {
      arity(values, 2);
      const [record, key] = values;
      if (!record || typeof record !== 'object' || Array.isArray(record)) fail('field requires an object');
      if (typeof key !== 'string' || !/^[A-Za-z_][A-Za-z_0-9]*$/.test(key) ||
          ['constructor', 'prototype', '__proto__'].includes(key)) fail('invalid field name');
      const descriptor = Object.getOwnPropertyDescriptor(record, key);
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) fail('missing data field ' + key);
      return descriptor.value;
    }
    case 'reverse': {
      arity(values, 1);
      const collection = list(values[0]);
      if (collection.length > 128) fail('reverse requires an array of at most 128 items');
      return [...collection].reverse();
    }
    case 'swap': {
      arity(values, 3);
      const collection = list(values[0]);
      if (collection.length > 128) fail('swap requires an array of at most 128 items');
      const first = integer(values[1], 0, collection.length - 1);
      const second = integer(values[2], 0, collection.length - 1);
      const result = [...collection];
      [result[first], result[second]] = [result[second], result[first]];
      return result;
    }
    case 'slice': {
      arity(values, 3);
      const collection = list(values[0]);
      const start = integer(values[1], 0, collection.length);
      const end = integer(values[2], start, collection.length);
      return collection.slice(start, end);
    }
    case 'range': {
      arity(values, 2);
      const start = integer(values[0], -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER);
      const end = integer(values[1], start, Number.MAX_SAFE_INTEGER);
      if (end - start > 128) fail('range requires at most 128 items');
      return Array.from({ length: end - start }, (_, index) => start + index);
    }
    case 'clamp':
    case 'lerp': {
      arity(values, 3);
      const first = number(values[0]), second = number(values[1]), third = number(values[2]);
      if (operator === 'clamp') {
        if (second > third) fail('clamp requires increasing or equal bounds');
        return Math.min(third, Math.max(second, first));
      }
      if (third < 0 || third > 1) fail('lerp requires a fraction between 0 and 1');
      if (third === 0) return first;
      if (third === 1) return second;
      return number(first * (1 - third) + second * third);
    }
    case 'mean':
    case 'sort': {
      arity(values, 1);
      const collection = list(values[0]);
      if (collection.length > 128) fail(operator + ' requires at most 128 items');
      const numbers = collection.map(number);
      if (operator === 'sort') return numbers.sort((a, b) => a - b);
      if (!numbers.length) fail('mean requires a nonempty array');
      return number(numbers.reduce((total, value) => total + value / numbers.length, 0));
    }
    case 'floor':
    case 'ceil':
    case 'round':
    case 'trunc': {
      arity(values, 1);
      const value = number(values[0]);
      return number(operator === 'floor' ? Math.floor(value) : operator === 'ceil' ? Math.ceil(value) :
        operator === 'round' ? Math.round(value) : Math.trunc(value));
    }
    case 'linspace': {
      arity(values, 3);
      const start = number(values[0]), end = number(values[1]);
      const count = integer(values[2], 2, 64);
      if (end <= start) fail('linspace requires increasing bounds');
      return Array.from({ length: count }, (_, index) => index === count - 1 ? end : number(start + (end - start) * (index / (count - 1))));
    }
    case 'sin':
    case 'cos':
    case 'sqrt':
    case 'abs': {
      arity(values, 1);
      const value = number(values[0]);
      if (operator === 'sin') return Math.sin(value);
      if (operator === 'cos') return Math.cos(value);
      if (operator === 'sqrt') return number(Math.sqrt(value));
      return Math.abs(value);
    }
    case 'sum':
      arity(values, 1);
      return list(values[0]).reduce<number>((total, value) => number(total + number(value)), 0);
    case 'bitAnd':
    case 'bitOr':
    case 'bitXor':
    case 'bitNot':
    case 'shiftLeft':
    case 'shiftRight':
      return bitOperation(operator, values);
  }

  arity(values, 2);
  const left = number(values[0]);
  const right = number(values[1]);
  switch (operator) {
    case 'add': return number(left + right);
    case 'sub': return number(left - right);
    case 'mul': return number(left * right);
    case 'pow': return number(left ** right);
    case 'hypot': return number(Math.hypot(left, right));
    case 'div': return number(left / right);
    case 'mod': return number(left % right);
    case 'min': return Math.min(left, right);
    case 'max': return Math.max(left, right);
    case 'lt': return left < right;
    case 'lte': return left <= right;
    case 'gt': return left > right;
    case 'gte': return left >= right;
    default: return fail('unknown operation');
  }
}
