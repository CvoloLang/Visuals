import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderDiagramSvg, renderDiagramFigure } from '../../../packages/visuals/src/index.ts';
import { extractDiagrams } from '../../export-diagrams.mjs';

test('expressions evaluate conditionals lazily, map local values, and bound bit operations', async () => {
  const { materializeDiagram } = await import('../../../packages/visuals/src/index.ts');
  const op = (operator, ...args) => ({ $op: operator, args });
  const source = JSON.stringify({
    data: { label: { $concat: [{ $var: 'index' }, ': ', { $var: 'entry' }] } },
    title: { $if: op('lt', 1, 2), then: 'Ready', else: op('div', 1, 0) },
    body: { kind: 'column', children: {
      $map: [10, 20, 30], as: 'entry', index: 'index',
      template: { kind: 'node', title: { $ref: 'label' } }
    } },
    caption: { $concat: [op('bitNot', 0, 8), ' / ', op('shiftLeft', 128, 1, 8)] }
  });
  const diagram = JSON.parse(materializeDiagram(source));
  assert.equal(diagram.title, 'Ready');
  assert.deepEqual(diagram.body.children.map(node => node.title), ['0: 10', '1: 20', '2: 30']);
  assert.equal(diagram.caption, '255 / 0');
  assert.match(renderDiagramSvg(source), /0: 10/);
  assert.throws(() => materializeDiagram(JSON.stringify({ body: op('bitAnd', 256, 1, 8) })), /integer/);
  assert.throws(() => materializeDiagram(JSON.stringify({ body: { $if: 1, then: 1, else: 0 } })), /boolean/);
  assert.throws(() => materializeDiagram(JSON.stringify({ body: op('at', [], 0) })), /integer/);
});

test('declarative actions update list and scalar controls transactionally', async () => {
  const { getControls, getState, getActions, applyAction, isActionEnabled, materializeDiagram } = await import('../../../packages/visuals/src/index.ts');
  const op = (operator, ...args) => ({ $op: operator, args });
  const source = JSON.stringify({
    controls: [
      { kind: 'list', id: 'items', label: 'Items', default: [10], maxLength: 2 },
      { kind: 'number', id: 'value', label: 'Value', default: 20, min: 0, max: 100 },
      { kind: 'toggle', id: 'active', label: 'Active', default: false }
    ],
    actions: [
      { id: 'push', label: 'Push', enabledWhen: op('lt', op('length', { $var: 'items' }), 2), updates: [{ target: 'items', op: 'append', value: { $var: 'value' } }] },
      { id: 'pop', label: 'Pop', updates: [{ target: 'items', op: 'remove' }] },
      { id: 'toggle', label: 'Toggle', updates: [{ target: 'active', op: 'toggle' }] },
      { id: 'invalid', label: 'Invalid', updates: [{ target: 'active', op: 'toggle' }, { target: 'value', op: 'set', value: 101 }] }
    ],
    body: { kind: 'node', title: { $concat: ['Count: ', op('length', { $var: 'items' })] } }
  });
  const initial = getState(getControls(source));
  const filled = applyAction(source, initial, 'push');
  assert.deepEqual(filled.items, [10, 20]);
  assert.deepEqual(initial.items, [10]);
  assert.equal(isActionEnabled(source, filled, getActions(source)[0]), false);
  assert.throws(() => applyAction(source, filled, 'push'), /disabled/);
  assert.deepEqual(applyAction(source, filled, 'pop').items, [10]);
  assert.equal(applyAction(source, filled, 'toggle').active, true);
  assert.throws(() => applyAction(source, filled, 'invalid'), /invalid value/);
  assert.equal(filled.active, false);
  assert.equal(JSON.parse(materializeDiagram(source, filled)).body.title, 'Count: 2');
  assert.match(renderDiagramFigure(source, 'en', 'stack'), /data-diagram-action="push"/);
  assert.doesNotMatch(renderDiagramSvg(source, 'dark', filled), /data-diagram-action/);
});

test('shared scopes propagate only explicitly shared values and reject incompatible definitions', async () => {
  const { getState, getControls, projectSharedState } = await import('../../../packages/visuals/src/index.ts');
  const document = (scope, maximum = 10) => JSON.stringify({
    controls: [
      { kind: 'number', id: 'count', label: 'Count', min: 0, max: maximum, default: 2 },
      { kind: 'toggle', id: 'details', label: 'Details', default: false }
    ],
    shared: { scope, controls: ['count'] },
    body: { kind: 'node', title: 'Count' }
  });
  const first = document('example');
  const second = document('example');
  const initial = getState(getControls(first));
  const next = getState(getControls(first), { count: 4, details: true });
  const peer = projectSharedState(first, next, second, initial, ['count', 'details']);
  assert.equal(peer.count, 4);
  assert.equal(peer.details, false);
  assert.equal(initial.count, 2);
  assert.equal(projectSharedState(first, next, document('other'), initial, ['count']), undefined);
  assert.equal(projectSharedState(first, next, second, initial, ['details']), undefined);
  assert.throws(() => projectSharedState(first, next, document('example', 20), initial, ['count']), /incompatible shared control/);
  assert.doesNotMatch(renderDiagramSvg(first), /shared/);
});

for (const lang of ['ru', 'en']) {
  test('state engine examples render and share stack updates (' + lang + ')', async () => {
    const { getControls, getState, getVariants, applyAction, projectSharedState } = await import('../../../packages/visuals/src/index.ts');
    const url = new URL('../../../src/content/main/' + lang + '/authoring/03-visuals/3-7-state-and-actions.md', import.meta.url);
    const blocks = extractDiagrams(await readFile(url, 'utf8'));
    assert.equal(blocks.length, 4);
    for (const { source } of blocks) {
      for (const state of getVariants(source)) {
        for (const theme of ['light', 'dark']) assert.match(renderDiagramSvg(source, theme, state), /<\/svg>$/);
      }
      assert.match(renderDiagramFigure(source, lang, 'state'), /book-diagram/);
    }
    const stack = blocks[0].source;
    const summary = blocks[1].source;
    const initial = getState(getControls(stack));
    const pushed = applyAction(stack, initial, 'push');
    const peer = projectSharedState(stack, pushed, summary, getState(getControls(summary)), ['items']);
    assert.deepEqual(peer.items, [10, 20, 30, 40]);
    assert.match(renderDiagramSvg(summary, 'dark', peer), />100<\/text>/);
    let empty = initial;
    for (let index = 0; index < 3; index++) empty = applyAction(stack, empty, 'pop');
    assert.deepEqual(empty.items, []);
    assert.match(renderDiagramSvg(stack, 'light', empty), /<\/svg>$/);
  });
}

test('control conditions preserve values and validate boolean expressions', async () => {
  const { getControls, getState, getControlAvailability } = await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({
    controls: [
      { kind: 'toggle', id: 'advanced', label: 'Advanced', default: false },
      { kind: 'number', id: 'size', label: 'Size', min: 1, max: 16, default: 4,
        visibleWhen: { $var: 'advanced' }, enabledWhen: { $var: 'advanced' } },
      { kind: 'bits', id: 'flags', label: 'Flags', default: 0, enabledWhen: false }
    ],
    body: { kind: 'node', title: 'Example' }
  });
  const controls = getControls(source);
  const initial = getState(controls);
  assert.deepEqual(getControlAvailability(source, initial, controls[1]), { visible: false, enabled: false });
  assert.deepEqual(getControlAvailability(source, getState(controls, { advanced: true }), controls[1]), { visible: true, enabled: true });
  assert.equal(initial.size, 4);
  assert.match(renderDiagramFigure(source, 'en', 'conditions'), /data-diagram-control-slot="size" hidden inert/);
  assert.match(renderDiagramFigure(source, 'en', 'conditions'), /data-diagram-number-step="1"/);
  assert.throws(() => renderDiagramFigure(source.replace('"enabledWhen":false', '"enabledWhen":1'), 'en', 'invalid'), /boolean/);
});

for (const locale of ['en', 'ru']) {
  test('collection examples implement indexed, LIFO, FIFO and deque operations (' + locale + ')', async () => {
    const { getControls, getState, getActions, applyAction, isActionEnabled, getVariants, renderDiagramView } = await import('../../../packages/visuals/src/index.ts');
    const url = new URL('../../../src/content/main/' + locale + '/authoring/03-visuals/3-12-collection-simulations.md', import.meta.url);
    const diagrams = extractDiagrams(await readFile(url, 'utf8'));
    assert.equal(diagrams.length, 5);
    const scenarios = [
      { actions: [['insert', [10, 40, 20, 30]], ['replace', [10, 40, 20, 30]], ['remove', [10, 20, 30]], ['add', [10, 20, 30, 40]]], add: 'add', remove: 'remove' },
      { actions: [['push', [10, 20, 30, 40]], ['pop', [10, 20, 30]]], add: 'push', remove: 'pop' },
      { actions: [['enqueue', [10, 20, 30, 40]], ['dequeue', [20, 30, 40]]], add: 'enqueue', remove: 'dequeue' },
      { actions: [['pushFront', [40, 10, 20, 30]], ['pushBack', [40, 10, 20, 30, 40]], ['popFront', [10, 20, 30, 40]], ['popBack', [10, 20, 30]]], add: 'pushBack', remove: 'popFront' }
    ];
    for (const [index, { source }] of diagrams.slice(0, scenarios.length).entries()) {
      const controls = getControls(source);
      const actions = getActions(source);
      const scenario = scenarios[index];
      let state = getState(controls);
      function checkSvg() {
        for (const theme of ['light', 'dark']) assert.match(renderDiagramSvg(source, theme, state), /<\/svg>$/);
      }
      function step(action, expected) {
        state = applyAction(source, state, action);
        assert.deepEqual(state.items, expected);
        checkSvg();
      }
      function enabled(id) {
        return isActionEnabled(source, state, actions.find(action => action.id === id));
      }
      checkSvg();
      assert.match(renderDiagramFigure(source, locale, 'collection-' + index), /data-diagram-action/);
      for (const [action, expected] of scenario.actions) step(action, expected);
      step('reset', [10, 20, 30]);
      if (index === 0) {
        state = getState(controls, { ...state, value: 99 });
        step('replace', [10, 99, 30]);
        state = getState(controls, { ...state, index: 3 });
        assert.equal(enabled('replace'), false);
        assert.equal(enabled('remove'), false);
        step('insert', [10, 99, 30, 99]);
        state = getState(controls, { ...state, index: 5 });
        assert.equal(enabled('insert'), false);
        step('reset', [10, 20, 30]);
      }
      while (state.items.length < 6) {
        state = applyAction(source, state, scenario.add);
        checkSvg();
      }
      assert.equal(enabled(scenario.add), false);
      assert.throws(() => applyAction(source, state, scenario.add), /disabled/);
      step('clear', []);
      assert.equal(enabled(scenario.remove), false);
      assert.throws(() => applyAction(source, state, scenario.remove), /disabled/);
      step('reset', [10, 20, 30]);
    }

    const { source } = diagrams[4];
    const variants = getVariants(source);
    assert.deepEqual(variants, [{ step: 0 }, { step: 1 }]);
    for (const state of variants) {
      for (const theme of ['light', 'dark']) assert.match(renderDiagramSvg(source, theme, state), /<\/svg>$/);
    }
    const before = renderDiagramView(source, { step: 0 }).svg;
    const after = renderDiagramView(source, { step: 1 }).svg;
    assert.match(before, /data-visual-key="element:request-a"/);
    assert.doesNotMatch(after, /data-visual-key="element:request-a"/);
    assert.match(after, /data-visual-key="element:processed-a"/);
    for (const svg of [before, after]) {
      assert.match(svg, /data-visual-key="element:request-b"/);
      assert.match(svg, /data-visual-key="element:request-c"/);
    }
    assert.match(renderDiagramFigure(source, locale, 'fifo-identity'), /data-visual-motion/);
  });
}

test('cached authored definitions never share public mutations or reader state', async () => {
  const { getControls, getState, getActions, applyAction, materializeDiagram, evaluateExpression } =
    await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({
    controls: [{ kind: 'list', id: 'items', label: 'Items', default: [1], visibleWhen: { $op: 'eq', args: [1, 1] } }],
    data: { value: { $concat: ['Count: ', { $op: 'length', args: [{ $var: 'items' }] }] } },
    actions: [{ id: 'append', label: 'Append', updates: [{ target: 'items', op: 'append', value: { $op: 'add', args: [1, 1] } }] }],
    body: { kind: 'node', title: { $ref: 'value' } }
  });
  const controls = getControls(source);
  controls[0].default.push(99);
  controls[0].visibleWhen.args[0] = 0;
  const actions = getActions(source);
  actions[0].updates[0].value.args[0] = 99;
  const clean = getControls(source);
  assert.deepEqual(clean[0].default, [1]);
  assert.deepEqual(clean[0].visibleWhen.args, [1, 1]);
  const original = getState(clean);
  const updated = applyAction(source, original, 'append');
  assert.deepEqual(updated.items, [1, 2]);
  assert.deepEqual(original.items, [1]);
  assert.equal(evaluateExpression(source, original, { $ref: 'value' }), 'Count: 1');
  assert.equal(evaluateExpression(source, updated, { $ref: 'value' }), 'Count: 2');
  assert.equal(JSON.parse(materializeDiagram(source, original)).body.title, 'Count: 1');
  assert.equal(JSON.parse(materializeDiagram(source, updated)).body.title, 'Count: 2');
  for (let index = 0; index < 20; index++) getControls(JSON.stringify({ body: { kind: 'node', title: String(index) } }));
  assert.deepEqual(getControls(source)[0].default, [1]);
});

for (const locale of ['en', 'ru']) {
  test('List cells select, load and deselect indexed values (' + locale + ')', async () => {
    const { getControls, getState, getActions, applyAction, isActionEnabled, renderDiagramView } = await import('../../../packages/visuals/src/index.ts');
    const url = new URL('../../../src/content/main/' + locale + '/authoring/03-visuals/3-12-collection-simulations.md', import.meta.url);
    const [{ source }] = extractDiagrams(await readFile(url, 'utf8'));
    const controls = getControls(source);
    let state = getState(controls);
    const actions = getActions(source);
    const enabled = id => isActionEnabled(source, state, actions.find(action => action.id === id));
    const select = id => { state = applyAction(source, state, 'select-' + id); };
    select(0);
    assert.equal(state.index, 0);
    assert.equal(state.value, 10);
    state = getState(controls, { ...state, value: -7 });
    state = applyAction(source, state, 'replace');
    assert.deepEqual(state.items, [-7, 20, 30]);
    select(0);
    assert.equal(state.index, -1);
    assert.equal(state.value, -7);
    assert.equal(enabled('replace'), false);
    assert.equal(enabled('remove'), false);
    assert.equal(enabled('insert'), false);
    assert.doesNotMatch(renderDiagramView(source, state).svg, /aria-pressed="true"/);
    select(2);
    assert.equal(state.index, 2);
    assert.equal(state.value, 30);
    assert.match(renderDiagramView(source, state).svg, /data-visual-key="element:slot-2"[^>]*aria-pressed="true"/);
    state = applyAction(source, state, 'clear');
    assert.equal(state.index, -1);
    assert.equal(enabled('select-0'), false);
    assert.throws(() => select(0), /disabled/);
    assert.equal(actions.filter(action => action.toolbar === false).length, 6);
    assert.doesNotMatch(renderDiagramFigure(source, locale, 'list-selection'), /<button[^>]*data-diagram-action="select-/);
    assert.doesNotMatch(renderDiagramSvg(source, 'light', state), /data-visual-action/);
  });
}

test('numeric labels can preserve bounded decimal precision without changing legacy formats', async () => {
  const { evaluateExpression } = await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({ body: { kind: 'node', title: 'Example' } });
  const format = (value, digits) => evaluateExpression(source, {}, { $format: 'number', value, ...(digits === undefined ? {} : { digits }) });
  assert.equal(format(0.17, 4), '0.1700');
  assert.equal(format(Math.sqrt(0.08 ** 2 + 0.10 ** 2), 4), '0.1281');
  assert.equal(format(1.2345), '1.23');
  assert.equal(format(1.2345, 0), '1');
  assert.equal(format(-0.125, 3), '-0.125');
  for (const digits of [-1, 7, 1.5, '4', null]) assert.throws(() => format(1, digits), /digits requires/);
  assert.throws(() => evaluateExpression(source, {}, { $format: 'percent', value: 0.5, digits: 2 }), /digits requires/);
});


test('field expressions read only own data properties', async () => {
  const { evaluateExpression } = await import('../../../packages/visuals/src/index.ts');
  const read = (record, key) => evaluateExpression('{}', {}, { $op: 'field', args: [record, key] });
  assert.equal(read({ value: 42 }, 'value'), 42);
  assert.equal(read({ value: false }, 'value'), false);
  assert.deepEqual(read({ value: [1, 2] }, 'value'), [1, 2]);
  for (const key of ['missing', 'constructor', 'prototype', '__proto__', 'toString']) {
    assert.throws(() => read({ value: 42 }, key), /field/);
  }
  for (const value of [null, [], 1, 'text', true]) assert.throws(() => read(value, 'value'), /object/);
  assert.throws(() => read({ value: 42 }, 1), /field name/);
});


test('filter preserves entries and source order; reverse and swap return independent arrays', async () => {
  const { evaluateExpression } = await import('../../../packages/visuals/src/index.ts');
  const op = (operator, ...args) => ({ $op: operator, args });
  const evaluate = expression => evaluateExpression('{}', {}, expression);
  const items = [{id:'a',value:1},{id:'b',value:2},{id:'c',value:3}];
  assert.deepEqual(evaluate({$filter:items,as:'item',index:'position',template:op('gt',{$var:'position'},0)}),items.slice(1));
  assert.deepEqual(evaluate(op('reverse',items)),[items[2],items[1],items[0]]);
  assert.deepEqual(evaluate(op('swap',items,0,2)),[items[2],items[1],items[0]]);
  assert.deepEqual(items.map(item=>item.id),['a','b','c']);
  assert.throws(()=>evaluate({$filter:[1],as:'item',template:1}),/boolean/);
  assert.throws(()=>evaluate({$filter:Array(129).fill(1),as:'item',template:true}),/128/);
  assert.throws(()=>evaluate(op('swap',[],0,0)),/integer/);
});


test('numeric helper contracts and boundaries', async () => {
  const { evaluateExpression } = await import('../../../packages/visuals/src/index.ts');
  const op = (operator, ...args) => evaluateExpression('{}', {}, { $op: operator, args });
  for (const [name,args,expected] of [
    ['floor',[-1.2],-2],['ceil',[-1.2],-1],['round',[-1.5],-1],['trunc',[-1.9],-1],
    ['hypot',[3,4],5],['mean',[[2,4,6]],4],['sort',[[3,1,2,1]],[1,1,2,3]],
    ['range',[-2,2],[-2,-1,0,1]],['range',[2,2],[]],
    ['clamp',[12,0,10],10],['clamp',[-2,0,10],0],['lerp',[20,100,0.25],40],
    ['lerp',[100,20,1],20]
  ]) assert.deepEqual(op(name,...args),expected);
  for (const [name,args] of [
    ['range',[0,129]],['range',[3,2]],['range',[0.5,3]],['mean',[[]]],['sort',[[1,'2']]],
    ['clamp',[0,3,2]],['lerp',[0,1,2]],['floor',['2']],['hypot',[1]]
  ]) assert.throws(()=>op(name,...args));
});
