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

test('vectors reserve finite geometry and export typed commands in both themes', () => {
  const shapes = [
    {kind:'line',x:0,y:0,points:[{x:0,y:0},{x:80,y:0}]},
    {kind:'polyline',x:10,y:10,points:[{x:0,y:0},{x:10,y:20},{x:50,y:0}]},
    {kind:'polygon',x:20,y:40,points:[{x:0,y:0},{x:40,y:0},{x:20,y:40}]},
    {kind:'path',id:'curve',x:40,y:20,commands:[{op:'M',x:0,y:0},{op:'Q',x1:20,y1:60,x:40,y:40},{op:'C',x1:50,y1:20,x2:80,y2:0,x:100,y:30}]},
    {kind:'arc',x:120,y:60,width:80,startAngle:0,sweepAngle:-360}
  ];
  const doc = {body:{kind:'canvas',children:shapes}};
  assert.equal(validate(doc), true, JSON.stringify(validate.errors));
  const source = JSON.stringify(doc);
  const layout = measure(parse(source).body);
  assert.deepEqual(layout.children.map(child => [child.bounds.w, child.bounds.h]), [[80,1],[50,20],[40,40],[100,60],[80,80]]);
  for (const theme of ['light','dark']) {
    const svg = renderDiagramSvg(source,theme);
    assert.equal([...svg.matchAll(/<path data-vector-shape=/g)].length,5);
    assert.equal([...svg.matchAll(/ A 40 40 0 0 0 /g)].length,2);
    assert.match(svg,/ Q [\d.]+ [\d.]+ [\d.]+ [\d.]+ C /);
    assert.match(svg,/ Z" fill="/);
    assert.doesNotMatch(svg,/NaN|Infinity|<script|data-visual-key/);
  }
});

test('vector inputs reject raw markup, invalid commands, excess coordinates and wrong shape properties', () => {
  const cases = [
    {kind:'line',points:[{x:0,y:0}]},
    {kind:'line',points:[{x:0,y:0},{x:1201,y:1}]},
    {kind:'polygon',points:[{x:0,y:0},{x:10,y:10}]},
    {kind:'path',commands:'M0 0 L50 50'},
    {kind:'path',commands:[{op:'M',x:0,y:0},{op:'L',x:1,y:2,onload:'alert(1)'}]},
    {kind:'path',commands:[{op:'M',x:0,y:0},{op:'C',x:1,y:2,x1:3,y1:4}]},
    {kind:'arc',width:80,startAngle:0,sweepAngle:0},
    {kind:'arc',width:80,startAngle:0,sweepAngle:361},
    {kind:'node',title:'A',points:[]},
    {kind:'line',width:80,points:[{x:0,y:0},{x:80,y:0}]}
  ];
  for (const body of cases) {
    const doc = {body};
    assert.equal(validate(doc),false,JSON.stringify(doc));
    assert.throws(() => renderDiagramSvg(JSON.stringify(doc)),/Diagram/);
  }
  for (const commands of [
    [{op:'L',x:1,y:1},{op:'L',x:2,y:2}],
    [{op:'M',x:0,y:0},{op:'Z'}],
    [{op:'M',x:0,y:0},{op:'L',x:10,y:10},{op:'M',x:20,y:20}]
  ]) assert.throws(() => renderDiagramSvg(JSON.stringify({body:{kind:'path',commands}})),/Diagram/);
});

test('vector coordinates resolve expressions and keyed shapes can invoke actions', () => {
  const source = JSON.stringify({
    controls:[{kind:'number',id:'position',label:'Position',min:0,max:80,default:20}],
    actions:[{id:'next',label:'Next',updates:[{target:'position',op:'increment'}]}],
    body:{kind:'canvas',width:200,height:120,children:[
      {kind:'path',x:0,y:0,id:'curve',title:'Next',action:'next',commands:[
        {op:'M',x:0,y:0},{op:'Q',x1:40,y1:20,x:{$var:'position'},y:80}]}
    ]}
  });
  const a = renderDiagramView(source,{position:20}).svg;
  const b = renderDiagramView(source,{position:40}).svg;
  assert.match(a,/data-visual-action="next"/);
  assert.notEqual(a.match(/<path data-vector-shape="" d="([^"]+)"/)[1],b.match(/<path data-vector-shape="" d="([^"]+)"/)[1]);
  assert.doesNotMatch(renderDiagramSvg(source),/data-visual-action/);
});
