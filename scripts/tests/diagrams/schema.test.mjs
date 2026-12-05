import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import { extractVisualBlocks } from '../../lib/visual-fences.ts';
import { parseDiagramDocument } from '../../lib/diagram-formats.ts';
import { prepareDiagram } from '../../lib/prepare-diagram.ts';
import { renderDiagramFigure, renderDiagramSvg } from '../../../packages/visuals/src/index.ts';

const schema = JSON.parse(await readFile(new URL('../../../packages/visuals/diagram.schema.json', import.meta.url), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false, strictSchema: true });
const validate = ajv.compile(schema);
const node = { kind: 'node', title: 'Value' };

function assertSchema(document, expected, context) {
  const valid = validate(document);
  assert.equal(valid, expected, context + ': ' + ajv.errorsText(validate.errors, { separator: '\n' }));
}

async function* markdownFiles(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory);
    if (entry.isDirectory()) yield* markdownFiles(url);
    else if (entry.name.endsWith('.md')) yield url;
  }
}

test('all authored diagram fences match the schema and runtime in both locales', async () => {
  let count = 0;
  const failures = [];
  for await (const file of markdownFiles(new URL('../../../src/content/', import.meta.url))) {
    for (const block of extractVisualBlocks(await readFile(file, 'utf8'))) {
      if (block.kind !== 'diagram') continue;
      const location = file.pathname + ':' + block.line;
      try {
        const document = parseDiagramDocument(block.source, block.format);
        assertSchema(document, true, location);
        const source = await prepareDiagram(block.source, block.format);
        renderDiagramFigure(source, file.pathname.includes('/ru/') ? 'ru' : 'en', 'schema-' + count);
        count++;
      } catch (error) {
        failures.push(location + '\n' + error.message);
      }
    }
  }
  assert.equal(failures.length, 0, failures.join('\n\n'));
  assert.ok(count > 40, 'expected the actual authoring corpus');
});

const control = (kind, properties) => ({ body: node, controls: [{ kind, id: 'value', label: 'Value', ...properties }] });
const action = updates => ({ ...control('number', { min: 0, max: 10, default: 1 }), actions: [{ id: 'change', label: 'Change', updates }] });
const cases = [
  ['twelve-column authored grid', { body: { kind: 'grid', columns: 12, children: [node] } }, true],
  ['grid column overflow', { body: { kind: 'grid', columns: 13, children: [node] } }, false],
  ['empty group', { body: { kind: 'group', children: [] } }, false],
  ['missing icon', { body: { kind: 'icon' } }, false],
  ['boolean table cell', { body: { kind: 'table', rows: [[true]], widths: [80] } }, false],
  ['reserved control id', { body: node, controls: [{ kind: 'toggle', id: 'constructor', label: 'Value', default: false }] }, false],
  ['empty options', control('tabs', { options: [], default: 'a' }), false],
  ['bit count overflow', control('bits', { count: 17 }), false],
  ['bit block size', control('bits', { blockBytes: 16 }), false],
  ['nonrectangular cell value', control('matrix', { default: [[1.5]] }), false],
  ['array row bound', control('array', { default: [[1], [2]] }), false],
  ['matrix column bound', control('matrix', { maxColumns: 33, default: [[1]] }), false],
  ['empty updates', action([]), false],
  ['set without value', action([{ target: 'value', op: 'set' }]), false],
  ['reset with value', action([{ target: 'value', op: 'reset', value: 2 }]), false],
  ['valid numeric control and action', action([{ target: 'value', op: 'increment' }]), true],
  ['conflicting section children', { body: { kind: 'section', title: 'Section', children: [], rows: [] } }, false],
  ['dynamic kind and title', { body: { kind: { $if: true, then: 'node', else: 'text' }, title: { $concat: ['A', 1] } } }, true],
  ['space with identity', { body: { kind: 'space', id: 'space' } }, false],
  ['missing code text', { body: { kind: 'code' } }, false],
  ['invalid code language', { body: { kind: 'code', code: 'x', language: 'a b' } }, false],
  ['invalid code token color', { body: { kind: 'code', code: 'x', codeTokens: [[{ text: 'x', light: '#abc' }]] } }, false],
  ['non-node memory cell', { body: { kind: 'cells', children: [{ kind: 'text', text: 'Value' }] } }, false],
  ['tree node without identity', { body: { kind: 'tree', root: { node } } }, false],
  ['legend with unsupported width', { body: { kind: 'legend', width: 120, items: [{ label: 'Value' }] } }, false],
  ['operation arity', { body: { ...node, title: { $op: 'add', args: [1] } } }, false],
  ['hex color with trailing newline', { body: { ...node, style: { color: '#abc\n' } } }, false],
  ['empty inspector property', { body: { ...node, inspector: { properties: [{ label: 'Value' }] } } }, false],
  ['vertical memory', { body: { kind: 'memory-layout', orientation: 'vertical', segments: [{ bytes: 1 }] } }, true],
  ['vertical bar', { body: { kind: 'bar', orientation: 'vertical', value: 1, max: 2 } }, true],
  ['invalid orientation', { body: { kind: 'bar', orientation: 'diagonal', value: 1, max: 2 } }, false],
  ['orientation on ordinary node', { body: { ...node, orientation: 'vertical' } }, false],
  ['unknown style property', { body: { ...node, style: { unsupported: 1 } } }, false]
];

for (const [name, document, valid] of cases) {
  test('static schema/runtime parity: ' + name, () => {
    assertSchema(document, valid, name);
    const render = () => renderDiagramFigure(JSON.stringify(document), 'en', 'parity');
    if (valid) assert.match(render(), /book-diagram/);
    else assert.throws(render, /Diagram/);
  });
}

test('runtime still validates state-dependent constraints beyond the authoring schema', () => {
  const documents = [
    { body: { kind: 'node', title: { $var: 'missing' } } },
    control('number', { min: 0, max: 2, default: 3 }),
    control('matrix', { default: [[1], [2, 3]] }),
    { body: node, edges: [{ from: 'missing', to: 'alsoMissing' }] }
  ];
  for (const document of documents) {
    assertSchema(document, true, 'structurally valid document');
    assert.throws(() => renderDiagramSvg(JSON.stringify(document)), /Diagram/);
  }
});

test('semantic motion schema accepts literal and conditional effects', () => {
  const body = { kind: 'row', children: [
    { ...node, id: 'a' }, { ...node, id: 'b' }
  ] };
  const flow = { kind: 'flow', from: 'a', to: 'b' };
  const document = { body, edges: [{ from: 'a', to: 'b' }], motion: [flow] };
  assertSchema(document, true, 'flow');
  assertSchema({ ...document, motion: { $if: true, then: [flow], else: [] } }, true, 'conditional motion');
  for (const motion of [
    [{ ...flow, kind: 'unknown' }], [{ kind: 'flow', from: 'a' }],
    [{ ...flow, to: 'invalid id' }], [{ ...flow, duration: 100 }],
    Array.from({ length: 9 }, () => flow)
  ]) {
    const invalid = { ...document, motion };
    assertSchema(invalid, false, 'invalid motion');
    assert.throws(() => renderDiagramSvg(JSON.stringify(invalid)), /Diagram: motion/);
  }
  for (const motion of [
    [{ ...flow, to: 'missing' }], [{ ...flow, to: 'a' }],
    [{ ...flow, kind: 'move' }], [{ ...flow, kind: 'copy', from: 'missing' }],
    [flow, flow], [{ ...flow, kind: 'swap' }, { ...flow, kind: 'reveal' }]
  ]) {
    const invalid = { ...document, motion };
    assertSchema(invalid, true, 'runtime-only motion relationship');
    assert.throws(() => renderDiagramSvg(JSON.stringify(invalid)), /Diagram: motion/);
  }
});

test('keyed action nodes expose only validated, enabled state actions', () => {
  const document = {
    ...action([{ target: 'value', op: 'increment' }]),
    body: { ...node, id: 'cell', action: 'change', pressed: false }
  };
  document.actions[0].toolbar = false;
  const render = value => renderDiagramFigure(JSON.stringify(value), 'en', 'action-node');
  assertSchema(document, true, 'keyed action');
  assert.match(render(document), /data-visual-action="change"[^>]*aria-disabled="false"[^>]*aria-pressed="false"/);
  assert.doesNotMatch(render(document), /<button[^>]*data-diagram-action="change"/);
  const disabled = { ...document, actions: [{ ...document.actions[0], enabledWhen: false }] };
  assert.match(render(disabled), /data-visual-action="change"[^>]*tabindex="-1"[^>]*aria-disabled="true"/);
  for (const body of [
    { ...node, action: 'change' },
    { ...node, id: 'cell', pressed: true },
    { ...document.body, pressed: 'true' },
    { ...document.body, description: 'Conflicting inspection' },
    { ...document.body, kind: 'text' }
  ]) {
    const invalid = { ...document, body };
    assertSchema(invalid, false, 'invalid action node');
    assert.throws(() => render(invalid), /Diagram/);
  }
  const unknown = { ...document, body: { ...document.body, action: 'missing' } };
  assertSchema(unknown, true, 'reference validated by runtime');
  assert.throws(() => render(unknown), /unknown node action/);
  assert.doesNotMatch(renderDiagramSvg(JSON.stringify(document)), /data-visual-action|aria-pressed/);
});

test('numeric playback is bounded and only supported by sliders', () => {
  const base = control('slider', { min: 0, max: 60, step: .001, default: 0, playbackRate: 1 });
  assertSchema(base, true, 'time slider');
  assert.match(renderDiagramFigure(JSON.stringify(base), 'en', 'clock'), /data-range-playback="value" data-rate="1"/);
  assert.doesNotMatch(renderDiagramSvg(JSON.stringify(base)), /data-range-playback/);
  for (const [kind, playbackRate] of [['slider',0],['slider',1001],['slider','1'],['number',1]]) {
    const invalid = control(kind, { min: 0, max: 60, step: .001, default: 0, playbackRate });
    assertSchema(invalid, false, 'invalid playback rate');
    assert.throws(() => renderDiagramFigure(JSON.stringify(invalid), 'en', 'invalid-clock'), /Diagram/);
  }
});

test('math schema allows literal and computed formulas only on math elements', () => {
  for (const latex of ['\\frac{1}{2}', { $concat: ['x^', { $var: 'value' }] }]) {
    const doc = { ...control('number', { min: 1, max: 3, default: 2 }), body: { kind: 'math', latex } };
    assertSchema(doc, true, 'formula');
    assert.match(renderDiagramSvg(JSON.stringify(doc)), /role="img"/);
  }
  for (const body of [{ kind: 'math' }, { kind: 'math', latex: '' }, { kind: 'math', latex: 'x', text: 'ordinary text' }, { kind: 'node', latex: 'x' }]) {
    assertSchema({ body }, false, 'invalid formula');
    assert.throws(() => renderDiagramSvg(JSON.stringify({ body })), /Diagram/);
  }
});


test('field expression schema requires two operands and accepts nested records', () => {
  const document = { body: { kind: 'node', title: { $op: 'field', args: [{ label: 'Value' }, 'label'] } } };
  assertSchema(document, true, 'field expression');
  assert.match(renderDiagramSvg(JSON.stringify(document)), /Value/);
  for (const args of [[], [{ label: 'Value' }], [{ label: 'Value' }, 'label', 1]]) {
    assertSchema({ body: { kind: 'node', title: { $op: 'field', args } } }, false, 'field arity');
  }
});


test('collection transformation schema validates required fields and operation arity', () => {
  const expression = {$filter:[1,2],as:'item',template:{$op:'gt',args:[{$var:'item'},1]}};
  const document = {body:{kind:'node',title:{$concat:[{$op:'length',args:[expression]}]}}};
  assertSchema(document,true,'filter');
  assert.match(renderDiagramSvg(JSON.stringify(document)),/>1<\/text>/);
  for (const invalid of [{$filter:[1],as:'item'},{$op:'reverse',args:[]},{$op:'swap',args:[[1],0]}]) {
    assertSchema({body:{kind:'node',title:{$concat:[invalid]}}},false,'invalid collection expression');
  }
});
