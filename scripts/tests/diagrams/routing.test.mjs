import test from 'node:test';
import assert from 'node:assert/strict';
import { route, paintEdge, edgeFlowPoints } from '../../../packages/visuals/src/render/edges.ts';
import { renderDiagramSvg } from '../../../packages/visuals/src/index.ts';
import { crosses, routeConflicts } from '../../../packages/visuals/src/render/routing.ts';

const canvas = { x: 0, y: 0, w: 400, h: 240 };
const item = (id, x, y, w, h, kind = 'node') => ({
  element: { kind, id }, bounds: { x, y, w, h }, lines: [], children: []
});
const edge = (from, to, extra = {}) => ({
  from, to, tone: 'owner', style: {}, arrow: true, gap: 0, ...extra
});
const segments = points => points.slice(1).map((point, index) => [points[index], point]);
const conflict = (points, previous) => segments(points).reduce((sum, [a,b]) => sum + routeConflicts(a,b,previous), 0);

test('orthogonal routing finds a multi-bend path through staggered obstacles', () => {
  const source = item('a', 20, 90, 40, 40);
  const target = item('b', 340, 90, 40, 40);
  const walls = [item('upper', 110, 4, 35, 155), item('lower', 225, 80, 35, 156)];
  const connection = edge('a','b', { fromSide: 'right', toSide: 'left' });
  const points = route(connection, [source, target, ...walls], canvas);
  assert.ok(points.length >= 6, JSON.stringify(points));
  assert.deepEqual(points[0], { x: 60, y: 110 });
  assert.deepEqual(points.at(-1), { x: 340, y: 110 });
  for (const [a, b] of segments(points)) {
    assert.ok(a.x === b.x || a.y === b.y);
    assert.ok(walls.every(({bounds}) => !crosses(a,b,bounds)));
  }
  assert.deepEqual(route(connection, [source, target, ...walls], canvas), points);
});

test('unrelated connections avoid crossings when a nearby clear corridor exists', () => {
  const a = item('a', 20, 90, 40, 40);
  const b = item('b', 340, 90, 40, 40);
  const previous = [{ edge: edge('c','d'), points: [{x: 200,y: 100},{x: 200,y: 120}] }];
  const connection = edge('a','b', { fromSide: 'right', toSide: 'left' });
  const direct = route(connection, [a,b], canvas);
  assert.ok(conflict(direct, [previous[0].points]) > 0);
  const detour = route(connection, [a,b], canvas, previous);
  assert.equal(conflict(detour, [previous[0].points]), 0);
  // Shared-source branches keep their intentional common trunk.
  assert.deepEqual(route(connection, [a,b], canvas, [{...previous[0], edge: edge('a','d')}]), direct);
});

test('a code frame and memory plot are hard obstacles, not transparent areas', () => {
  for (const kind of ['code', 'memory-layout', 'bar', 'icon']) {
    const a = item('a', 20, 90, 40, 40);
    const b = item('b', 340, 90, 40, 40);
    const obstacle = item('obstacle', 150, 70, 100, 80, kind);
    const points = route(edge('a','b'), [a,b,obstacle], canvas);
    assert.ok(points.length > 2);
    assert.ok(segments(points).every(([a,b]) => !crosses(a,b,obstacle.bounds)), kind);
  }
});

test('automatic ports can escape a blocked side without overriding explicit ports', () => {
  const a = item('a', 80, 50, 60, 60);
  const b = item('b', 260, 50, 60, 60);
  const obstacle = item('obstacle', 140, 45, 40, 70);
  const points = route(edge('a','b'), [a,b,obstacle], canvas);
  assert.notDeepEqual(points[0], { x: 140, y: 80 });
  assert.ok(segments(points).every(([a,b]) => !crosses(a,b,obstacle.bounds)));
  assert.throws(() => route(edge('a','b', { fromSide: 'right' }), [a,b,obstacle], canvas), /cannot route/);
});

test('explicit straight and cubic modes connect ports and orient arrowheads along the terminal tangent', () => {
  const a = item('a',20,20,40,40), b = item('b',300,150,40,40);
  for (const mode of ['straight','bezier']) {
    const connection = edge('a','b',{mode,fromSide:'right',toSide:'left',gap:5,label:'Link'});
    const points = route(connection,[a,b],canvas);
    assert.equal(points.length,mode === 'straight' ? 2 : 4);
    assert.ok(points[0].x > 60 && points.at(-1).x < 300);
    const svg = paintEdge(points,connection,'dark',[]);
    assert.match(svg,mode === 'bezier' ? /<path d="M [^"]+ C / : /<path d="M [^"]+ L /);
    assert.match(svg,/<polygon points="/);
    assert.match(svg,/>Link<\/text>/);
    assert.doesNotMatch(svg,/NaN|Infinity/);
    const samples = edgeFlowPoints(points,connection,[]);
    assert.deepEqual(samples[0],points[0]);
    assert.deepEqual(samples.at(-1),points.at(-1));
    if (mode === 'bezier') assert.equal(samples.length,33);
  }
});

test('rounded routes retain orthogonal clearance and fall back to clipped shafts behind annotations', () => {
  const a = item('a',20,20,40,40), b = item('b',300,150,40,40);
  const base = edge('a','b',{fromSide:'right',toSide:'left'});
  const rounded = {...base,mode:'rounded'};
  const points = route(base,[a,b],canvas);
  assert.deepEqual(route(rounded,[a,b],canvas),points);
  assert.match(paintEdge(points,rounded,'light',[]),/ Q /);
  assert.ok(edgeFlowPoints(points,rounded,[]).length > points.length);
  const annotations = [{x:70,y:30,w:10,h:20}];
  assert.match(paintEdge(points,rounded,'light',annotations),/<polyline/);
  assert.deepEqual(edgeFlowPoints(points,rounded,annotations),points);
});

test('connection modes validate after expressions and retain the default renderer', () => {
  const body = {kind:'canvas',children:[
    {kind:'node',id:'a',x:0,y:0,title:'A'},
    {kind:'node',id:'b',x:200,y:100,title:'B'}
  ]};
  const source = mode => JSON.stringify({body,edges:[{from:'a',to:'b',mode}]});
  assert.equal(renderDiagramSvg(source(undefined)),renderDiagramSvg(source('orthogonal')));
  for (const mode of ['straight','rounded','bezier']) assert.match(renderDiagramSvg(source(mode)),/<path d="M /);
  assert.throws(() => renderDiagramSvg(source('unknown')),/edge.mode/);
});
