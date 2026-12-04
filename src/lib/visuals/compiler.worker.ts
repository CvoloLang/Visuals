import { compileVisuals } from '../../../experiments/visuals-language/compiler.ts';

self.addEventListener('message', (event: MessageEvent<{ id: number; source: string }>) => {
  const { id, source } = event.data;
  try {
    self.postMessage({ id, json: JSON.stringify(compileVisuals(source)) });
  } catch (cause) {
    self.postMessage({ id, error: cause instanceof Error ? cause.message : String(cause) });
  }
});
