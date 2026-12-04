import type { DiagramFormat } from '../../../scripts/lib/diagram-formats.ts';
import { normalizeDiagramDocument } from '../../../scripts/lib/diagram-formats.ts';

export type PlaygroundFormat = DiagramFormat | 'cvis';

let worker: Worker | undefined;
let sequence = 0;
const pending = new Map<number, { resolve: (json: string) => void; reject: (error: Error) => void }>();

function getWorker(): Worker {
  if (worker) return worker;
  const next = new Worker(new URL('../../../experiments/visuals-language/browser/compiler.js', import.meta.url), { type: 'module' });
  worker = next;
  next.onmessage = (event: MessageEvent<{ id: number; json?: string; error?: string }>) => {
    const request = pending.get(event.data.id);
    if (!request) return;
    pending.delete(event.data.id);
    if (event.data.error !== undefined) request.reject(new Error(event.data.error));
    else request.resolve(event.data.json!);
  };
  next.onerror = event => {
    const error = new Error('CVIS compiler worker failed: ' + (event.message || 'check the Vite terminal for details'));
    next.terminate();
    worker = undefined;
    for (const request of pending.values()) request.reject(error);
    pending.clear();
  };
  return next;
}

/** Keep Langium out of the page's module graph and compile off the UI thread. */
export async function normalizePlaygroundSource(source: string, format: PlaygroundFormat): Promise<string> {
  if (format !== 'cvis') return normalizeDiagramDocument(source, format);
  const target = getWorker();
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    target.postMessage({ id, source });
  });
}
