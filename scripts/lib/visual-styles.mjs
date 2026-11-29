import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { parseDiagramDocument } from './diagram-formats.ts';
import { mergeStyleLibrary, styleName } from '../../packages/visuals/src/styles.ts';

/** Resolve one named JSON or TOML style library. Explicit extensions disambiguate
 * two libraries of the same name; extensionless references retain TOML support. 
 * @param {string} source
 * @param {string} [directory]
 */
export async function resolveDiagramStyleLibrary(source, directory = path.resolve('config/visuals')) {
  const document = JSON.parse(source);
  if (document.styleLibrary === undefined) return source;
  const reference = document.styleLibrary;
  if (typeof reference !== 'string') throw new Error('Diagram: invalid style library name');
  const match = /^(.*)\.(json|toml)$/.exec(reference);
  const name = styleName(match ? match[1] : reference, 'styleLibrary');
  const root = await realpath(directory);
  const formats = match ? [match[2]] : ['toml', 'json'];
  const candidates = [];
  for (const format of formats) {
    try {
      const file = await realpath(path.join(root, name + '.' + format));
      if (path.dirname(file) !== root) throw new Error('Diagram: style library must be inside config/visuals');
      candidates.push({ file, format });
    } catch (error) {
      if (!(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')) throw error;
    }
  }
  if (candidates.length !== 1) throw new Error('Diagram: ' + (candidates.length ? 'ambiguous' : 'missing') + ' style library ' + reference);
  const { file, format } = candidates[0];
  const input = await readFile(file, 'utf8');
  if (input.length > 32000) throw new Error('Diagram: style library exceeds 32,000 characters');
  const library = parseDiagramDocument(input, format === 'json' ? 'json' : 'toml');
  if (Object.keys(library).length !== 1 || !Object.hasOwn(library, 'styles')) throw new Error('Diagram: style library requires a styles table');
  return mergeStyleLibrary(source, library.styles);
}
