import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = fileURLToPath(new URL('../../../packages/visuals/', import.meta.url));
const temp = mkdtempSync(join(tmpdir(), 'cvolo-visuals-package-'));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
function run(args, cwd) {
  return execFileSync(npm, args, { cwd, encoding: 'utf8', shell: process.platform === 'win32' });
}

try {
  const output = JSON.parse(run(['pack', '--json', '--pack-destination', temp], packageRoot));
  const archive = join(temp, output[0].filename);
  assert.ok(output[0].files.some(file => file.path === 'dist/index.js'));
  assert.ok(output[0].files.some(file => file.path === 'dist/index.d.ts'));
  assert.ok(output[0].files.every(file => !file.path.startsWith('src/')));
  writeFileSync(join(temp, 'package.json'), JSON.stringify({ private: true, type: 'module' }));
  run(['install', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--package-lock=false', archive], temp);
  writeFileSync(join(temp, 'smoke.mjs'), `
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderDiagramSvg, renderDiagramFigure, getControls, getState, applyAction, styleName, buildDiagramViews } from '@cvolo/visuals';
import { enhanceDiagrams } from '@cvolo/visuals/client';

const source = JSON.stringify({
  controls: [{ kind: 'number', id: 'count', label: 'Count', min: 0, max: 4, default: 1 }],
  actions: [{ id: 'next', label: 'Next', updates: [{ target: 'count', op: 'increment' }] }],
  body: { kind: 'node', title: { $concat: ['Count: ', { $var: 'count' }] } }
});
const state = applyAction(source, getState(getControls(source)), 'next');
assert.match(renderDiagramSvg(source, 'dark', state), /Count: 2/);
assert.match(renderDiagramFigure(source, 'en', 'external'), /data-diagram-action="next"/);
assert.equal(styleName('shared-style', 'styleLibrary'), 'shared-style');
assert.throws(() => styleName('../outside', 'styleLibrary'), /invalid style name/);
const views = buildDiagramViews(source, state);
assert.match(views.embedded.svg('book'), /Count: 2/);
assert.equal(views.portable.svg('dark'), renderDiagramSvg(source, 'dark', state));
assert.equal(typeof enhanceDiagrams, 'function');
assert.match(readFileSync(new URL(import.meta.resolve('@cvolo/visuals/styles.css')), 'utf8'), /book-diagram/);
assert.ok(JSON.parse(readFileSync(new URL(import.meta.resolve('@cvolo/visuals/schema.json')), 'utf8')).$defs);
`);
  execFileSync(process.execPath, ['smoke.mjs'], { cwd: temp, stdio: 'inherit' });
  const compiler = fileURLToPath(new URL('../../../node_modules/typescript/bin/tsc', import.meta.url));
  writeFileSync(join(temp, 'smoke.ts'), `
import { renderDiagramSvg, buildDiagramViews, styleName, type State } from '@cvolo/visuals';
import { enhanceDiagrams } from '@cvolo/visuals/client';
const state: State = {};
const svg: string = renderDiagramSvg('{}', 'light', state);
const mount: typeof enhanceDiagrams = enhanceDiagrams;
const view: string = buildDiagramViews('{}', state).embedded.svg('book');
const name: string = styleName('shared', 'styleLibrary');
void view;
void name;
void svg;
void mount;
`);
  execFileSync(process.execPath, [compiler, '--strict', '--noEmit', '--target', 'ES2022', '--module', 'NodeNext', '--lib', 'ES2022,DOM,DOM.Iterable', 'smoke.ts'], { cwd: temp, stdio: 'inherit' });
  const installed = JSON.parse(readFileSync(join(temp, 'node_modules/@cvolo/visuals/package.json'), 'utf8'));
  assert.equal(Object.keys(installed.dependencies ?? {}).length, 0);
  console.log('Standalone package: native ESM, state actions, client entry, CSS, schema and declarations verified.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
