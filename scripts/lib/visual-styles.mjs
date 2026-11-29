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
  // This deliberately accepts Book's simple scalar TOML subset, not
  // arbitrary TOML tables. Duplicate definitions are errors.
  const declared = new Set();
  let table = '';
  for (const [index, raw] of input.split(/\r?\n/).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const header = line.match(/^\[styles\.([A-Za-z][A-Za-z0-9_-]{0,63})\]\s*(?:#.*)?$/);
    if (header) {
      table = styleName(header[1], 'style library');
      if (declared.has(table)) throw new Error('Duplicate style table at line ' + (index + 1));
      declared.add(table);
      continue;
    }
    const assignment = line.match(/^([A-Za-z][A-Za-z0-9]*)\s*=/);
    if (!table || !assignment || ['constructor', 'prototype'].includes(assignment[1])) {
      throw new Error('Invalid style library property at line ' + (index + 1));
    }
    const key = table + '.' + assignment[1];
    if (declared.has(key)) throw new Error('Duplicate style property at line ' + (index + 1));
    declared.add(key);
  }
  const tables = parseToml(input);
  const styles = Object.create(null);
  for (const [key, value] of Object.entries(tables)) {
    if (!key.startsWith('styles.')) throw new Error('Diagram: expected [styles.name] in ' + name + '.toml');
    styles[styleName(key.slice(7), key)] = value;
  }
  return mergeStyleLibrary(source, styles);
}
