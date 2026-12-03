import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderDiagramSvg, renderDiagramFigure, renderDiagramView } from '../../../packages/visuals/src/index.ts';
import { extractDiagrams } from '../../export-diagrams.mjs';

test('legend and tree components use the ordinary layout and edge renderer', async () => {
  const { materializeDiagram } = await import('../../../packages/visuals/src/index.ts');
  const leaf = (id, title) => ({ node: { kind: 'node', id, title } });
  const source = JSON.stringify({
    body: { kind: 'column', children: [
      { kind: 'tree', root: { ...leaf('root', 'Expression'), children: [leaf('left', 'Left'), leaf('right', 'Right')] } },
      { kind: 'legend', items: [{ label: 'Value', tone: 'read' }, { label: 'Valid', icon: 'check', tone: 'success' }] }
    ] }
  });
  const result = JSON.parse(materializeDiagram(source));
  assert.equal(result.edges.length, 2);
  assert.equal(result.edges[0].from, 'root');
  assert.equal(result.edges[0].to, 'left');
  assert.match(renderDiagramSvg(source), /Expression/);
  assert.match(renderDiagramSvg(source), /M5 12l4 4L19 6/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'icon', icon: '<svg>' } })), /icon/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'tree', root: { ...leaf('same', 'A'), children: [leaf('same', 'B')] } } })), /duplicate tree/);
});

test('code blocks preserve whitespace and safely render prepared dual-theme tokens', async () => {
  const { prepareCodeHighlights } = await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({ body: { kind: 'code', language: 'cvolo', code: 'int X;\n    X;', highlightLines: [2] } });
  const prepared = await prepareCodeHighlights(source, async code => code.split('\n').map(line => [
    { text: line, light: '#112233', dark: '#AABBCC' }
  ]));
  assert.match(renderDiagramSvg(prepared, 'light'), /fill="#112233"/);
  assert.match(renderDiagramSvg(prepared, 'dark'), /fill="#AABBCC"/);
  assert.match(renderDiagramSvg(prepared, 'dark'), /xml:space="preserve">.*    X;/);
  assert.match(renderDiagramFigure(prepared, 'en', 'code', source), /--book-token-dark:#AABBCC/);
  assert.doesNotMatch(renderDiagramSvg(prepared, 'light'), /--book-token-dark/);
  const unsafe = JSON.stringify({ body: { kind: 'code', code: '<script>' } });
  assert.match(renderDiagramSvg(unsafe), /&lt;script&gt;/);
  assert.throws(() => renderDiagramSvg(prepared.replace('#112233', 'url(evil)')), /hex color/);
  assert.throws(() => renderDiagramSvg(prepared.replace('"text":"int X;"', '"text":"different"')), /source exactly/);
});

for (const locale of ['ru', 'en']) {
  test('component examples render in both themes (' + locale + ')', async () => {
    const { getVariants, getControls, getState, applyAction, prepareCodeHighlights } = await import('../../../packages/visuals/src/index.ts');
    const url = new URL('../../../src/content/main/' + locale + '/authoring/03-visuals/3-8-visual-components.md', import.meta.url);
    const diagrams = extractDiagrams(await readFile(url, 'utf8'));
    assert.equal(diagrams.length, 6);
    for (const { source } of diagrams) {
      const prepared = await prepareCodeHighlights(source, async code =>
        code.split('\n').map(line => line ? [{ text: line, light: '#112233', dark: '#AABBCC' }] : []));
      for (const state of getVariants(prepared)) {
        for (const theme of ['light', 'dark']) assert.match(renderDiagramSvg(prepared, theme, state), /<\/svg>$/);
      }
      assert.match(renderDiagramFigure(prepared, locale, 'components', source), /book-diagram/);
    }
    const queue = diagrams[0].source;
    const state = getState(getControls(queue));
    assert.deepEqual(applyAction(queue, state, 'dequeue').queue, [20, 30]);
    assert.deepEqual(applyAction(queue, state, 'enqueue').queue, [10, 20, 30, 40]);
  });
}

test('step playback is optional and validates interval bounds', async () => {
  const { getControls, getVariants } = await import('../../../packages/visuals/src/index.ts');
  const document = { controls: [{ kind: 'steps', id: 'step', label: 'Step', options: [{ label: 'First', value: 0 }, { label: 'Last', value: 1 }], default: 0, playback: { interval: 800 } }], body: { kind: 'node', title: 'Step' } };
  const source = JSON.stringify(document);
  assert.equal(getControls(source)[0].playback.interval, 800);
  assert.equal(getVariants(source).length, 2);
  assert.match(renderDiagramFigure(source, 'en', 'steps'), /data-step-playback data-interval="800"/);
  assert.doesNotMatch(renderDiagramSvg(source), /data-step-playback/);
  document.controls[0].playback.interval = 10;
  assert.throws(() => getControls(JSON.stringify(document)), /playback interval/);
});

test('inspector metadata validates nested properties, source ranges and safe links', () => {
  const document = { body: { kind: 'node', id: 'field', title: 'Field',
    inspector: { properties: [{ label: 'Type', value: 'int', children: [{ label: 'Size', value: 4 }] }],
      source: { block: 'entry', from: 3 }, links: [{ label: 'Docs', href: '#layout' }] } } };
  const source = JSON.stringify(document);
  assert.match(renderDiagramFigure(source, 'en', 'inspect'), /data-visual-details=/);
  assert.doesNotMatch(renderDiagramSvg(source), /data-visual-details/);
  document.body.inspector.links[0].href = 'javascript:alert(1)';
  assert.throws(() => renderDiagramSvg(JSON.stringify(document)), /unsafe inspector link/);
});

test('embedded edges have stable keys while exported edges remain plain SVG', async () => {
  const { renderDiagramView } = await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({ body: { kind: 'column', children: [
    { kind: 'node', id: 'a', title: 'A' }, { kind: 'node', id: 'b', title: 'B' }
  ] }, edges: [{ from: 'a', to: 'b' }] });
  assert.match(renderDiagramView(source).svg, /data-visual-edge="a:b:0"/);
  assert.doesNotMatch(renderDiagramSvg(source), /data-visual-edge/);
});

for (const locale of ['ru', 'en']) {
  test('interaction examples render all finite states (' + locale + ')', async () => {
    const { getVariants } = await import('../../../packages/visuals/src/index.ts');
    const url = new URL('../../../src/content/main/' + locale + '/authoring/03-visuals/3-9-visual-interactions.md', import.meta.url);
    const diagrams = extractDiagrams(await readFile(url, 'utf8'));
    assert.equal(diagrams.length, 3);
    for (const { source } of diagrams) {
      for (const state of getVariants(source)) {
        for (const theme of ['light', 'dark']) assert.match(renderDiagramSvg(source, theme, state), /<\/svg>$/);
      }
      assert.match(renderDiagramFigure(source, locale, 'interaction'), /book-diagram/);
    }
  });
}

test('architecture recipes lower to equal-size cells and routed sections', async () => {
  const { materializeDiagram } = await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({
    styles: { card: { radius: 7 }, selected: { strokeWidth: 2 } },
    body: { kind: 'stackFlow', children: [
      { kind: 'section', id: 'libraries', title: 'Libraries', subtitle: 'User types',
        children: [{ kind: 'cardRow', styleRef: 'card', items: ['List<T>', { label: 'Dictionary<K,V>', styleRef: 'selected' }, 'Pool<T>'] }] },
      { kind: 'section', id: 'storage', title: 'Storage' },
      { kind: 'section', title: 'Lifetime', children: [{ kind: 'chipGrid', columns: 3, items: ['Initialize', 'Move', 'Replace', 'Destroy', 'Borrow', 'IsLive'] }] }
    ] }
  });
  const document = JSON.parse(materializeDiagram(source));
  assert.equal(document.body.kind, 'column');
  assert.equal(document.body.children[0].children[1].kind, 'grid');
  assert.equal(document.body.children[0].children[1].children[1].style.radius, 7);
  assert.equal(document.body.children[0].children[1].children[1].style.strokeWidth, 2);
  assert.equal(document.edges.length, 2);
  assert.deepEqual([document.edges[0].from, document.edges[0].to], ['libraries', 'storage']);
  for (const theme of ['light', 'dark']) {
    const svg = renderDiagramSvg(source, theme);
    assert.equal([...svg.matchAll(/<polygon /g)].length, 2);
    assert.match(svg, /List&lt;T&gt;/);
    const rectangles = [...svg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)].map(match => match.slice(1).map(Number));
    const sections = rectangles.filter(rect => rect[2] >= 760 && rect[2] < rectangles[0][2]);
    assert.equal(sections.length, 3);
    assert.equal(new Set(sections.map(rect => rect[2])).size, 1);
    const cards = rectangles.filter(rect => rect[2] > 100 && rect[2] < 300);
    assert.equal(cards.length, 9);
    assert.equal(new Set(cards.slice(0, 3).map(rect => rect[2])).size, 1);
    assert.equal(new Set(cards.slice(3).map(rect => rect[2])).size, 1);
    assert.equal(new Set(cards.slice(3).map(rect => rect[3])).size, 1);
  }
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'chipGrid', columns: 0, items: ['A'] } })), /columns/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'stackFlow', children: [{ kind: 'node', title: 'A' }] } })), /only sections/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'section', title: 'A', children: [], rows: [] } })), /either rows or children/);
});

test('architecture recipes support both root shorthand and the composable body form', () => {
  const sections = [
    { title: 'Libraries', rows: [{ kind: 'cardRow', items: ['List', 'Queue'] }] },
    { title: 'Storage' }
  ];
  const short = JSON.stringify({ layout: 'stackFlow', sections });
  const body = JSON.stringify({ body: { kind: 'stackFlow', children: sections.map(section => ({ kind: 'section', ...section })) } });
  assert.equal(renderDiagramSvg(short), renderDiagramSvg(body));
});

for (const locale of ['en', 'ru']) {
  test('layout recipe examples render and match across JSON and TOML (' + locale + ')', async () => {
    const { prepareDiagram } = await import('../../lib/prepare-diagram.ts');
    const url = new URL('../../../src/content/main/' + locale + '/authoring/03-visuals/3-13-layout-recipes.md', import.meta.url);
    const blocks = extractDiagrams(await readFile(url, 'utf8'));
    assert.equal(blocks.length, 4);
    const prepared = await Promise.all(blocks.map(block => prepareDiagram(block.source, block.format)));
    for (const theme of ['light', 'dark']) {
      assert.equal(renderDiagramSvg(prepared[0], theme), renderDiagramSvg(prepared[1], theme));
      for (const source of prepared) assert.match(renderDiagramSvg(source, theme), /<\/svg>$/);
    }
    for (const [index, source] of prepared.entries()) {
      assert.match(renderDiagramFigure(source, locale, 'recipe-' + index, blocks[index].source, blocks[index].format), /book-diagram/);
    }
  });
}
