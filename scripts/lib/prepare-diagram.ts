import { normalizeDiagramDocument, type DiagramFormat } from './diagram-formats.ts';
import { resolveDiagramStyleLibrary } from './visual-styles.mjs';
import { prepareCodeHighlights } from '../../packages/visuals/src/index.ts';

/** Single server-side preparation pipeline for Book and both CLI exporters.
 * The browser receives only canonical JSON, including resolved styles and tokens. */
export async function prepareDiagram(source: string, format: DiagramFormat = 'json'): Promise<string> {
  const normalized = normalizeDiagramDocument(source, format);
  const resolved = await resolveDiagramStyleLibrary(normalized);
  return prepareCodeHighlights(resolved, async (code, language) => {
    const { highlightDiagramCode } = await import('../../src/lib/docs/highlighter.server.ts');
    return highlightDiagramCode(code, language);
  });
}
