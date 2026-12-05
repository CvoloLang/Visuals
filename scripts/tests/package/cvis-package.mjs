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
  run(['run','build'],join(root,'packages/cvis'));
  const cvis = JSON.parse(run(['pack','--ignore-scripts','--json','--pack-destination',temp],join(root,'packages/cvis')))[0];
  for (const path of ['dist/index.js','dist/index.d.ts','dist/lsp.js','dist/cli.js','browser/compiler.js','browser/language.js','syntaxes/visuals.tmLanguage.json']) {
    assert.ok(cvis.files.some(file=>file.path === path),path);
  }
  writeFileSync(join(temp,'package.json'),JSON.stringify({private:true,type:'module'}));
  run(['install','--ignore-scripts','--no-audit','--no-fund','--package-lock=false',join(temp,engine.filename),join(temp,cvis.filename)],temp);
  const installed = JSON.parse(readFileSync(join(temp,'node_modules/@cvolo/cvis/package.json'),'utf8'));
  const installedEngine = JSON.parse(readFileSync(join(temp,'node_modules/@cvolo/visuals/package.json'),'utf8'));
  assert.equal(installed.version, cvis.version);
  assert.equal(installedEngine.version, engine.version);
  assert.equal(installed.version, installedEngine.version);
  assert.equal(installed.dependencies['@cvolo/visuals'], installedEngine.version);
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
  assert.equal(installed.bin.cvis,'./dist/cli.js');
  const cli = join(temp,'node_modules/@cvolo/cvis/dist/cli.js');
  assert.match(readFileSync(cli,'utf8'),/^#!\/usr\/bin\/env node/);
  const input = join(temp,'example.cvis');
  writeFileSync(input,'diagram "CLI" { node "Hello"; }');
  const invoke = (args, options = {}) => execFileSync(process.execPath,[cli,...args],{cwd:temp,encoding:'utf8',...options});
  assert.match(invoke(['--help']),/cvis check/);
  assert.equal(invoke(['check',input]),'');
  assert.equal(JSON.parse(invoke(['export',input,'json'])).title,'CLI');
  assert.match(invoke(['export','-','svg'],{input:readFileSync(input,'utf8')}),/Hello/);
  assert.match(invoke([input,'svg']),/Hello/);
  const invalid = join(temp,'invalid.cvis');
  writeFileSync(invalid,'diagram {');
  assert.throws(()=>invoke(['check',invalid,input],{stdio:['ignore','pipe','pipe']}),error=>error.status===1 && String(error.stderr).includes(invalid));
  writeFileSync(join(temp,'smoke.ts'), `
import { compileVisuals, exportVisuals, type VisualsModel } from '@cvolo/cvis';
import { createVisualsServices, startVisualsServer } from '@cvolo/cvis/lsp';
const model: VisualsModel = compileVisuals('diagram "Test" { node; }');
const svg: string = exportVisuals('diagram "Test" { node; }','svg');
const services = createVisualsServices();
void [model,svg,services.shared,services.services,startVisualsServer];
`);
  execFileSync(process.execPath,[join(root,'node_modules/typescript/bin/tsc'),'--strict','--skipLibCheck','--noEmit','--target','ES2022','--module','NodeNext','smoke.ts'],{cwd:temp,stdio:'inherit'});
  console.log('CVIS package: standalone installation and public exports verified.');
} finally {
  rmSync(temp,{recursive:true,force:true});
}
