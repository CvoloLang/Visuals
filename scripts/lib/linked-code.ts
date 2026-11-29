import { highlightDiagramCode, escapeHtml } from '../../src/lib/docs/highlighter.server.ts';
import type { LinkedCodeBlock } from './visual-fences.ts';

/** Render a linked source block without Book-specific markup or client code.
 * The inspection runtime uses the same data attributes in both hosts. */
export async function renderLinkedCode(block: LinkedCodeBlock): Promise<string> {
  const tokens = await highlightDiagramCode(block.source, block.language);
  const lines = block.source.split('\n');
  const rows = lines.map((line, index) => {
    const row = tokens?.[index];
    const content = row ? row.map(token =>
      '<span class="portable-token" style="--token-light:' + (token.light ?? 'inherit') +
      ';--token-dark:' + (token.dark ?? 'inherit') + '">' + escapeHtml(token.text) + '</span>'
    ).join('') : escapeHtml(line);
    return '<span class="portable-code-line" data-visual-code-line="' + (index + 1) + '" tabindex="0">' +
      '<span class="portable-line-number" aria-hidden="true">' + (index + 1) + '</span>' + content + '</span>';
  }).join('\n');
  return '<section class="portable-code" data-visual-code-block="' + escapeHtml(block.id) + '">' +
    '<header>' + escapeHtml(block.language.toUpperCase()) + ' · ' + escapeHtml(block.id) + '</header>' +
    '<pre><code>' + rows + '</code></pre></section>';
}
