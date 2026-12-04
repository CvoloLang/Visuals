import type { DiagramFormat } from '../../../scripts/lib/diagram-formats.ts';
import { normalizeDiagramDocument } from '../../../scripts/lib/diagram-formats.ts';

export type PlaygroundFormat = DiagramFormat | 'cvis';

/** Load Langium only when compiling the experimental language. */
export async function normalizePlaygroundSource(source: string, format: PlaygroundFormat): Promise<string> {
  if (format !== 'cvis') return normalizeDiagramDocument(source, format);
  const { compileVisuals } = await import('../../../experiments/visuals-language/compiler.ts');
  return JSON.stringify(compileVisuals(source));
}
