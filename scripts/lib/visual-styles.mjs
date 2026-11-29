import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { parseToml } from './toml.mjs';
import { mergeStyleLibrary, styleName } from '../../packages/visuals/src/styles.ts';

/** Book's existing TOML subset uses flat table keys (styles.name).
 * Only named files in config/visuals are accepted, including after symlink resolution. */
/** @param {string} source @param {string} [directory] */
export async function resolveDiagramStyleLibrary(source, directory = path.resolve('config/visuals')) {
  const document = JSON.parse(source);
  if (document.styleLibrary === undefined) return source;
  const name = styleName(document.styleLibrary, 'styleLibrary');
  const root = await realpath(directory);
  const file = await realpath(path.join(root, name + '.toml'));
  if (path.dirname(file) !== root) throw new Error('Diagram: style library must be inside config/visuals');
  const input = await readFile(file, 'utf8');
  if (input.length > 32000) throw new Error('Diagram: style library exceeds 32,000 characters');
  // Reject reserved keys before using the existing small TOML parser.
  if (/^\s*(?:\[\[?|)(?:[A-Za-z0-9_.-]*\.)?(?:__proto__|constructor|prototype)(?:\s*[=\].])/m.test(input)) {
    throw new Error('Diagram: reserved TOML key');
  }
  const tables = parseToml(input);
  const styles = Object.create(null);
  for (const [key, value] of Object.entries(tables)) {
    if (!key.startsWith('styles.')) throw new Error('Diagram: expected [styles.name] in ' + name + '.toml');
    styles[styleName(key.slice(7), key)] = value;
  }
  return mergeStyleLibrary(source, styles);
}
