import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import { renderDiagramSvg, renderDiagramView, renderDiagramFigure } from '../../../packages/visuals/src/index.ts';
import { parse } from '../../../packages/visuals/src/render/parse.ts';
import { measure } from '../../../packages/visuals/src/render/layout.ts';

const schema = JSON.parse(await readFile(new URL('../../../packages/visuals/diagram.schema.json', import.meta.url), 'utf8'));
const validate = new Ajv2020({ strict: false }).compile(schema);
const rect = { kind: 'rect', id: 'box', x: 10, y: 12, width: 80, height: 40 };
const circle = { kind: 'circle', id: 'dot', x: 70, y: 25, width: 30 };
const document = { body: { kind: 'canvas', children: [rect, circle] } };

test('canvas preserves local positions, overlap order and exact primitive geometry', () => {
  assert.equal(validate(document), true, JSON.stringify(validate.errors));
  const source = JSON.stringify(document);
  const layout = measure(parse(source).body);
  assert.deepEqual(layout.bounds, { x: 0, y: 0, w: 100, h: 55 });
  assert.deepEqual(layout.children.map(child => child.bounds), [{ x: 10, y: 12, w: 80, h: 40 }, { x: 70, y: 25, w: 30, h: 30 }]);
  const svg = renderDiagramView(source).svg;
  assert.ok(svg.indexOf('element:box') < svg.indexOf('element:dot'));
  assert.match(svg, /<ellipse[^>]*rx="15" ry="15"/);
  for (const theme of ['light', 'dark']) {
    const portable = renderDiagramSvg(source, theme);
    assert.doesNotMatch(portable, /data-visual-key|var\(--/);
  }
});

test('nested canvas composes with existing layouts and dynamic position expressions', () => {
  const source = JSON.stringify({ controls: [{kind:'number',id:'position',label:'Position',min:0,max:100,default:15}],
    body: { kind:'column', children:[{kind:'node',title:'Header'}, {kind:'canvas',children:[
      { ...circle, x: { $var:'position' }, description:'Marker' },
      { kind:'row', x:100,y:10,children:[{kind:'node',title:'A'},{kind:'node',title:'B'}] }
    ]}] } });
  const first = renderDiagramView(source, { position: 15 }).svg;
  const second = renderDiagramView(source, { position: 35 }).svg;
  const center = svg => Number(svg.match(/data-visual-key="element:dot"[^>]*>.*?<ellipse cx="([^"]+)"/)[1]);
  assert.equal(center(second) - center(first), 20);
  assert.match(first, /data-visual-inspect/);
  assert.match(renderDiagramFigure(source, 'en', 'canvas'), /data-diagram-control="position"/);
});

test('canvas rejects malformed placement and shape geometry', () => {
  for (const body of [
    { ...rect },
    { kind:'canvas',children:[{...rect,x:-1}] },
    { kind:'canvas',children:[{...rect,y:undefined}] },
    { kind:'canvas',children:[{...circle,height:30}] },
    { kind:'canvas',children:[{...rect,height:0}] },
    { kind:'canvas',children:[{...rect,text:'unsupported'}] },
    { kind:'canvas',children:[{kind:'rect',x:0,y:0,width:20,height:20,children:[circle]}] }
  ]) assert.throws(() => renderDiagramSvg(JSON.stringify({ body })), /Diagram/);
});
