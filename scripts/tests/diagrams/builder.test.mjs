import test from 'node:test';
import assert from 'node:assert/strict';
import { appendElement, editDocument, elementAt, elementTree, removeElement, setElementProperty } from '../../../src/lib/visuals/builder.ts';
import { parseDiagramDocument } from '../../lib/diagram-formats.ts';
import { renderDiagramSvg } from '../../../packages/visuals/src/index.ts';

test('builder edits literal elements without expanding authored expressions', () => {
  const document = { controls: [{ kind: 'slider', id: 'a', label: 'a', min: 1, max: 3, default: 1 }],
    body: { kind: 'column', children: [{ kind: 'metric', title: 'Value', code: { $format: 'number', value: { $var: 'a' } } }] } };
  const next = editDocument(JSON.stringify(document), 'json', doc => {
    const path = appendElement(doc, [], 'math');
    assert.deepEqual(path, [1]);
    setElementProperty(doc, path, 'latex', '\\frac{1}{2}');
    assert.throws(() => setElementProperty(doc, [0], 'code', '3'), /Computed properties/);
  });
  const parsed = JSON.parse(next);
  assert.deepEqual(parsed.controls, document.controls);
  assert.deepEqual(parsed.body.children[0], document.body.children[0]);
  assert.equal(parsed.body.children[1].latex, '\\frac{1}{2}');
  assert.match(renderDiagramSvg(next), /<line x1=/);
});

test('builder adds canvas coordinates and preserves TOML authored semantics', () => {
  const source = '[body]\nkind = "canvas"\nwidth = 400\nheight = 250\n[[body.children]]\nkind = "node"\nx = 12\ny = 12\ntitle = "First"';
  const next = editDocument(source, 'toml', doc => {
    const path = appendElement(doc, [], 'rect');
    setElementProperty(doc, path, 'x', '150');
    setElementProperty(doc, path, 'y', '60');
  });
  const doc = parseDiagramDocument(next, 'toml');
  assert.deepEqual(JSON.parse(JSON.stringify(elementAt(doc, [1]))), { kind: 'rect', width: 100, height: 60, x: 150, y: 60 });
  assert.doesNotThrow(() => renderDiagramSvg(JSON.stringify(doc)));
  assert.deepEqual(removeElement(doc, [1]), []);
  assert.throws(() => removeElement(doc, [0]), /at least one child/);
});

test('builder treats generated subtrees as opaque and does not delete them', () => {
  const generated = { $map: [1,2], as: 'value', template: { kind: 'node', title: 'Generated' } };
  const doc = { body: { kind: 'column', children: generated } };
  assert.equal(elementTree(doc).length, 2);
  assert.equal(elementTree(doc)[1].opaque, true);
  assert.equal(elementAt(doc, [-1]), undefined);
  assert.throws(() => appendElement(doc, [], 'node'), /literal children/);
  assert.deepEqual(doc.body.children, generated);
});
