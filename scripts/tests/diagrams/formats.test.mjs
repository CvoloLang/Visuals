import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderDiagramSvg, renderDiagramFigure } from '../../../packages/visuals/src/index.ts';
import { extractDiagrams } from '../../export-diagrams.mjs';

test('named styles resolve local overrides and reject invalid references', async () => {
  const { materializeDiagram, mergeStyleLibrary } = await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({ styleLibrary: 'memory', styles: { value: { radius: 12 } },
    body: { kind: 'node', title: 'Value', styleRef: 'value', style: { strokeWidth: 3 } } });
  const prepared = mergeStyleLibrary(source, { value: { fill: '#12345680', radius: 8 } });
  assert.deepEqual(JSON.parse(materializeDiagram(prepared)).body.style, { fill: '#12345680', radius: 12, strokeWidth: 3 });
  assert.match(renderDiagramSvg(prepared), /#12345680/);
  assert.throws(() => materializeDiagram(source), /resolve the library/);
  assert.throws(() => materializeDiagram(prepared.replace('"styleRef":"value"', '"styleRef":"missing"')), /body.styleRef/);
  assert.throws(() => materializeDiagram(prepared.replace('"strokeWidth":3', '"strokeWidth":-1')), /body.style.strokeWidth/);
});

test('renderer reports nested element locations and validates shared styling properties', () => {
  const source = JSON.stringify({ body: { kind: 'column', children: [{ kind: 'node', title: 'Item', width: -1 }] } });
  assert.throws(() => renderDiagramSvg(source), /body\.children\[0\].*width/);
  const styled = JSON.stringify({ body: { kind: 'ellipse', style: { padding: 24, dashed: true, strokeOpacity: .5 }, children: [{ kind: 'node', title: 'Item' }] } });
  assert.match(renderDiagramSvg(styled), /stroke-dasharray="6 4"/);
});

test('TOML libraries resolve consistently for both localized examples', async () => {
  const { resolveDiagramStyleLibrary } = await import('../../lib/visual-styles.mjs');
  const { materializeDiagram } = await import('../../../packages/visuals/src/index.ts');
  for (const locale of ['ru', 'en']) {
    const url = new URL('../../../src/content/main/' + locale + '/authoring/03-visuals/3-10-visual-styles.md', import.meta.url);
    const [{ source }] = extractDiagrams(await readFile(url, 'utf8'));
    const prepared = await resolveDiagramStyleLibrary(source);
    const document = JSON.parse(materializeDiagram(prepared));
    assert.equal(document.body.children[0].children[0].style.radius, 10);
    assert.equal(document.body.children[0].children[1].style.strokeWidth, 3);
    assert.equal(document.body.children[1].segments[1].style.dashed, true);
    for (const theme of ['light', 'dark']) assert.match(renderDiagramSvg(prepared, theme), /<\/svg>$/);
    assert.match(renderDiagramFigure(prepared, locale, 'styles', source), /styleLibrary/);
  }
  await assert.rejects(resolveDiagramStyleLibrary(JSON.stringify({ styleLibrary: '../book' })), /invalid style name/);
});

test('JSON and TOML diagram documents produce identical output', async () => {
  const { normalizeDiagramDocument } = await import('../../lib/diagram-formats.ts');
  const json = JSON.stringify({ title: 'Transfer', body: { kind: 'row', children: [
    { kind: 'node', id: 'a', title: 'First' }, { kind: 'node', id: 'b', title: 'Second' }
  ] }, edges: [{ from: 'a', to: 'b' }] });
  const toml = [
    'title = "Transfer"', '[body]', 'kind = "row"',
    '[[body.children]]', 'kind = "node"', 'id = "a"', 'title = "First"',
    '[[body.children]]', 'kind = "node"', 'id = "b"', 'title = "Second"',
    '[[edges]]', 'from = "a"', 'to = "b"'
  ].join('\n');
  const prepared = normalizeDiagramDocument(toml, 'toml');
  assert.deepEqual(JSON.parse(prepared), JSON.parse(json));
  for (const theme of ['light', 'dark']) assert.equal(renderDiagramSvg(prepared, theme), renderDiagramSvg(json, theme));
  assert.match(renderDiagramFigure(prepared, 'en', 'toml', toml, 'toml'), /diagram toml/);
  assert.throws(() => normalizeDiagramDocument('title = inf', 'toml'), /non-JSON value/);
  assert.throws(() => normalizeDiagramDocument('title = 2025-01-01', 'toml'), /non-JSON value/);
  assert.throws(() => normalizeDiagramDocument('title = "A"\ntitle = "B"', 'toml'));
});

test('TOML expressions use quoted directive keys and nested tables', async () => {
  const { normalizeDiagramDocument } = await import('../../lib/diagram-formats.ts');
  const { getControls, getState, applyAction } = await import('../../../packages/visuals/src/index.ts');
  const source = normalizeDiagramDocument([
    '[[controls]]', 'kind = "number"', 'id = "count"', 'label = "Count"', 'min = 0', 'max = 5', 'default = 1',
    '[[actions]]', 'id = "next"', 'label = "Next"',
    '[[actions.updates]]', 'target = "count"', 'op = "increment"', 'value = 1',
    '[body]', 'kind = "metric"', 'title = "Count"', 'code = { "$format" = "number", value = { "$var" = "count" } }'
  ].join('\n'), 'toml');
  const state = getState(getControls(source));
  assert.equal(applyAction(source, state, 'next').count, 2);
  assert.match(renderDiagramSvg(source, 'light', { count: 3 }), />3<\/text>/);
});

test('portable extraction preserves linked code and explicit diagram formats in article order', async () => {
  const { extractVisualBlocks } = await import('../../lib/visual-fences.ts');
  const tick = String.fromCharCode(96).repeat(3);
  const blocks = extractVisualBlocks([
    tick + 'cvolo visual-id=entry', '    int Value;', tick,
    tick + 'diagram toml', '[body]', 'kind = "node"', tick,
    tick + 'diagram format=json', '{"body":{"kind":"node"}}', tick
  ].join('\n'));
  assert.deepEqual(blocks.map(block => block.kind), ['code', 'diagram', 'diagram']);
  assert.equal(blocks[0].source, 'int Value;');
  assert.equal(blocks[0].id, 'entry');
  assert.equal(blocks[1].format, 'toml');
  assert.equal(blocks[2].format, 'json');
});

test('localized JSON and TOML authoring examples are equivalent', async () => {
  const { prepareDiagram } = await import('../../lib/prepare-diagram.ts');
  for (const locale of ['ru', 'en']) {
    for (const article of ['3-10-visual-styles', '3-11-visual-portability']) {
      const url = new URL('../../../src/content/main/' + locale + '/authoring/03-visuals/' + article + '.md', import.meta.url);
      const blocks = extractDiagrams(await readFile(url, 'utf8'));
      assert.equal(blocks.length, 2);
      const [json, toml] = await Promise.all(blocks.map(block => prepareDiagram(block.source, block.format)));
      for (const theme of ['light', 'dark']) assert.equal(renderDiagramSvg(json, theme), renderDiagramSvg(toml, theme));
    }
  }
});

test('portable linked code uses the shared inspection attributes and escapes text', async () => {
  const { renderLinkedCode } = await import('../../lib/linked-code.ts');
  const markup = await renderLinkedCode({
    kind: 'code', id: 'entry', language: 'text', line: 1, source: 'struct Entry\n{\n    <unsafe>&;\n}'
  });
  assert.match(markup, /data-visual-code-block="entry"/);
  assert.match(markup, /data-visual-code-line="3"/);
  assert.match(markup, /&lt;unsafe&gt;&amp;/);
  assert.doesNotMatch(markup, /<unsafe>/);
});

test('style libraries support explicit extensions and legacy extensionless TOML names', async () => {
  const { resolveDiagramStyleLibrary } = await import('../../lib/visual-styles.mjs');
  const makeSource = styleLibrary => JSON.stringify({ styleLibrary, body: { kind: 'node', styleRef: 'value' } });
  const [legacy, toml, json] = await Promise.all(['memory', 'memory.toml', 'memory.json'].map(name => resolveDiagramStyleLibrary(makeSource(name))));
  assert.equal(renderDiagramSvg(legacy), renderDiagramSvg(toml));
  assert.equal(renderDiagramSvg(toml), renderDiagramSvg(json));
});

test('TOML rejects unsafe keys and unrepresentable integers', async () => {
  const { normalizeDiagramDocument } = await import('../../lib/diagram-formats.ts');
  assert.throws(() => normalizeDiagramDocument('__proto__ = {}', 'toml'));
  assert.throws(() => normalizeDiagramDocument('width = 9007199254740993', 'toml'), /non-JSON value/);
});

test('format conversion retains nested templates, expressions and formula escapes', async () => {
  const { convertDiagramDocument, parseDiagramDocument, readDiagramFence } = await import('../../lib/diagram-formats.ts');
  const doc = { title: 'Formula', data: { values: [1, 2, 3] }, body: { kind: 'column', children: [
    { kind: 'math', latex: '\\frac{a}{b}' },
    { kind: 'metric', title: 'Sum', code: { $format: 'number', value: { $op: 'sum', args: [{ $ref: 'values' }] } } }
  ] } };
  const toml = convertDiagramDocument(JSON.stringify(doc), 'json', 'toml');
  // TOML uses null-prototype records; compare the portable document data.
  assert.deepEqual(JSON.parse(JSON.stringify(parseDiagramDocument(toml, 'toml'))), doc);
  const json = convertDiagramDocument(toml, 'toml', 'json');
  assert.deepEqual(JSON.parse(json), doc);
  assert.equal(renderDiagramSvg(json), renderDiagramSvg(JSON.stringify(doc)));
  assert.throws(() => convertDiagramDocument('{"data":{"values":[null]}}', 'json', 'toml'), /null at root.data.values/);
  const fence = String.fromCharCode(96).repeat(3);
  assert.deepEqual(readDiagramFence(fence + 'diagram toml\r\n' + toml.trimEnd() + '\r\n' + fence), { source: toml.trimEnd(), format: 'toml' });
  assert.throws(() => readDiagramFence(fence + 'javascript\nalert(1)\n' + fence), /expected a complete diagram fence/);
});

test('CVIS source viewer preserves authored source independently of runtime JSON', () => {
  const source = JSON.stringify({ body: { kind: 'node', title: 'Compiled' } });
  const authored = 'diagram "Source" { node { title = "<Original & source>"; } }';
  const figure = renderDiagramFigure(source, 'en', 'cvis', authored, 'cvis');
  assert.match(figure, /diagram cvis/);
  assert.match(figure, /&lt;Original &amp; source&gt;/);
  assert.match(figure, /Compiled/);
  assert.doesNotMatch(figure, /<Original & source>/);
  assert.match(renderDiagramFigure(source, 'en', 'json'), /diagram\n/);
});
