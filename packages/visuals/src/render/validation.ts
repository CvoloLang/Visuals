export function fail(message: string): never {
  throw new Error('Diagram: ' + message);
}
