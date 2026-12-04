import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileVisuals } from '../compiler.ts';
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
