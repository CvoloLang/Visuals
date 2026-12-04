import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileVisuals } from '../compiler.ts';
import { exportVisuals } from '../export.ts';
import { parse } from 'smol-toml';
import { applyAction, getActions, isActionEnabled } from '../../../packages/visuals/src/state-actions.ts';
import { renderDiagramSvg, renderDiagramFigure } from '../../../packages/visuals/src/index.ts';

function example(name: string) {
    return compileVisuals(readFileSync(new URL('../examples/' + name + '.cvis', import.meta.url), 'utf8'));
}

test('network compiles named styles and anchored connections', () => {
    const model = example('network');
    assert.equal(model.edges.length, 2);
    assert.equal(model.body.children[0].styleRef, 'card');
    assert.equal(model.body.children[0].width, 140);
    assert.equal(model.styles.card.width, undefined);
    assert.equal(model.edges[0].fromSide, 'right');
    assert.match(renderDiagramSvg(JSON.stringify(model)), /Client/);
});

test('wave preserves runtime expressions and responds to slider changes', () => {
    const model = example('wave');
    const source = JSON.stringify(model);
    assert.equal(model.body.children[1].series[0].values.as, 'x');
    assert.notEqual(renderDiagramSvg(source), renderDiagramSvg(source,'light',{a:2,b:3}));
});

test('pendulum compiles continuous time and preserves geometry across states', () => {
    const model = example('pendulum');
    const source = JSON.stringify(model);
    assert.equal(model.controls[1].playbackRate,1);
    assert.match(renderDiagramFigure(source,'en','pendulum'), /data-range-playback="time"/);
    for (const length of [.25,1,1.5]) for (const time of [0,.5,1,2.5,60]) {
        assert.doesNotMatch(renderDiagramSvg(source,'light',{length,time}), /NaN|Infinity/);
    }
    assert.notEqual(renderDiagramSvg(source),renderDiagramSvg(source,'light',{time:1}));
});

test('compiler rejects malformed syntax and unknown or duplicate declarations', () => {
    for (const source of [
        'diagram "bad" { node { title = missing; } }',
        'diagram "bad" { val a = 1; val a = 2; node; }',
        'diagram "bad" { node { width = ; } }',
        'diagram "bad" { node { width = 0; } }'
    ]) assert.throws(() => compileVisuals(source));
});

test('style dimensions are defaults regardless of declaration order', () => {
    const model = compileVisuals('diagram "Test" { node : card { width = 180; title = "A"; } style card { width = 140; height = 60; radius = 8; } }');
    assert.equal(model.body.width,180);
    assert.equal(model.body.height,60);
    assert.deepEqual(model.styles.card,{radius:8});
});

test('counter actions and conditions compile to the existing state engine', () => {
    const model = example('counter');
    const source = JSON.stringify(model);
    const state = {count:0,enabled:true};
    const increment = getActions(source).find(action => action.id === 'increment')!;
    assert.equal(isActionEnabled(source,state,increment),true);
    assert.deepEqual(applyAction(source,state,'increment'),Object.assign(Object.create(null),{count:1,enabled:true}));
    assert.equal(isActionEnabled(source,{count:10,enabled:true},increment),false);
    assert.equal(isActionEnabled(source,{count:0,enabled:false},increment),false);
    assert.deepEqual(applyAction(source,{count:3,enabled:true},'clear'),Object.assign(Object.create(null),{count:0,enabled:true}));
    assert.deepEqual(applyAction(source,state,'change'),Object.assign(Object.create(null),{count:0,enabled:false}));
    assert.match(renderDiagramSvg(source,'light',{count:3,enabled:false}),/Paused/);
    assert.match(renderDiagramSvg(source,'light',{count:3,enabled:true}),/6\.00/);
});

test('logical operators and ternary expressions short circuit invalid branches', () => {
    const source = JSON.stringify(compileVisuals('diagram "Guard" { slider n = 0 in 0..2; val safe = n != 0 && 1 / n > 0; text { text = !safe ? "zero" : "positive"; } }'));
    assert.match(renderDiagramSvg(source),/zero/);
    assert.match(renderDiagramSvg(source,'light',{n:2}),/positive/);
});

test('all four examples preserve authored expressions across JSON and TOML export', () => {
    for (const name of ['network','wave','pendulum','counter']) {
        const source = readFileSync(new URL('../examples/' + name + '.cvis', import.meta.url),'utf8');
        const json = exportVisuals(source,'json');
        const toml = exportVisuals(source,'toml');
        assert.deepEqual(JSON.parse(JSON.stringify(parse(toml))),JSON.parse(json));
        assert.match(exportVisuals(source,'svg','dark'),/^<svg /);
    }
});

test('object literals support inline styles and nested coordinate expressions', () => {
    const model = compileVisuals('diagram "Objects" { slider n = 20 in 10..50; canvas(300,200) { rect box(10,10) { width = 80; height = n; style = { fill = "#5893B0"; radius = 4; }; } line edge(0,0) { points = [{ x = 0; y = 0; }, { x = n; y = 50; }]; } } }');
    assert.deepEqual(model.body.children[0].style,{fill:'#5893B0',radius:4});
    assert.deepEqual(model.body.children[1].points[1],{x:{$var:'n'},y:50});
    assert.notEqual(renderDiagramSvg(JSON.stringify(model)),renderDiagramSvg(JSON.stringify(model),'light',{n:40}));
});

test('duplicate and reserved object fields are rejected', () => {
    for (const fields of ['fill = "#5893B0"; fill = "#ffffff";','constructor = 1;','__proto__ = 1;']) {
        assert.throws(() => compileVisuals('diagram "Bad" { node { style = { '+fields+' }; } }'),/Duplicate or reserved property/);
    }
});

test('component instances preserve runtime arguments and independent IDs', () => {
    const model = example('components');
    assert.deepEqual(model.body.children.map(child => child.id),['original','doubled','squared']);
    assert.deepEqual(model.body.children.map(child => child.title),['Original','Double','Square']);
    const source = JSON.stringify(model);
    assert.match(renderDiagramSvg(source),/16\.00/);
    assert.match(renderDiagramSvg(source,'light',{count:5}),/25\.00/);
});

test('component expansion rejects invalid declarations and instances', () => {
    for (const [body,error] of [
        ['component Card(x,x) { node; } use Card item(1,2);', /Duplicate component parameter/],
        ['component Card(x) { node; } use Card item();', /expects 1 arguments/],
        ['use Missing item();', /Unknown component/],
        ['component Card() { node internal; } use Card item();', /Named elements/],
        ['component Card() { column { use Card recursive(); } } use Card item();', /nested component instances/],
        ['component Card() { node; } row { use Card item(); use Card item(); }', /Duplicate element/]
    ] as const) assert.throws(() => compileVisuals('diagram "Test" { '+body+' }'),error);
});
