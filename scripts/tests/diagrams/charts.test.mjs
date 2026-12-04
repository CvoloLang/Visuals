import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Ajv2020 from 'ajv/dist/2020.js';
import { materializeDiagram, renderDiagramSvg, renderDiagramView } from '../../../packages/visuals/src/index.ts';

const schema = JSON.parse(await readFile(new URL('../../../packages/visuals/diagram.schema.json', import.meta.url), 'utf8'));
const validate = new Ajv2020({ strict: false }).compile(schema);
const chart = (chartType, xValues, values, extra = {}) => ({ body: { kind: 'chart', id: 'sample', chartType, xValues,
  series: [{ id: 'first', label: 'First', values }], ...extra } });
const materialize = document => JSON.parse(materializeDiagram(JSON.stringify(document))).body;

test('Cartesian charts share scales, preserve negative data and export finite geometry', () => {
  for (const type of ['line', 'area', 'bar', 'scatter']) {
    const doc = chart(type, type === 'bar' ? ['A','B','C'] : [1,2,4], [-2,0,6], { yDomain: [-4,8] });
    assert.equal(validate(doc), true, JSON.stringify(validate.errors));
    const body = materialize(doc);
    assert.equal(body.kind, 'canvas');
    const marks = body.children.filter(child => child.id?.startsWith('sample-first'));
    if (type === 'bar') {
      assert.equal(marks.length, 3);
      const [negative, zero, positive] = marks;
      assert.equal(zero.points[2].y, 0);
      assert.equal(negative.y, zero.y);
      assert.ok(positive.y < zero.y);
      assert.ok(Math.abs(positive.points[2].y / negative.points[2].y - 3) < .001);
    }
    if (type === 'line' || type === 'area') {
      const points = type === 'area' ? marks[0].points.slice(1,-1) : marks[0].points;
      assert.ok(Math.abs((points[2].x - points[1].x) / (points[1].x - points[0].x) - 2) < .001);
    }
    for (const theme of ['light','dark']) {
      const svg = renderDiagramSvg(JSON.stringify(doc),theme);
      assert.doesNotMatch(svg,/NaN|Infinity|data-visual-key|<script/);
    }
    assert.match(renderDiagramView(JSON.stringify(doc)).svg,/data-visual-key="element:sample-first/);
  }
});

test('charts reject invalid lengths, domains, kinds and nonnumeric data', () => {
  for (const doc of [
    chart('bar',[1,2],[1,2]), chart('scatter',['A'],[1]), chart('line',[2,1],[1,2]),
    chart('line',[1,2],[1]), chart('line',[1,2],[1,2],{yDomain:[0,1]}),
    chart('bar',['A','B'],[1,2],{yDomain:[1,3]}), chart('line',[1,2],['bad',2]),
    chart('bar',['A','A'],[1,2]), chart('other',[1,2],[1,2])
  ]) assert.throws(() => renderDiagramSvg(JSON.stringify(doc)), /Diagram/);
});

test('chart expressions and named styles update stable marks', () => {
  const doc = chart('bar',['A','B'],[1,{$var:'value'}],{yDomain:[0,10]});
  doc.controls = [{kind:'number',id:'value',label:'Value',min:0,max:10,default:2}];
  doc.styles = { accent: {fill:'#2563EB'} };
  doc.body.series[0].styleRef = 'accent';
  const source = JSON.stringify(doc);
  const mark = value => JSON.parse(materializeDiagram(source,{value})).body.children.find(child => child.id === 'sample-first-1');
  assert.equal(mark(2).style.fill,'#2563EB');
  assert.ok(Math.abs(mark(8).points[2].y / mark(2).points[2].y - 4) < .001);
  assert.doesNotMatch(renderDiagramSvg(JSON.stringify(chart('line',[1,2],[0,0]))),/NaN|Infinity/);
});
