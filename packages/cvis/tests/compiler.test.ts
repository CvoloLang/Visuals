import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compileVisuals } from '../compiler.ts';
import { exportVisuals } from '../export.ts';
import { parse } from 'smol-toml';
import { applyAction, getActions, isActionEnabled, evaluateExpression, getSharedScope, projectSharedState } from '@cvolo/visuals';
import { renderDiagramSvg, renderDiagramFigure } from '@cvolo/visuals';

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
        ['component Card() { node internal; } use Card item();', /Component root must not declare an ID/],
        ['component Card() { column { use Card recursive(); } } use Card item();', /Recursive component dependency/],
        ['component Card() { node; } row { use Card item(); use Card item(); }', /Duplicate element/]
    ] as const) assert.throws(() => compileVisuals('diagram "Test" { '+body+' }'),error);
});


test('CVIS exposes existing layout, memory, vector and architecture primitives', () => {
    const model = compileVisuals(`diagram "Coverage" {
        column {
            cells { node "A"; node "B"; }
            memoryLayout { segments = [{ name = "Value"; bytes = 4; }]; }
            bar { value = 2; max = 4; }
            code { code = "int value = 1;"; }
            legend { items = [{ label = "Value"; tone = "read"; }]; }
            stackFlow { section "Input"; section "Output"; }
            canvas(200,150) {
                polygon shape(10,10) { points = [[0,0],[40,0],[20,30]]; }
                arc curve(80,20) { width = 40; startAngle = 0; sweepAngle = 90; }
            }
        }
    }`);
    assert.deepEqual(model.body.children.map(child => child.kind),
        ['cells','memory-layout','bar','code','legend','stackFlow','canvas']);
    assert.deepEqual(model.body.children[6].children[0].points,[{x:0,y:0},{x:40,y:0},{x:20,y:30}]);
    for (const theme of ['light','dark'] as const) {
        const svg = renderDiagramSvg(JSON.stringify(model),theme);
        assert.match(svg,/Input/);
        assert.match(svg,/Output/);
        assert.doesNotMatch(svg,/NaN|Infinity/);
    }
});

test('tree object fields may use element keywords without losing their meaning', () => {
    const model = compileVisuals('diagram "Tree" { tree { root = { node = { kind = "node"; id = "root"; title = "Root"; }; children = [{ node = { kind = "node"; id = "leaf"; title = "Leaf"; }; }]; }; } }');
    assert.equal(model.body.root.node.id,'root');
    assert.match(renderDiagramSvg(JSON.stringify(model)),/Leaf/);
});

test('mixed structural declarations cannot silently overwrite authored children or series', () => {
    assert.throws(() => compileVisuals('diagram "Bad" { row { children = []; node; } }'),/Cannot combine children/);
    assert.throws(() => compileVisuals('diagram "Bad" { chart line sample { series = []; series "A" { values = [1,2]; } } }'),/Cannot combine series/);
});


test('typed lists support bounded stack and queue actions', () => {
    const model = compileVisuals(`diagram "Queue" {
        list values: number = [10,20] capacity 4;
        action push "Push" when length(values) < 4 { append values(30); }
        action dequeue "Dequeue" when length(values) > 0 { remove values(0); }
        action pop "Pop" when length(values) > 0 { remove values; }
        action clear "Reset" { reset values; }
        metric { code = formatNumber(length(values)); }
    }`);
    const source = JSON.stringify(model);
    assert.deepEqual(model.controls[0],{kind:'list',id:'values',label:'values',itemType:'number',default:[10,20],maxLength:4});
    const initial = {values:[10,20]};
    const pushed = applyAction(source,initial,'push');
    assert.deepEqual(pushed.values,[10,20,30]);
    assert.deepEqual(initial.values,[10,20]);
    assert.deepEqual(applyAction(source,pushed,'dequeue').values,[20,30]);
    assert.deepEqual(applyAction(source,pushed,'pop').values,[10,20]);
    assert.deepEqual(applyAction(source,pushed,'clear').values,[10,20]);
    assert.throws(() => applyAction(source,{values:[1,2,3,4]},'push'),/disabled/);
    assert.throws(() => applyAction(source,{values:[]},'pop'),/disabled/);
    assert.deepEqual(JSON.parse(JSON.stringify(parse(exportVisuals(`diagram "List" { list values: number = [1,2]; metric { code = formatNumber(length(values)); } }`,'toml')))).controls[0].default,[1,2]);
});

test('list declarations and operations preserve engine validation', () => {
    for (const body of [
        'list values: number = ["wrong"]; node;',
        'list values: boolean = [true,false] capacity 1; node;',
        'list values: string = [] capacity 129; node;',
        'slider value = 0 in 0..2; action push "Push" { append value(1); } node;',
        'list values: number = []; val values = 2; node;'
    ]) assert.throws(() => compileVisuals('diagram "Invalid" { '+body+' }'));
});


test('indexed map and bracket access lower to bounded runtime operations', () => {
    const model = compileVisuals(`diagram "Indexed" {
        list values: number = [10,20,30];
        column {
            metric { code = formatNumber(values[1]); }
            row { children = values.map((item, position) => {
                kind = "node";
                id = concat("slot-", position);
                title = concat(position, ": ", item);
            }); }
        }
    }`);
    assert.deepEqual(model.body.children[0].code.value,{$op:'at',args:[{$var:'values'},1]});
    assert.equal(model.body.children[1].children.index,'position');
    const source = JSON.stringify(model);
    assert.match(renderDiagramSvg(source),/1: 20/);
    assert.match(renderDiagramSvg(source,'light',{values:[40,50,60]}),/1: 50/);
    assert.throws(() => renderDiagramSvg(source,'light',{values:[10]}),/integer between/);
});

test('indexing composes with maps and rejects duplicate parameters and invalid indices', () => {
    const model = compileVisuals('diagram "Index" { metric { code = formatNumber([[1,2],[3,4]][1][0]); } }');
    assert.match(renderDiagramSvg(JSON.stringify(model)),/>3<\/text>/);
    assert.throws(() => compileVisuals('diagram "Bad" { metric { code = formatNumber([1][2]); } }'),/integer between/);
    assert.throws(() => compileVisuals('diagram "Bad" { row { children = [1].map((x,x) => { kind = "node"; }); } }'),/Duplicate map parameter/);
});


test('CVIS exposes unsigned bitwise operations with explicit widths', () => {
    for (const [expression, expected] of [
        ['bitAnd(12,10,4)',8],
        ['bitOr(12,10,4)',14],
        ['bitXor(12,10,4)',6],
        ['bitNot(0,32)',4294967295],
        ['shiftLeft(9,1,4)',2],
        ['shiftLeft(1,32,32)',0],
        ['shiftRight(4294967295,31,32)',1],
        ['shiftRight(15,4,4)',0]
    ] as const) {
        const model = compileVisuals('diagram "Bits" { val result = '+expression+'; metric { code = formatNumber(result); } }');
        assert.equal(evaluateExpression(JSON.stringify(model),{},{$ref:'result'}),expected);
    }
});

test('bitwise expressions preserve state dependence and reject invalid operands', () => {
    const model = compileVisuals('diagram "Bits" { slider mask = 0 in 0..15; metric { code = formatNumber(bitXor(mask,15,4)); } }');
    assert.match(renderDiagramSvg(JSON.stringify(model),'light',{mask:10}),/>5<\/text>/);
    for (const expression of ['bitAnd(16,1,4)','bitNot(-1,4)','bitNot(1,0)','shiftLeft(1,5,4)','bitXor(1,2,33)','bitAnd(1,2)']) {
        assert.throws(() => compileVisuals('diagram "Bad" { metric { code = formatNumber('+expression+'); } }'));
    }
});


test('nested components retain independent qualified IDs and runtime arguments', () => {
    const model = compileVisuals(`diagram "Nested" {
        slider count = 2 in 0..10;
        component Pair(value) {
            row {
                use Metric first(value);
                use Metric second(value * 2);
            }
        }
        component Metric(value) { metric { code = formatNumber(value); } }
        column { use Pair leftPair(count); use Pair rightPair(count + 1); }
    }`);
    assert.deepEqual(model.body.children.map(child => child.id),['leftPair','rightPair']);
    assert.deepEqual(model.body.children.flatMap(child => child.children.map(nested => nested.id)),
        ['leftPair.first','leftPair.second','rightPair.first','rightPair.second']);
    const source = JSON.stringify(model);
    assert.match(renderDiagramSvg(source,'light',{count:4}),/>10<\/text>/);
});

test('component graph rejects indirect recursion and invalid unused dependencies', () => {
    for (const [body,error] of [
        ['component A() { row { use B child(); } } component B() { row { use A child(); } } node;',/Recursive component dependency/],
        ['component A() { row { use Missing child(); } } node;',/Unknown component/],
        ['component A() { row { use B child(); } } component B(value) { node; } node;',/expects 1 arguments/],
        ['component A() { row { use B child(); use B child(); } } component B() { node; } use A root();',/Duplicate element/]
    ] as const) assert.throws(() => compileVisuals('diagram "Invalid" { '+body+' }'),error);
});


test('parameterized components map live collections and capture their own arguments', () => {
    const model = compileVisuals(`diagram "Mapped components" {
        list values: number = [1,2];
        slider factor = 2 in 1..5;
        component Items(items, scale) {
            row {
                children = items.map((item, position) => {
                    kind = "node";
                    title = concat(position, ": ", item * scale);
                });
            }
        }
        column { use Items first(values,factor); use Items second(values,factor+1); }
    }`);
    const source = JSON.stringify(model);
    assert.match(renderDiagramSvg(source),/1: 4/);
    assert.match(renderDiagramSvg(source),/1: 6/);
    assert.match(renderDiagramSvg(source,'light',{values:[3,4],factor:5}),/1: 24/);
});

test('map locals shadow component parameters but cannot capture controls or other map locals', () => {
    const model = compileVisuals('diagram "Scope" { component Card(value) { metric { code = formatNumber(sum([1,2].map(value => value * 2)) + value); } } use Card card(10); }');
    assert.match(renderDiagramSvg(JSON.stringify(model)),/>16<\/text>/);
    for (const body of [
        'slider value = 1 in 0..2; component Card(input) { metric { code = formatNumber(sum([1].map(value => input))); } } use Card card(value);',
        'metric { code = formatNumber(sum([1].map(item => sum([2].map(item => item))))); }',
        'list values: number = []; metric { code = formatNumber(sum(values.map(values => values))); }'
    ]) assert.throws(() => compileVisuals('diagram "Bad" { '+body+' }'),/Map variable shadows/);
});


test('object field access composes with indexing, maps and live state', () => {
    const model = compileVisuals(`diagram "Records" {
        slider amount = 10 in 0..20;
        val records = [{ id = "first"; payload = { value = amount; }; }, { id = "second"; payload = { value = 20; }; }];
        row {
            children = records.map(record => {
                kind = "node";
                id = record.id;
                title = formatNumber(record.payload.value);
            });
        }
    }`);
    const source = JSON.stringify(model);
    assert.equal(evaluateExpression(source,{amount:15},{$op:'field',args:[{$op:'at',args:[{$ref:'records'},0]},'id']}),'first');
    assert.match(renderDiagramSvg(source,'light',{amount:15}),/>15<\/text>/);
    const indexed = compileVisuals('diagram "Index" { val records = [{ text = "Hello"; }]; node { title = records[0].text; } }');
    assert.match(renderDiagramSvg(JSON.stringify(indexed)),/Hello/);
});

test('field access rejects missing, reserved and non-object members', () => {
    for (const expression of ['{ x = 1; }.missing','{ x = 1; }.constructor','{ x = 1; }.__proto__','[1,2].length','1.value','{ x = 1; }.toString']) {
        assert.throws(() => compileVisuals('diagram "Bad" { node { title = concat('+expression+'); } }'),/field|object/i);
    }
});


test('explicit control declarations expose choice and numeric controls with conditions', () => {
    const model = compileVisuals(`diagram "Controls" {
        control mode "Mode": select {
            options = [{ label = "Basic"; value = "basic"; }, { label = "Advanced"; value = "advanced"; }];
            default = "basic";
        }
        control count "Count": number {
            min = 0; max = 10; default = 2;
            visibleWhen = mode == "advanced";
        }
        action increment "Increment" when count < 10 { count += 1; }
        metric { code = concat(mode, ": ", count); }
    }`);
    assert.equal(model.controls[0].kind,'select');
    assert.equal(model.controls[1].label,'Count');
    assert.deepEqual(model.controls[1].visibleWhen,{$op:'eq',args:[{$var:'mode'},'advanced']});
    const source = JSON.stringify(model);
    assert.match(renderDiagramSvg(source),/basic: 2/);
    assert.match(renderDiagramSvg(source,'light',{mode:'advanced',count:4}),/advanced: 4/);
    assert.equal(applyAction(source,{mode:'advanced',count:4},'increment').count,5);
});

test('explicit text and list controls retain engine validation', () => {
    const model = compileVisuals('diagram "Text" { control message: text { default = "Hello"; maxLength = 20; } node { title = message; } }');
    assert.match(renderDiagramSvg(JSON.stringify(model)),/Hello/);
    for (const body of [
        'control value: number { default = 1; min = 0; max = 5; id = "other"; } node;',
        'control value: text { default = 123; } node;',
        'control value: select { options = []; default = "x"; } node;',
        'control value: toggle { default = true; } val value = 1; node;'
    ]) assert.throws(() => compileVisuals('diagram "Bad" { '+body+' }'));
});


test('filter and permutations compose with record fields and retain stable IDs', () => {
    const model = compileVisuals(`diagram "Records" {
        slider threshold = 2 in 0..4;
        val records = [{ id = "first"; value = 1; }, { id = "second"; value = 2; }, { id = "third"; value = 3; }];
        val selected = reverse(records.filter((item, position) => item.value >= threshold && position > 0));
        row { children = selected.map(item => { kind = "node"; id = item.id; title = item.id; }); }
    }`);
    const source = JSON.stringify(model);
    assert.deepEqual(evaluateExpression(source,{threshold:2},{$ref:'selected'}),[{id:'third',value:3},{id:'second',value:2}]);
    assert.deepEqual(evaluateExpression(source,{threshold:4},{$ref:'selected'}),[]);
    assert.match(renderDiagramSvg(source),/third/);
    const swapped = compileVisuals('diagram "Swap" { val values = swap([1,2,3],0,2); metric { code = formatNumber(values[0]); } }');
    assert.deepEqual(evaluateExpression(JSON.stringify(swapped),{},{$ref:'values'}),[3,2,1]);
});

test('collection transformations validate predicates and positions', () => {
    for (const expression of ['[1].filter(item => item)','swap([1],0,1)','reverse(1)','[1].filter((item,item) => true)']) {
        assert.throws(() => compileVisuals('diagram "Bad" { metric { code = formatNumber(length('+expression+')); } }'));
    }
});


test('hidden actions and subtraction assignments preserve existing action contracts', () => {
    const model = compileVisuals(`diagram "Counter" {
        slider count = 5 in 0..10;
        action decrease "Decrease" hidden when count >= 2 { count -= 2; }
        node decreaseButton "Decrease" { action = "decrease"; code = formatNumber(count); }
    }`);
    const source = JSON.stringify(model);
    assert.equal(model.actions[0].toolbar,false);
    assert.equal(applyAction(source,{count:5},'decrease').count,3);
    assert.throws(() => applyAction(source,{count:1},'decrease'),/disabled/);
    assert.match(renderDiagramFigure(source,'en','counter'),/decrease/);
});

test('multiple updates observe prior results and roll back on failure', () => {
    const model = compileVisuals(`diagram "Transaction" {
        slider count = 5 in 0..10;
        list values: number = [1] capacity 2;
        action change "Change" { count -= 2; append values(count); }
        metric { code = formatNumber(count); }
    }`);
    const source = JSON.stringify(model);
    const initial = {count:5,values:[1]};
    const next = applyAction(source,initial,'change');
    assert.equal(next.count,3);
    assert.deepEqual(next.values,[1,3]);
    const full = {count:5,values:[1,2]};
    assert.throws(() => applyAction(source,full,'change'),/length/);
    assert.deepEqual(full,{count:5,values:[1,2]});
});


test('compact shape dimensions work outside canvas and preserve coordinate semantics inside canvas', () => {
    const model = compileVisuals('diagram "Shapes" { row { rect box(80,40); circle dot(40); canvas(160,100) { rect child(10,20) { width = 40; height = 20; } } } }');
    assert.equal(model.body.children[0].width,80);
    assert.equal(model.body.children[0].height,40);
    assert.equal(model.body.children[1].width,40);
    assert.equal(model.body.children[2].children[0].x,10);
    assert.equal(model.body.children[2].children[0].y,20);
    assert.throws(()=>compileVisuals('diagram "Bad" { circle(10,20); }'),/Expected/);
    assert.throws(()=>compileVisuals('diagram "Bad" { rect(80,40) { width = 50; } }'),/Duplicate/);
});


test('named geometry arguments combine explicit position and dimensions', () => {
    const model = compileVisuals(`diagram "Named geometry" {
        slider offset = 10 in 0..40;
        canvas(width: 240, height: 160) {
            rect box(x: offset, y: 20, width: 80, height: 40);
            circle dot(x: 120, y: 40, width: 30);
        }
    }`);
    assert.equal(model.body.width,240);
    assert.deepEqual(model.body.children[0].x,{$var:'offset'});
    assert.equal(model.body.children[0].height,40);
    assert.notEqual(renderDiagramSvg(JSON.stringify(model)),renderDiagramSvg(JSON.stringify(model),'light',{offset:30}));
});

test('named geometry rejects duplicate, mixed and unsupported arguments', () => {
    for (const body of [
        'rect(width: 80, width: 40, height: 40);',
        'rect(width: 80, 40);',
        'rect(radius: 40);',
        'rect(width: 80, height: 40) { width = 60; }',
        'rect(x: 0, y: 0, width: 80, height: 40);'
    ]) assert.throws(()=>compileVisuals('diagram "Invalid" { '+body+' }'));
});


test('component-local elements and connections expand independently per instance', () => {
    const model = compileVisuals(`diagram "Pipeline" {
        component Pipeline(value) {
            row {
                node input { title = formatNumber(value); }
                node output { title = formatNumber(value * 2); }
                input.right -> output.left;
            }
        }
        column { use Pipeline first(2); use Pipeline second(4); }
    }`);
    assert.deepEqual(model.edges.map(edge => [edge.from,edge.to]),[['first.input','first.output'],['second.input','second.output']]);
    assert.deepEqual(model.body.children[0].children.map(child=>child.id),['first.input','first.output']);
    const svg = renderDiagramSvg(JSON.stringify(model));
    assert.equal((svg.match(/<polyline /g) ?? []).length,2);
    assert.match(svg,/>8<\/text>/);
});

test('component local names and endpoints are validated even in unused declarations', () => {
    for (const [body,error] of [
        ['component Pair() { row { node a; node a; } } node;',/Duplicate element/],
        ['component Pair() { row { node a; a.right -> outside.left; } } node outside;',/Unknown local element/],
        ['component Pair() { row { node a; use Card a(); } } component Card() { node; } node;',/Duplicate element/]
    ] as const) assert.throws(()=>compileVisuals('diagram "Bad" { '+body+' }'),error);
});


test('derived styles inherit paint and dimensions with explicit overrides', () => {
    const model = compileVisuals(`diagram "Styles" {
        style Derived: Base { width = 120; fill = "#aabbcc"; }
        style Base { width = 90; height = 60; radius = 8; fill = "#eeeeee"; }
        row {
            node "A": Derived;
            node "B": Derived { width = 160; style = { radius = 4; }; }
        }
    }`);
    assert.deepEqual(model.styles.Derived,{radius:8,fill:'#aabbcc'});
    assert.deepEqual(model.styles.Base,{radius:8,fill:'#eeeeee'});
    assert.equal(model.body.children[0].width,120);
    assert.equal(model.body.children[0].height,60);
    assert.equal(model.body.children[1].width,160);
    assert.deepEqual(model.body.children[1].style,{radius:4});
    assert.match(renderDiagramSvg(JSON.stringify(model)),/#aabbcc/i);
});

test('style inheritance rejects missing bases, cycles and duplicate local properties', () => {
    for (const [body,error] of [
        ['style A: Missing {} node;',/Unknown base style/],
        ['style A: A {} node;',/Recursive style dependency/],
        ['style A: B {} style B: A {} node;',/Recursive style dependency/],
        ['style A { radius = 2; radius = 3; } node;',/Duplicate/]
    ] as const) assert.throws(()=>compileVisuals('diagram "Bad" { '+body+' }'),error);
});


test('motion declarations expose state-dependent effects and step playback', () => {
    const model = compileVisuals(`diagram "Flow" {
        control phase: steps {
            default = "idle";
            options = [{ label = "Idle"; value = "idle"; }, { label = "Flow"; value = "flow"; }];
            playback = { interval = 800; };
        }
        motion = phase == "flow" ? [{ kind = "flow"; from = "source"; to = "target"; delay = 100; }] : [];
        row {
            gap = 48;
            node source "Source";
            node target "Target";
            source.right -> target.left;
        }
    }`);
    assert.equal(model.controls[0].playback.interval,800);
    assert.deepEqual(evaluateExpression(JSON.stringify(model),{phase:'idle'},model.motion),[]);
    assert.deepEqual(evaluateExpression(JSON.stringify(model),{phase:'flow'},model.motion),[{kind:'flow',from:'source',to:'target',delay:100}]);
    assert.match(renderDiagramFigure(JSON.stringify(model),'en','motion-example'),/data-step-playback/);
    assert.match(renderDiagramSvg(JSON.stringify(model),'light',{phase:'flow'}),/<polyline /);
});

test('motion declarations retain validation and reject duplicate declarations', () => {
    for (const [body,error] of [
        ['motion = []; motion = []; node;',/Duplicate motion/],
        ['motion = [{kind = "flow"; from = "a"; to = "b";}]; row { node a; node b; }',/flow requires/],
        ['motion = [{kind = "copy"; from = "a"; to = "b";}]; node a;',/target/],
        ['motion = [{kind = "move"; from = "a"; to = "b";}]; row { node a; node b; }',/source must leave/]
    ] as const) assert.throws(()=>compileVisuals('diagram "Bad" { '+body+' }'),error);
});


test('chart entries support explicit identities, styles, slices and intervals', () => {
    const pie = compileVisuals('diagram "Distribution" { slider used = 4 in 1..9; style Used { fill = "#64748b"; } chart donut allocation { slice occupied "Used": Used { value = used; } slice free "Free" { value = 10-used; } } }');
    assert.deepEqual(pie.body.slices.map(x=>x.id),['occupied','free']);
    assert.equal(pie.body.slices[0].styleRef,'Used');
    assert.notEqual(renderDiagramSvg(JSON.stringify(pie)),renderDiagramSvg(JSON.stringify(pie),'light',{used:7}));
    const gantt = compileVisuals('diagram "Schedule" { chart gantt schedule { interval build "Build" { start = 0; end = 3; } interval testTask "Test" { start = 3; end = 5; } } }');
    assert.equal(gantt.body.intervals[1].id,'testTask');
    const line = compileVisuals('diagram "Line" { chart line plot { xValues = [0,1]; series signal "Signal" { values = slice([2,3,4],0,2); } } }');
    assert.equal(line.body.series[0].id,'signal');
});

test('chart entry declarations reject invalid kinds, duplicate IDs and mixed data forms', () => {
    for (const body of [
        'chart pie plot { series "A" { values = [1]; } }',
        'chart pie plot { slice a "A" { value = 1; } slice a "B" { value = 2; } }',
        'chart pie plot { slices = []; slice "A" { value = 1; } }',
        'chart gantt plot { interval "A" { start = 0; } }'
    ]) assert.throws(()=>compileVisuals('diagram "Bad" { '+body+' }'));
});


test('numeric helpers compose with computed collections and geometry', () => {
    const model = compileVisuals(`diagram "Helpers" {
        slider progress = 50 in 0..100;
        val sequence = range(0, 5);
        val ordered = sort([9, 2, 1, 2]);
        val result = lerp(20, 100, clamp(progress / 100, 0, 1));
        metric { code = formatNumber(result); }
    }`);
    const source = JSON.stringify(model);
    assert.deepEqual(evaluateExpression(source,{},{$ref:'sequence'}),[0,1,2,3,4]);
    assert.deepEqual(evaluateExpression(source,{},{$ref:'ordered'}),[1,2,2,9]);
    assert.equal(evaluateExpression(source,{progress:25},{$ref:'result'}),40);
    assert.match(renderDiagramSvg(source),/>60<\/text>/);
});

test('qualified endpoints connect nested component instances', () => {
    const model = compileVisuals(`diagram "Pipeline chain" {
        component Stage() { row { node input "Input"; node output "Output"; input.right -> output.left; } }
        component Chain() { column { use Stage first(); use Stage second(); first.output.bottom -> second.input.top; } }
        column {
            use Chain chainA();
            use Chain chainB();
            chainA.second.output.bottom -> chainB.first.input.top;
        }
    }`);
    assert.ok(model.edges.some(edge=>edge.from==='chainA.first.output' && edge.to==='chainA.second.input'));
    assert.ok(model.edges.some(edge=>edge.from==='chainA.second.output' && edge.to==='chainB.first.input'));
    assert.equal(model.edges.length,7);
    assert.match(renderDiagramSvg(JSON.stringify(model)),/Output/);
});

test('qualified endpoints reject missing descendants and non-instance path segments', () => {
    for (const body of [
        'component Stage() { row { node a; } } component Invalid() { row { use Stage stage(); node b; stage.missing.right -> b.left; } } node;',
        'component Invalid() { row { node a; node b; a.missing.right -> b.left; } } node;',
        'component Stage() { row { node a; } } row { use Stage stage(); node b; stage.missing.right -> b.left; }'
    ]) assert.throws(()=>compileVisuals('diagram "Bad" { '+body+' }'));
});

test('endpoint paths allow whitespace and preserve side keywords', () => {
    const model = compileVisuals('diagram "Path" { row { node a; node b; a . right -> b . left; } }');
    assert.equal(model.edges[0].from,'a');
    assert.equal(model.edges[0].to,'b');
    assert.equal(model.edges[0].fromSide,'right');
    assert.equal(model.edges[0].toSide,'left');
});

test('named component arguments bind in declaration order and caller scope', () => {
    const model = compileVisuals(`diagram "Named arguments" {
        val amount = 4;
        component Card(value, factor) { node { code = formatNumber(value * factor); } }
        component Wrapper(value) { row { use Card item(factor: 3, value: value); } }
        column { use Wrapper first(value: amount); use Card second(factor: 5, value: amount); }
    }`);
    const svg = renderDiagramSvg(JSON.stringify(model));
    assert.match(svg,/>12<\/text>/);
    assert.match(svg,/>20<\/text>/);
});

test('named component arguments reject unknown, missing, repeated and mixed arguments', () => {
    for (const [args,error] of [
        ['amount: 1, factor: 2',/Unknown parameter/],
        ['value: 1',/Missing argument factor/],
        ['value: 1, value: 2',/Duplicate argument/],
        ['1, factor: 2',/Expecting/]
    ] as const) assert.throws(()=>compileVisuals('diagram "Bad" { component Card(value, factor) { node; } use Card item('+args+'); }'),error);
    assert.throws(()=>compileVisuals('diagram "Bad" { component Card(value) { node; } component Wrapper() { row { use Card item(other: 1); } } node; }'),/Unknown parameter/);
});


test('explicit range controls preserve labels and custom steps', () => {
    const model = compileVisuals(`diagram "Precision" {
        control measurement "Measurement": number {
            min = 0;
            max = 10;
            step = 0.01;
            default = 2.34;
        }
        control progress "Progress": slider {
            min = 0;
            max = 100;
            step = 5;
            default = 10;
        }
        metric "Result" { code = formatNumber(measurement + progress, 2); }
    }`);
    assert.deepEqual(model.controls.map(({label,step}) => ({label,step})), [
        {label:'Measurement',step:0.01},
        {label:'Progress',step:5}
    ]);
    assert.match(renderDiagramSvg(JSON.stringify(model),'light',{measurement:2.35,progress:15}), /17\\.35/);
    for (const step of ['0','-1','0.03']) {
        assert.throws(() => compileVisuals('diagram "Invalid" { control n: number { min = 0; max = 10; default = 2; step = '+step+'; } node; }'));
    }
});


test('shared declarations synchronize compatible controls across diagrams', () => {
    const origin = JSON.stringify(compileVisuals(`diagram "Input" {
        shared = { scope = "example"; controls = ["count"]; };
        control count "Count": number { min = 0; max = 10; default = 2; }
        metric { code = formatNumber(count); }
    }`));
    const target = JSON.stringify(compileVisuals(`diagram "Output" {
        control count "Value": number { min = 0; max = 10; default = 2; visibleWhen = false; }
        shared = { scope = "example"; controls = ["count"]; };
        metric { code = formatNumber(count); }
    }`));
    assert.deepEqual(getSharedScope(origin),{scope:'example',controls:['count']});
    const updated = projectSharedState(origin,{count:7},target,{count:2},['count']);
    assert.equal(updated?.count,7);
    assert.match(renderDiagramSvg(target,'light',updated),/7/);
});

test('invalid and duplicate shared declarations are rejected', () => {
    for (const declaration of [
        'shared = { scope = "example"; controls = ["missing"]; };',
        'shared = { scope = "example"; controls = ["count", "count"]; };',
        'shared = { scope = "example"; controls = ["count"]; }; shared = { scope = "other"; controls = ["count"]; };',
        'shared = { scope = ""; controls = ["count"]; };'
    ]) assert.throws(() => compileVisuals('diagram "Invalid" { slider count = 2 in 0..10; '+declaration+' node; }'));
});


test('dynamic edges follow control state without changing element identity', () => {
    const model = compileVisuals(`diagram "Ownership" {
        toggle transferred = false;
        edges = transferred ? [
            { from = "second"; to = "resource"; fromSide = "bottom"; toSide = "top"; }
        ] : [
            { from = "first"; to = "resource"; fromSide = "bottom"; toSide = "top"; }
        ];
        column {
            row { node first "First"; node second "Second"; }
            node resource "Resource";
        }
    }`);
    const source = JSON.stringify(model);
    assert.deepEqual(evaluateExpression(source,{transferred:false},model.edges),[
        {from:'first',to:'resource',fromSide:'bottom',toSide:'top'}
    ]);
    assert.deepEqual(evaluateExpression(source,{transferred:true},model.edges),[
        {from:'second',to:'resource',fromSide:'bottom',toSide:'top'}
    ]);
    assert.notEqual(renderDiagramSvg(source,'light',{transferred:false}),renderDiagramSvg(source,'light',{transferred:true}));
});

test('explicit edges reject duplicate declarations and mixed connection syntax', () => {
    for (const body of [
        'edges = []; edges = [];',
        'edges = []; a.bottom -> b.top;',
        'edges = []; column { node a; node b; a.bottom -> b.top; }'
    ]) {
        const elements = body.includes('column') ? '' : ' column { node a; node b; }';
        assert.throws(() => compileVisuals('diagram "Invalid" { '+body+elements+' }'), /Duplicate edges|Cannot combine edges/);
    }
});


test('mask projections preserve editor state and layout', () => {
    const model = compileVisuals(`diagram "Mask" {
        control flags: bits { count = 8; default = 182; }
        control heap: blocks { count = 8; blockBytes = 16; default = 37; }
        column {
            children = [mask(flags, "layout"), mask(heap, "layout")];
        }
    }`);
    const source = JSON.stringify(model);
    assert.deepEqual(model.body.children,[{$mask:'flags',pick:'layout'},{$mask:'heap',pick:'layout'}]);
    const state = {flags:182,heap:37};
    for (const [control,pick,expected] of [
        ['flags','unsigned',182], ['flags','signed',-74], ['flags','binary','0b10110110'], ['flags','hex','0xB6'],
        ['heap','used',48], ['heap','free',80], ['heap','capacity',128]
    ]) assert.equal(evaluateExpression(source,state,{$mask:control,pick}),expected);
    assert.notEqual(renderDiagramSvg(source,'light',state),renderDiagramSvg(source,'light',{flags:0,heap:0}));
    const signed = compileVisuals('diagram "Signed" { control flags: bits { count = 8; default = 182; } metric { code = formatNumber(mask(flags, "signed")); } }');
    assert.deepEqual(signed.body.code,{$format:'number',value:{$mask:'flags',pick:'signed'}});
});

test('mask rejects invalid control references and projection arguments', () => {
    for (const expression of ['mask(flags)', 'mask(flags, "invalid")', 'mask(flags, flags)', 'mask("flags", "signed")', 'mask(count, "signed")', 'mask(missing, "layout")']) {
        assert.throws(() => compileVisuals('diagram "Invalid" { control flags: bits { count = 8; default = 0; } slider count = 1 in 0..10; text { text = '+expression+'; } }'), /mask|projection/i);
    }
});


test('number editor projections preserve dimensions, values and visual windows', () => {
    const model = compileVisuals(`diagram "Matrix" {
        control values: matrix { maxRows = 4; maxColumns = 4; default = [[1,2,3],[4,5,6]]; }
        val total = numbers(values, "sum");
        val windowed = numbers(values, "grid", 1, 1);
        column {
            children = [numbers(values, "grid"), numbers(values, "transpose")];
        }
    }`);
    assert.deepEqual(model.data.windowed,{$numbers:'values',pick:'grid',rowOffset:1,columnOffset:1});
    assert.deepEqual(model.body.children,[{$numbers:'values',pick:'grid'},{$numbers:'values',pick:'transpose'}]);
    const source = JSON.stringify(model);
    const state = {values:[[1,2,3],[4,5,6]]};
    for (const [pick,expected] of [['rows',2],['columns',3],['length',6],['sum',21]]) {
        assert.equal(evaluateExpression(source,state,{$numbers:'values',pick}),expected);
    }
    const windowed = evaluateExpression(source,state,model.data.windowed);
    assert.equal(windowed.children[0].children[0].code,'[1,1]');
    assert.equal(windowed.children[0].children[0].text,'5');
    assert.notEqual(renderDiagramSvg(source,'light',state),renderDiagramSvg(source,'light',{values:[[9,8]]}));
});

test('number editor projections support arrays and reject invalid calls', () => {
    const model = compileVisuals('diagram "Array" { control values: array { default = [[1,2,3]]; } column { children = [numbers(values, "grid")]; } }');
    assert.deepEqual(model.body.children,[{$numbers:'values',pick:'grid'}]);
    for (const expression of ['numbers(values)', 'numbers(values, "invalid")', 'numbers(values, count)', 'numbers("values", "sum")', 'numbers(count, "sum")', 'numbers(missing, "grid")', 'numbers(values, "grid", 0, 0, 0)']) {
        assert.throws(() => compileVisuals('diagram "Invalid" { control values: array { default = [[1]]; } slider count = 1 in 0..10; text { text = '+expression+'; } }'), /numbers|projection/i);
    }
});


test('field editor projections compute natural layout and declaration text', () => {
    const model = compileVisuals(`diagram "Structure" {
        control members: fields {
            types = [{ name = "byte"; size = 1; alignment = 1; }, { name = "int"; size = 4; alignment = 4; }];
            default = [{ name = "tag"; type = "byte"; }, { name = "value"; type = "int"; }];
        }
        val descriptors = fields(members);
        val size = layout(descriptors, "size");
        val alignment = layout(descriptors, "alignment");
        val padding = layout(descriptors, "padding");
        val declarations = fieldCode(members);
        column {
            memoryLayout { segments = layout(descriptors, "segments"); }
            code { code = declarations; }
        }
    }`);
    assert.deepEqual(model.data.descriptors,{$fields:'members'});
    assert.deepEqual(model.data.declarations,{$fieldCode:'members'});
    assert.deepEqual(model.data.size,{$layout:{$ref:'descriptors'},pick:'size'});
    const source = JSON.stringify(model);
    const state = {members:[{name:'tag',type:'byte'},{name:'value',type:'int'}]};
    assert.equal(evaluateExpression(source,state,model.data.size),8);
    assert.equal(evaluateExpression(source,state,model.data.alignment),4);
    assert.equal(evaluateExpression(source,state,model.data.padding),3);
    assert.equal(evaluateExpression(source,state,model.data.declarations),'    byte tag;\n    int value;');
    assert.equal(evaluateExpression(source,{members:[{name:'tag',type:'byte'}]},model.data.size),1);
    assert.notEqual(renderDiagramSvg(source,'light',state),renderDiagramSvg(source,'light',{members:[{name:'tag',type:'byte'}]}));
});

test('layout accepts literal field arrays and rejects invalid projections', () => {
    const model = compileVisuals('diagram "Literal" { val size = layout([{ name = "value"; size = 4; alignment = 4; }], "size"); metric { code = formatNumber(size); } }');
    assert.equal(evaluateExpression(JSON.stringify(model),{},model.data.size),4);
    for (const expression of ['fields()', 'fields(count)', 'fieldCode("count")', 'fieldCode(missing)', 'layout([], "invalid")', 'layout([], count)', 'layout([])']) {
        assert.throws(() => compileVisuals('diagram "Invalid" { slider count = 1 in 0..10; text { text = '+expression+'; } }'), /fields|fieldCode|layout/i);
    }
});
