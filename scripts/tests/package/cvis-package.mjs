import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../',import.meta.url));
const temp = mkdtempSync(join(tmpdir(),'cvolo-cvis-package-'));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
function run(args,cwd) {
  return execFileSync(npm,args,{cwd,encoding:'utf8',shell:process.platform === 'win32'});
}
try {
  const engine = JSON.parse(run(['pack','--json','--pack-destination',temp],join(root,'packages/visuals')))[0];
  const cvis = JSON.parse(run(['pack','--json','--pack-destination',temp],join(root,'packages/cvis')))[0];
  for (const path of ['dist/index.js','dist/index.d.ts','dist/lsp.js','browser/compiler.js','browser/language.js','syntaxes/visuals.tmLanguage.json']) {
    assert.ok(cvis.files.some(file=>file.path === path),path);
  }
  writeFileSync(join(temp,'package.json'),JSON.stringify({private:true,type:'module'}));
  run(['install','--ignore-scripts','--no-audit','--no-fund','--package-lock=false',join(temp,engine.filename),join(temp,cvis.filename)],temp);
  const installed = JSON.parse(readFileSync(join(temp,'node_modules/@cvolo/cvis/package.json'),'utf8'));
  assert.equal(installed.dependencies['@cvolo/visuals'],'0.1.0');
  writeFileSync(join(temp,'smoke.mjs'), `
import assert from 'node:assert/strict';
import { compileVisuals, exportVisuals } from '@cvolo/cvis';
import { renderDiagramSvg } from '@cvolo/visuals';
import { createVisualsServices } from '@cvolo/cvis/lsp';
import { readFileSync } from 'node:fs';
const source = 'diagram "Package" { node "Hello"; }';
assert.match(renderDiagramSvg(JSON.stringify(compileVisuals(source))),/Hello/);
assert.match(exportVisuals(source,'svg'),/Hello/);
assert.equal(typeof createVisualsServices,'function');
for (const path of ['@cvolo/cvis/browser/compiler','@cvolo/cvis/browser/language','@cvolo/cvis/grammar.json']) {
  assert.ok(readFileSync(new URL(import.meta.resolve(path))).length > 0);
}
`);
  execFileSync(process.execPath,['smoke.mjs'],{cwd:temp,stdio:'inherit'});
  console.log('CVIS package: standalone installation and public exports verified.');
} finally {
  rmSync(temp,{recursive:true,force:true});
}
