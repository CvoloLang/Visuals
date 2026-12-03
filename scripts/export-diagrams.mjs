import { prepareDiagram } from './lib/prepare-diagram.ts';
import { diagramFileFormat } from './lib/diagram-formats.ts';
import { extractVisualBlocks } from './lib/visual-fences.ts';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { getVariants, renderDiagramExports, renderDiagramSvg } from '../packages/visuals/src/index.ts';

/** Retained public helper used by gallery generation and tests. */
export function extractDiagrams(markdown) {
  return extractVisualBlocks(markdown).filter(block => block.kind === 'diagram');
}

async function main() {
  const [sourceFile, outputDirectory, theme = 'both', stateOption] = process.argv.slice(2);
  if (!sourceFile || !outputDirectory || !['light', 'dark', 'both'].includes(theme)) {
    throw new Error('Usage: npm run diagrams:export -- <article.md|diagram.json|diagram.toml> <output-directory> [light|dark|both] [all|state-json]');
  }
  const input = await readFile(sourceFile, 'utf8');
  const format = diagramFileFormat(sourceFile);
  const diagrams = format ? [{ line: 1, source: input, format }] : extractDiagrams(input);
  if (!diagrams.length) throw new Error('No diagram blocks found in ' + sourceFile);
  const stem = path.basename(sourceFile, path.extname(sourceFile));
  const themes = theme === 'both' ? ['light', 'dark'] : [theme];
  // Render everything before writing, to avoid partial exports on malformed input.
  const outputs = [];
  for (const [index, diagram] of diagrams.entries()) {
    try {
      const prepared = await prepareDiagram(diagram.source, diagram.format);
      const states = stateOption === 'all' ? getVariants(prepared) : [stateOption ? JSON.parse(stateOption) : {}];
      const rendered = states.map(state => theme === 'both'
        ? renderDiagramExports(prepared, state)
        : { [theme]: renderDiagramSvg(prepared, theme, state) });
      for (const variant of themes) {
        for (const [stateIndex, exports] of rendered.entries()) {
          const suffix = states.length > 1 ? '-state-' + (stateIndex + 1) : '';
          outputs.push({ name: stem + '-' + (index + 1) + suffix + '-' + variant + '.svg',
            svg: exports[variant] });
        }
      }
    } catch (error) {
      throw new Error(sourceFile + ':' + diagram.line + ': ' + error.message, { cause: error });
    }
  }
  await mkdir(outputDirectory, { recursive: true });
  for (const { name, svg } of outputs) {
    const filename = path.join(outputDirectory, name);
    await writeFile(filename, svg + '\n', 'utf8');
    console.log(filename);
  }
}

import { pathToFileURL } from 'node:url';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
