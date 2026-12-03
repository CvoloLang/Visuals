import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extractVisualBlocks } from '../../lib/visual-fences.ts';
import { applyAction, evaluateExpression, getActions, getControls, getState, getVariants, isActionEnabled, renderDiagramSvg, renderDiagramView } from '../../../packages/visuals/src/index.ts';

async function examples(locale) {
  const url = new URL('../../../src/content/main/' + locale + '/authoring/03-visuals/3-14-algorithm-traces.md', import.meta.url);
  const blocks = extractVisualBlocks(await readFile(url, 'utf8')).filter(block => block.kind === 'diagram');
  assert.equal(blocks.length, 4);
  return blocks.map(block => block.source);
}

function enabled(source, state, id) {
  return isActionEnabled(source, state, getActions(source).find(action => action.id === id));
}

function render(source, state) {
  for (const theme of ['light', 'dark']) assert.match(renderDiagramSvg(source, theme, state), /<\/svg>$/);
}

for (const locale of ['en', 'ru']) {
  test('ring buffer wraps and distinguishes empty and full (' + locale + ')', async () => {
    const [source] = await examples(locale);
    const controls = getControls(source);
    let state = getState(controls);
    const queue = [10, 20, 30];
    const capacity = 6;
    const check = () => {
      assert.equal(state.count, queue.length);
      assert.equal(state.slots.length, capacity);
      assert.deepEqual(Array.from({ length: capacity }, (_, index) => state.slots[(state.head + index) % capacity]),
        [...queue, ...Array(capacity - queue.length).fill(-1)]);
      assert.equal(evaluateExpression(source, state, { $ref: 'tail' }), (state.head + queue.length) % capacity);
      assert.equal(enabled(source, state, 'enqueue'), queue.length < capacity);
      assert.equal(enabled(source, state, 'dequeue'), queue.length > 0);
      render(source, state);
    };
    check();
    for (let cycle = 0; cycle < 3; cycle++) {
      while (queue.length < capacity) {
        const value = cycle * 10 + queue.length;
        state = getState(controls, { ...state, value });
        state = applyAction(source, state, 'enqueue');
        queue.push(value);
        check();
      }
      assert.throws(() => applyAction(source, state, 'enqueue'), /disabled/);
      for (let i = 0; i < 4; i++) {
        state = applyAction(source, state, 'dequeue');
        queue.shift();
        check();
      }
    }
    while (queue.length) {
      state = applyAction(source, state, 'dequeue');
      queue.shift();
      check();
    }
    assert.throws(() => applyAction(source, state, 'dequeue'), /disabled/);
    assert.deepEqual(applyAction(source, state, 'reset'), getState(controls));
  });

  test('hash table probes in order, wraps, rejects duplicates and stops when full (' + locale + ')', async () => {
    const [, source] = await examples(locale);
    const controls = getControls(source);
    let state = getState(controls);
    const check = key => {
      state = getState(controls, { ...state, key });
      const probes = Array.from({ length: 5 }, (_, i) => (key + i) % 5);
      const index = probes.findIndex(i => state.table[i] === -1 || state.table[i] === key);
      const result = index < 0 ? -1 : probes[index];
      const found = result >= 0 && state.table[result] === key;
      assert.equal(evaluateExpression(source, state, { $ref: 'result' }), result);
      assert.equal(evaluateExpression(source, state, { $ref: 'probes' }), index < 0 ? 5 : index + 1);
      assert.equal(evaluateExpression(source, state, { $ref: 'found' }), found);
      assert.equal(enabled(source, state, 'insert'), result >= 0 && !found);
      render(source, state);
      return result;
    };
    assert.equal(check(10), 2);
    state = applyAction(source, state, 'insert');
    assert.deepEqual(state.table, [0,5,10,-1,-1]);
    assert.equal(check(10), 2);
    assert.throws(() => applyAction(source, state, 'insert'), /disabled/);
    assert.equal(check(4), 4);
    state = applyAction(source, state, 'insert');
    assert.equal(check(9), 3);
    state = applyAction(source, state, 'insert');
    assert.deepEqual(state.table, [0,5,10,9,4]);
    for (const key of [0,5,10,9,4,15,99]) check(key);
    assert.equal(check(99), -1);
    assert.throws(() => applyAction(source, state, 'insert'), /disabled/);
    assert.deepEqual(applyAction(source, state, 'reset'), getState(controls));
  });

  test('call stack retains suspended frames and BFS visits each vertex once (' + locale + ')', async () => {
    const [, , stack, graph] = await examples(locale);
    const frames = [['main'], ['process','main'], ['read','process','main'], ['process','main'], ['main']];
    const variants = getVariants(stack);
    assert.equal(variants.length, frames.length);
    for (const [index, state] of variants.entries()) {
      render(stack, state);
      const svg = renderDiagramView(stack, state).svg;
      const ids = [...svg.matchAll(/data-visual-key="element:(main|process|read)"/g)].map(match => match[1]);
      assert.deepEqual(ids, frames[index]);
    }
    const queue = ['A'];
    const discovered = new Set(queue);
    const visited = [];
    const neighbors = { A:['B','C'], B:['D'], C:['E'], D:['F'], E:['F'], F:[] };
    const graphStates = getVariants(graph);
    assert.equal(graphStates.length, 7);
    for (const state of graphStates) {
      render(graph, state);
      const svg = renderDiagramView(graph, state).svg;
      assert.match(svg, new RegExp('>' + (queue.join(' ') || '—') + '</text>'));
      assert.match(svg, new RegExp('>' + (visited.join(' ') || '—') + '</text>'));
      for (const id of Object.keys(neighbors)) assert.match(svg, new RegExp('data-visual-key="element:vertex-' + id + '"'));
      if (!queue.length) continue;
      const id = queue.shift();
      visited.push(id);
      for (const next of neighbors[id]) {
        if (discovered.has(next)) continue;
        discovered.add(next);
        queue.push(next);
      }
    }
    assert.deepEqual(visited, ['A','B','C','D','E','F']);
  });
}
