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

const radial = (chartType, values, extra = {}) => ({ body: { kind: 'chart', id: 'share', chartType,
  slices: values.map((value,i) => ({id:'s'+i,label:'Slice '+i,value})), ...extra } });
const intervals = (chartType, entries, extra = {}) => ({ body: { kind:'chart',id:'schedule',chartType,intervals:entries,...extra } });
const entry = (id,start,end) => ({id,label:id,start,...(end === undefined ? {} : {end})});

test('radial charts preserve shares, zero entries and full-circle holes', () => {
  for (const type of ['pie','donut']) {
    const doc = radial(type,[30,0,70]);
    assert.equal(validate(doc),true,JSON.stringify(validate.errors));
    const body = materialize(doc);
    const marks = body.children.filter(child => child.kind === 'path');
    assert.deepEqual(marks.map(mark => mark.id),['share-s0','share-s2']);
    assert.match(marks[0].description,/30%/);
    assert.ok(body.children.some(child => child.text?.includes('Slice 1 · 0 (0%)')));
    for (const mark of marks) {
      assert.equal(mark.commands.at(-1).op,'Z');
      assert.ok(mark.commands.length <= 12);
      for (const command of mark.commands) {
        assert.ok(Object.entries(command).filter(([k]) => k !== 'op').every(([,v]) => Number.isFinite(v) && v >= 0));
      }
    }
    const full = materialize(radial(type,[1])).children.find(child => child.kind === 'path');
    assert.equal(full.commands.filter(command => command.op === 'C').length,type === 'pie' ? 4 : 8);
    for (const theme of ['light','dark']) {
      const svg = renderDiagramSvg(JSON.stringify(doc),theme);
      assert.doesNotMatch(svg,/NaN|Infinity|data-visual-key|<script/);
      assert.match(svg,/30%/);
    }
  }
});

test('interval charts use a common numeric scale, milestones and stable IDs', () => {
  const doc = intervals('timeline',[entry('first',0,2),entry('second',2,6),entry('milestone',6)],{xDomain:[0,8]});
  assert.equal(validate(doc),true,JSON.stringify(validate.errors));
  const body = materialize(doc);
  const [a,b,m] = body.children.filter(child => child.id?.startsWith('schedule-'));
  assert.equal(a.x + a.points[1].x,b.x);
  assert.ok(Math.abs(b.points[1].x / a.points[1].x - 2) < .001);
  assert.ok(Math.abs(b.x + b.points[1].x - (m.x + 6)) < .001);
  assert.equal(m.description,'6');
  assert.match(renderDiagramView(JSON.stringify(doc)).svg,/data-visual-key="element:schedule-milestone"/);
  assert.match(renderDiagramSvg(JSON.stringify(intervals('gantt',[entry('task',0,1)]))),/0 – 1/);
});

test('radial and interval chart validation rejects incompatible data', () => {
  for (const doc of [
    radial('pie',[0,0]),radial('donut',[-1,2]),radial('pie',[1],{holeRatio:.5}),
    radial('donut',[1],{holeRatio:.95}),radial('pie',[1],{slices:[{id:'x',label:'A',value:1},{id:'x',label:'B',value:2}]}),
    intervals('timeline',[entry('a',5,2)]),intervals('gantt',[entry('a',2)]),
    intervals('gantt',[entry('a',2,2)]),intervals('timeline',[entry('a',0,2)],{xDomain:[1,3]})
  ]) assert.throws(() => renderDiagramSvg(JSON.stringify(doc)),/Diagram/);
});

test('radial and interval marks use expression values and named styles', () => {
  const doc = radial('donut',[{$var:'amount'},10]);
  doc.controls = [{kind:'number',id:'amount',label:'Amount',min:0,max:10,default:5}];
  doc.styles = {accent:{fill:'#2563EB'}};
  doc.body.slices[0].styleRef = 'accent';
  const source = JSON.stringify(doc);
  const mark = amount => JSON.parse(materializeDiagram(source,{amount})).body.children.find(child => child.id === 'share-s0');
  assert.equal(mark(5).style.fill,'#2563EB');
  assert.notDeepEqual(mark(5).commands,mark(10).commands);
  assert.equal(mark(0),undefined);
});

test('line and area markers are independently inspectable and optional', () => {
  for (const type of ['line', 'area']) {
    const doc = chart(type, [0, 1, 2], [0, 1, 4]);
    const marks = materialize(doc).children.filter(child => child.kind === 'circle');
    assert.deepEqual(marks.map(mark => mark.id), ['sample-first-0', 'sample-first-1', 'sample-first-2']);
    assert.equal(marks[2].description, '2: 4');
    assert.match(renderDiagramView(JSON.stringify(doc)).svg, /data-visual-key="element:sample-first-2"/);
    doc.body.showPoints = false;
    assert.equal(validate(doc), true, JSON.stringify(validate.errors));
    assert.equal(materialize(doc).children.filter(child => child.kind === 'circle').length, 0);
  }
  const dense = chart('line', Array.from({ length: 25 }, (_, i) => i), Array(25).fill(1), { showPoints: true });
  assert.throws(() => renderDiagramSvg(JSON.stringify(dense)), /24 visible point markers/);
});

test('sampled functions react to scalar state and actions, with bounded finite results', async () => {
  const { evaluateExpression, applyAction, getControls, getState } = await import('../../../packages/visuals/src/index.ts');
  const op = (operator, ...args) => ({ $op: operator, args });
  const variable = id => ({ $var: id });
  const doc = chart('line', { $ref: 'samples' }, { $map: { $ref: 'samples' }, as: 'x',
    template: op('mul', variable('a'), op('pow', variable('x'), 2)) }, { yDomain: [0, 8] });
  doc.data = { samples: op('linspace', -2, 2, 61) };
  doc.controls = [{ kind: 'slider', id: 'a', label: 'a', min: 1, max: 2, step: 1, default: 1 }];
  doc.actions = [{ id: 'double', label: 'Double', updates: [{ target: 'a', op: 'set', value: 2 }] }];
  assert.equal(validate(doc), true, JSON.stringify(validate.errors));
  const source = JSON.stringify(doc);
  const state = getState(getControls(source));
  const first = JSON.parse(materializeDiagram(source, state)).body;
  const next = applyAction(source, state, 'double');
  const second = JSON.parse(materializeDiagram(source, next)).body;
  const path = body => body.children.find(child => child.id === 'sample-first');
  assert.equal(path(first).points.length, 61);
  assert.equal(path(second).points.length, 61);
  assert.ok(path(second).points[0].y < path(first).points[0].y);
  assert.equal(path(second).points[30].y, path(first).points[30].y);
  assert.equal(second.children.filter(child => child.kind === 'circle').length, 0);
  assert.deepEqual(evaluateExpression(source, state, op('linspace', -2, 2, 5)), [-2, -1, 0, 1, 2]);
  assert.equal(evaluateExpression(source, state, op('cos', 0)), 1);
  assert.equal(evaluateExpression(source, state, op('sin', 0)), 0);
  assert.equal(evaluateExpression(source, state, op('sqrt', 9)), 3);
  assert.equal(evaluateExpression(source, state, op('abs', -3)), 3);
  for (const invalid of [op('linspace', 0, 1, 65), op('linspace', 2, 1, 5), op('sqrt', -1), op('pow', 0, -1)]) {
    assert.throws(() => evaluateExpression(source, state, invalid), /Diagram/);
  }
  assert.doesNotMatch(renderDiagramSvg(source, 'light', next), /NaN|Infinity/);
});

test('smooth charts retain original samples and do not overshoot adjacent values', () => {
  for (const type of ['line', 'area']) {
    const doc = chart(type, [0, 1, 4, 10], [0, 8, 2, 6], { yDomain: [0, 10], interpolation: 'smooth' });
    assert.equal(validate(doc), true, JSON.stringify(validate.errors));
    const shape = materialize(doc).children.find(child => child.id === 'sample-first');
    const linear = materialize(chart(type, [0, 1, 4, 10], [0, 8, 2, 6], { yDomain: [0, 10] })).children.find(child => child.id === 'sample-first');
    const points = type === 'area' ? shape.points.slice(1, -1) : shape.points;
    const originals = type === 'area' ? linear.points.slice(1, -1) : linear.points;
    assert.ok(points.length > originals.length);
    assert.ok(shape.points.length <= 128);
    for (const original of originals) assert.ok(points.some(point => point.x === original.x && point.y === original.y));
    for (let i = 1; i < originals.length; i++) {
      const a = originals[i - 1], b = originals[i];
      for (const point of points.filter(point => point.x >= a.x && point.x <= b.x)) {
        assert.ok(point.y >= Math.min(a.y, b.y) - 1e-6 && point.y <= Math.max(a.y, b.y) + 1e-6);
      }
    }
    assert.equal(materialize(doc).children.filter(child => child.kind === 'circle').length, 4);
    assert.doesNotMatch(renderDiagramSvg(JSON.stringify(doc)), /NaN|Infinity/);
  }
  const dense = chart('area', Array.from({ length: 64 }, (_, i) => i), Array.from({ length: 64 }, (_, i) => Math.sin(i)), { interpolation: 'smooth' });
  assert.ok(materialize(dense).children.find(child => child.id === 'sample-first').points.length <= 128);
  for (const doc of [chart('bar', ['A', 'B'], [1, 2], { interpolation: 'smooth' }), chart('line', [1, 2], [1, 2], { interpolation: 'unknown' })]) {
    assert.equal(validate(doc), false);
    assert.throws(() => renderDiagramSvg(JSON.stringify(doc)), /interpolation/);
  }
});
