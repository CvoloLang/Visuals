import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderDiagramSvg, renderDiagramFigure, renderDiagramView } from '../../../packages/visuals/src/index.ts';
import { extractDiagrams } from '../../export-diagrams.mjs';

const example = {
  title: 'Transfer', caption: 'No duplicate resource',
  body: { kind: 'column', gap: 28, children: [
    { kind: 'node', id: 'a', code: 'first', moved: true, text: 'Moved' },
    { kind: 'node', id: 'b', title: 'Resource', tone: 'owner' }
  ] },
  edges: [{ from: 'a', to: 'b' }]
};
const source = JSON.stringify(example);

test('standalone SVG has fixed theme, dimensions, accessible title and an arrow', () => {
  const svg = renderDiagramSvg(source);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, /viewBox="0 0 \d+ \d+"/);
  assert.match(svg, /<title>Transfer<\/title>/);
  assert.match(svg, /stroke-dasharray="6 4"/);
  assert.match(svg, /text-decoration="line-through"/);
  assert.match(svg, /<polygon/);
  assert.ok(!svg.includes('var(--'));
  assert.notEqual(svg, renderDiagramSvg(source, 'dark'));
  assert.equal(svg, renderDiagramSvg(source));
});

test('group headings honor explicit alignment and preserve the default start alignment', () => {
  const cases = [
    [undefined, 'start', 12],
    ['start', 'start', 12],
    ['center', 'middle', 120],
    ['end', 'end', 228]
  ];
  for (const [textAlign, anchor, offset] of cases) {
    const source = JSON.stringify({
      body: { kind: 'group', title: 'Group heading', width: 240,
        style: { padding: 12, radius: 13, textAlign },
        children: [{ kind: 'node', title: 'Child' }] }
    });
    const variants = [renderDiagramSvg(source, 'light'), renderDiagramSvg(source, 'dark'), renderDiagramView(source).svg];
    for (const svg of variants) {
      const frame = svg.match(/<rect x="([^"]+)" y="[^"]+" width="240" height="[^"]+" rx="13"/);
      const heading = svg.match(/<text x="([^"]+)"[^>]*text-anchor="([^"]+)"[^>]*>Group heading<\/text>/);
      assert.ok(frame, 'group frame');
      assert.ok(heading, 'group heading');
      assert.equal(Number(heading[1]), Number(frame[1]) + offset, String(textAlign));
      assert.equal(heading[2], anchor, String(textAlign));
    }
  }
});

test('embedded figure uses theme variables and exports both standalone SVG variants', () => {
  const figure = renderDiagramFigure(source, 'ru', 'sample');
  assert.match(figure, /var\(--book-diagram-owner/);
  assert.match(figure, /SVG \(светлая\)/);
  const links = [...figure.matchAll(/href="data:image\/svg\+xml;charset=utf-8,([^"]+)"/g)];
  assert.equal(links.length, 2);
  assert.equal(decodeURIComponent(links[0][1]), renderDiagramSvg(source, 'light'));
  assert.equal(decodeURIComponent(links[1][1]), renderDiagramSvg(source, 'dark'));
});

test('author-supplied text is escaped and schema rejects injection or invalid edges', () => {
  const dangerous = JSON.stringify({ body: { kind: 'node', title: '<script>&"' } });
  assert.match(renderDiagramSvg(dangerous), /&lt;script&gt;&amp;&quot;/);
  assert.ok(!renderDiagramSvg(dangerous).includes('<script>'));
  assert.throws(() => renderDiagramSvg('not JSON'), /Diagram:/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'node', onload: 'alert(1)' } })), /unknown property/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ ...example, edges: [{ from: 'a', to: 'missing' }] })), /unknown id/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'row', children: [
    { kind: 'node', id: 'x' }, { kind: 'node', id: 'x' }
  ] } })), /duplicate id/);
});

test('markup escaping preserves the established HTML and SVG entity encodings', async () => {
  const { escapeHtml, escapeXml } = await import('../../../packages/visuals/src/markup.ts');
  const value = '<&>"\x27';
  assert.equal(escapeHtml(value), '&lt;&amp;&gt;&quot;&#39;');
  assert.equal(escapeXml(value), '&lt;&amp;&gt;&quot;&apos;');
  const svg = renderDiagramSvg(JSON.stringify({ body: { kind: 'node', title: value } }));
  assert.match(svg, /&lt;&amp;&gt;&quot;&apos;/);
});

test('export extracts only actual diagram fences, not examples inside other fences', () => {
  const tick = String.fromCharCode(96);
  const fence = tick.repeat(3);
  const outer = tick.repeat(4);
  const markdown = [outer + 'markdown', fence + 'diagram', source, fence, outer,
    '~~~diagram', source, '~~~', fence + 'diagram', source, fence].join('\n');
  assert.deepEqual(extractDiagrams(markdown).map((item) => item.source), [source, source]);
  assert.throws(() => extractDiagrams(fence + 'diagram\n' + source), /Unclosed/);
});

for (const lang of ['ru', 'en']) {
  test('all authoring examples render in both themes (' + lang + ')', async () => {
    const filename = new URL('../../../src/content/main/' + lang + '/authoring/03-visuals/3-1-diagrams.md', import.meta.url);
    const blocks = extractDiagrams(await readFile(filename, 'utf8'));
    assert.equal(blocks.length, 4);
    for (const block of blocks) {
      for (const theme of ['light', 'dark']) {
        assert.match(renderDiagramSvg(block.source, theme), /<\/svg>$/);
      }
    }
  });
}

test('short labels are not split across lines', () => {
  const svg = renderDiagramSvg(JSON.stringify({title:'Жизненный цикл экземпляра',body:{kind:'column',children:[{kind:'node',title:'Конструктор'},{kind:'node',title:'Экземпляр'},{kind:'node',title:'Деструктор'}]}}));
  assert.match(svg, />Деструктор<\/text>/);
  assert.match(svg, />Жизненный цикл экземпляра<\/text>/);
});

test('hex colors, opacity and edge styles are validated and exported', () => {
 const svg = renderDiagramSvg(JSON.stringify({body:{kind:'node',title:'Custom',style:{fill:'#12345680',stroke:'#abc',fillOpacity:0.4,radius:12}}}));
 assert.match(svg,/fill="#12345680" fill-opacity="0.4"/);
 for (const fill of ['url(javascript:alert(1))', '#12345', '#xyz', '#123456789', '#abc\n', null, 123]) {
   assert.throws(() => renderDiagramSvg(JSON.stringify({body:{kind:'node',style:{fill}}})), /style\.fill: expected a hex color/);
 }
 for (const fill of ['#abc', '#abcd', '#123456', '#12345680']) {
   assert.ok(renderDiagramSvg(JSON.stringify({body:{kind:'node',style:{fill}}})).includes('fill="' + fill + '"'));
 }
});

test('memory strip preserves byte proportions and padding', () => {
 const svg=renderDiagramSvg(JSON.stringify({body:{kind:'memory-layout',scale:32,segments:[{name:'K',bytes:1},{name:'Padding',bytes:3,padding:true},{name:'Value',bytes:4}]}}));
 assert.match(svg,/width="32" height="54"/); assert.match(svg,/width="96" height="54"/); assert.match(svg,/width="128" height="54"/); assert.match(svg,/stroke-dasharray="5 3"/);
});

test('interactive controls resolve safe numeric expressions and export selected state', () => {
  const source = JSON.stringify({controls:[{kind:'slider',id:'count',label:'Count',min:1,max:100,default:10}],
    body:{kind:'bar',title:{$format:'bytes',value:{$op:'mul',args:[{$var:'count'},4]}},value:{$var:'count'},max:100}});
  assert.match(renderDiagramSvg(source,'light',{count:20}),/>80 B<\/text>/);
  assert.match(renderDiagramFigure(source,'en','interactive'),/type="range"/);
  assert.throws(()=>renderDiagramSvg(source,'light',{count:101}),/invalid value/);
});

test('natural alignment inserts internal and trailing padding', async () => {
  const { computeMemoryLayout } = await import('../../../packages/visuals/src/index.ts');
  const fields = [{name:'Kind',size:1,alignment:1},{name:'Value',size:4,alignment:4},{name:'Flags',size:1,alignment:1}];
  const before = computeMemoryLayout(fields);
  const after = computeMemoryLayout([fields[1],fields[0],fields[2]]);
  assert.deepEqual([before.size,before.alignment,before.padding],[12,4,6]);
  assert.deepEqual([after.size,after.alignment,after.padding],[8,4,2]);
  assert.deepEqual(before.segments.map(s=>s.bytes),[1,3,4,1,3]);
  assert.throws(()=>computeMemoryLayout([{name:'Bad',size:4,alignment:3}]),/alignment/);
});

test('named data expressions can be reused and cycles are rejected', async () => {
  const { materializeDiagram } = await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({data:{n:4,total:{$op:'mul',args:[{$ref:'n'},2]}},body:{kind:'node',code:{$format:'bytes',value:{$ref:'total'}}}});
  assert.equal(JSON.parse(materializeDiagram(source)).body.code,'8 B');
  assert.throws(()=>materializeDiagram(JSON.stringify({data:{a:{$ref:'b'},b:{$ref:'a'}},body:{$ref:'a'}})),/cyclic/);
});

for (const lang of ['ru','en']) {
  test('visual gallery renders finite states and slider endpoints (' + lang + ')', async () => {
    const { getVariants, getControls } = await import('../../../packages/visuals/src/index.ts');
    const filename = new URL('../../../src/content/main/' + lang + '/authoring/03-visuals/3-2-interactive-diagrams.md',import.meta.url);
    const blocks = extractDiagrams(await readFile(filename,'utf8'));
    assert.equal(blocks.length,9);
    for (const block of blocks) {
      for (const state of getVariants(block.source)) {
        const states = [state, ...getControls(block.source).filter(c=>c.kind==='slider').flatMap(c=>[
          {...state,[c.id]:c.min},{...state,[c.id]:c.max}])];
        for (const variant of states) for (const theme of ['light','dark']) {
          assert.match(renderDiagramSvg(block.source,theme,variant),/<\/svg>$/);
        }
      }
      assert.match(renderDiagramFigure(block.source,lang,'gallery'),/<figure/);
    }
  });
}

test('standalone page contains controls, inline SVG, and an isolated runtime', async () => {
  const { composeStandaloneHtml } = await import('../../export-diagram-html.mjs');
  const diagram = JSON.stringify({controls:[{kind:'tabs',id:'x',label:'State',options:[{label:'A',value:'a'},{label:'B',value:'b'}],default:'a'}],
    body:{kind:'node',title:{$var:'x'}}});
  const page = composeStandaloneHtml([renderDiagramFigure(diagram,'en','1')],'.book-diagram{}','/* </script> */','en');
  assert.match(page,/<!doctype html>/);
  assert.match(page,/data-diagram-source=/);
  assert.match(page,/type="radio"/);
  assert.match(page,/<svg /);
  assert.ok(!page.includes('src="http'));
  assert.equal((page.match(/<\/script>/gi) ?? []).length,1);
});

test('monospace text preserves indentation and table column alignment', () => {
  const svg = renderDiagramSvg(JSON.stringify({body:{kind:'node',code:'int X;\n    int Y;'}}));
  assert.match(svg,/xml:space="preserve"/);
  assert.match(svg,/>    int Y;<\/text>/);
  const table = renderDiagramSvg(JSON.stringify({body:{kind:'table',widths:[70,70],rows:[['Field','Size'],['A long field name',4],['X',8]]}}));
  assert.match(table,/text-anchor="end"/);
  assert.match(table,/text-anchor="start"/);
});

test('diagram technical actions are in a top disclosure with portable downloads', () => {
  for (const context of ['ru', 'en']) {
    const figure = renderDiagramFigure(source, context, 'toolbar');
    assert.match(figure, /<details class="book-diagram-menu">/);
    assert.match(figure, /<summary aria-label="[^"]+"/);
    assert.ok(figure.indexOf('book-diagram-toolbar') < figure.indexOf('book-diagram-scroll'));
    assert.equal((figure.match(/data-diagram-export=/g) ?? []).length, 2);
    assert.match(figure, /<button type="button" data-diagram-size>/);
    assert.match(figure, /class="book-diagram-show-native"/);
    assert.match(figure, /class="book-diagram-show-fit"/);
    assert.ok(!figure.includes('book-diagram-actions'));
    assert.match(figure, /class="book-diagram-scroll" role="region" tabindex="0"/);
  }
});

test('embedded title is in the toolbar while portable SVG keeps its visible heading', () => {
  const input = JSON.stringify({
    title: {$concat: ['Entity<Player, ', {$var:'history'}, '>']},
    controls: [{kind:'tabs', id:'history', label:'History', options:[
      {label:'true',value:'true'},{label:'false',value:'false'}
    ],default:'true'}],
    body:{kind:'node',title:'Resource'}
  });
  const figure = renderDiagramFigure(input,'en','title');
  assert.match(figure,/data-diagram-title[^>]*>Entity&lt;Player, true&gt;<\/div>/);
  assert.ok(figure.indexOf('data-diagram-title') < figure.indexOf('book-diagram-controls'));
  const view = renderDiagramView(input,{history:'false'});
  assert.equal(view.title,'Entity<Player, false>');
  assert.match(view.svg,/<title>Entity&lt;Player, false&gt;<\/title>/);
  assert.doesNotMatch(view.svg,/<text[^>]*>Entity&lt;Player, false&gt;<\/text>/);
  assert.match(renderDiagramSvg(input,'light',{history:'false'}),/<text[^>]*>Entity&lt;Player, false&gt;<\/text>/);
  assert.match(renderDiagramFigure(JSON.stringify({body:{kind:'node',title:'A'}}),'ru','untitled'),/data-diagram-title[^>]*>Схема<\/div>/);
});

test('every diagram has a source view with escaped original Markdown', () => {
  const input = JSON.stringify({title:'<Demo>',body:{kind:'node',code:'a < b && c > d'}},null,2);
  const figure = renderDiagramFigure(input,'en','source');
  assert.match(figure, /data-diagram-open-source/);
  assert.match(figure, /<dialog class="book-diagram-source-dialog"/);
  assert.doesNotMatch(figure, /data-diagram-view=|data-diagram-panel=/);
  assert.match(figure, /data-diagram-copy/);
  assert.match(figure, /data-diagram-markdown>\x60\x60\x60diagram\n/);
  assert.match(figure, /a &lt; b &amp;&amp; c &gt; d/);
  assert.ok(!figure.includes('<Demo>'));
});

test('figure alignment is optional, validated and independent of SVG geometry', () => {
  const base = {body:{kind:'node',title:'Example'}};
  const original = renderDiagramSvg(JSON.stringify(base));
  for (const align of ['left','center','right']) {
    const input = JSON.stringify({...base,align});
    assert.ok(renderDiagramFigure(input,'en','align').includes('data-diagram-align="' + align + '"'));
    assert.equal(renderDiagramSvg(input),original);
  }
  assert.doesNotMatch(renderDiagramFigure(JSON.stringify(base),'en','default'),/data-diagram-align=/);
  assert.throws(()=>renderDiagramSvg(JSON.stringify({...base,align:'invalid'})),/root.align/);
});

test('arrow endpoints have a gap from both nodes; zero gap keeps contact', () => {
  const body = {kind:'column',gap:38,children:[
    {kind:'node',id:'a',title:'A',width:120,height:60},
    {kind:'node',id:'b',title:'B',width:120,height:60}
  ]};
  const render = (edge) => renderDiagramSvg(JSON.stringify({body,edges:[{from:'a',to:'b',...edge}]}));
  const endpoints = (svg) => {
    const line = svg.match(/<polyline points="([^"]+)"/)[1];
    const arrow = svg.match(/<polygon points="([^"]+)"/)[1];
    return [Number(line.split(' ')[0].split(',')[1]), Number(arrow.split(' ')[0].split(',')[1])];
  };
  const touching = endpoints(render({gap:0}));
  assert.deepEqual(endpoints(render({})),[touching[0]+5,touching[1]-5]);
  assert.deepEqual(endpoints(render({gap:8})),[touching[0]+8,touching[1]-8]);
  assert.throws(()=>render({gap:-1}),/edge.gap/);
});

test('straight arrows pass behind unframed annotations without crossing their text', () => {
  const body = {kind:'column',gap:20,children:[
    {kind:'node',id:'a',title:'A',width:160},
    {kind:'text',text:'A wide annotation'},
    {kind:'node',id:'b',title:'B',width:160}
  ]};
  for (const theme of ['light','dark','book']) {
    const svg = renderDiagramSvg(JSON.stringify({body,edges:[{from:'a',to:'b'}]}),theme);
    const shafts = [...svg.matchAll(/<polyline points="([^"]+)"/g)].map(m=>m[1].split(' ').map(p=>p.split(',').map(Number)));
    assert.equal(shafts.length,2);
    assert.equal(new Set(shafts.flat().map(p=>p[0])).size,1);
    assert.ok(shafts[0].at(-1)[1] < shafts[1][0][1]);
    assert.match(svg,/<polygon /);
  }
});

test('framed nodes remain hard routing obstacles', () => {
  const body = {kind:'column',gap:30,children:[
    {kind:'node',id:'a',title:'A',width:160},
    {kind:'node',title:'Obstacle',width:160},
    {kind:'node',id:'b',title:'B',width:160}
  ]};
  const svg = renderDiagramSvg(JSON.stringify({body,edges:[{from:'a',to:'b'}]}));
  const shafts = [...svg.matchAll(/<polyline points="([^"]+)"/g)];
  assert.equal(shafts.length,1);
  assert.ok(new Set(shafts[0][1].split(' ').map(p=>p.split(',')[0])).size>1);
});

test('step controls preserve order and export each selected state', async () => {
  const { getVariants } = await import('../../../packages/visuals/src/index.ts');
  const input = JSON.stringify({controls:[{kind:'steps',id:'step',label:'Transfer',options:[
    {label:'Before',value:'before'},{label:'After',value:'after'}],default:'before'}],
    body:{kind:'node',title:{$switch:'step',cases:{before:'First owner',after:'Second owner'}}}});
  const figure = renderDiagramFigure(input,'en','steps');
  assert.match(figure,/data-diagram-step="-1"[^>]* disabled/);
  assert.match(figure,/data-diagram-step-count aria-live="polite">1 \/ 2/);
  assert.deepEqual(getVariants(input).map(s=>s.step),['before','after']);
  assert.match(renderDiagramSvg(input,'dark',{step:'after'}),/>Second owner<\/text>/);
  assert.throws(()=>renderDiagramSvg(input,'dark',{step:'bad'}),/invalid option/);
});

test('elbow routing reserves space for the arrowhead before the target', () => {
  const body = {kind:'column',gap:64,children:[
    {kind:'row',gap:100,children:[{kind:'node',id:'first',width:220,title:'First'},{kind:'node',id:'second',width:220,title:'Second'}]},
    {kind:'node',id:'target',width:300,title:'Resource'}
  ]};
  const svg = renderDiagramSvg(JSON.stringify({body,edges:[{from:'first',to:'target',fromSide:'bottom',toSide:'top'}]}));
  const points = svg.match(/<polyline points="([^"]+)"/)[1].split(' ').map(p=>p.split(',').map(Number));
  const tip = svg.match(/<polygon points="([^"]+)"/)[1].split(' ').map(p=>p.split(',').map(Number));
  assert.equal(tip[0][1] - tip[1][1],9);
  assert.equal(points.at(-1)[0],points.at(-2)[0]);
  assert.ok(points.at(-1)[1] - points.at(-2)[1] >= 8);
});

for (const lang of ['ru','en']) {
  test('step-by-step authoring example renders all states (' + lang + ')', async () => {
    const { getVariants } = await import('../../../packages/visuals/src/index.ts');
    const url = new URL('../../../src/content/main/' + lang + '/authoring/03-visuals/3-3-step-diagrams.md',import.meta.url);
    const [block] = extractDiagrams(await readFile(url,'utf8'));
    assert.equal(getVariants(block.source).length,3);
    for (const state of getVariants(block.source)) {
      for (const theme of ['light','dark']) assert.match(renderDiagramSvg(block.source,theme,state),/<\/svg>$/);
    }
    assert.match(renderDiagramFigure(block.source,lang,'steps'),/data-diagram-step-count/);
  });
}

test('combined views and exports preserve independent SVG output for each state and window', async () => {
  const { buildDiagramViews } = await import('../../../packages/visuals/src/render/document.ts');
  const { renderDiagramExports, renderDiagramView } = await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({
    title: { $concat: ['Window ', { $var: 'step' }] },
    caption: 'An edge and an independently paged array.',
    controls: [
      { kind: 'number', id: 'step', label: 'Step', min: 0, max: 2, default: 0 },
      { kind: 'array', id: 'array', label: 'Array', default: [Array.from({ length: 15 }, (_, index) => index)] }
    ],
    body: { kind: 'column', children: [
      { kind: 'node', id: 'first', title: 'Source' },
      { kind: 'node', id: 'second', title: 'Target' },
      { $numbers: 'array', pick: 'grid' }
    ] },
    edges: [{ from: 'first', to: 'second' }]
  });
  for (const step of [0, 1, 2]) {
    const state = { step };
    const windows = { array: { rowOffset: 0, columnOffset: step === 0 ? 0 : 12 } };
    const { embedded, portable } = buildDiagramViews(source, state, windows);
    assert.equal(embedded.svg('book'), renderDiagramView(source, state, windows).svg);
    const exports = renderDiagramExports(source, state, windows);
    for (const theme of ['light', 'dark']) {
      assert.equal(portable.svg(theme), renderDiagramSvg(source, theme, state, windows));
      assert.equal(exports[theme], portable.svg(theme));
    }
    assert.ok(portable.height > embedded.height);
    assert.equal(portable.width, embedded.width);
    assert.equal(embedded.svg('book'), renderDiagramView(source, state, windows).svg);
  }
});

test('semantic motion metadata is embedded-only and the flow route uses routed geometry', async () => {
  const { renderDiagramView, renderDiagramSvg } = await import('../../../packages/visuals/src/index.ts');
  const body = { kind: 'row', gap: 80, children: [
    { kind: 'node', id: 'a', title: 'Source' },
    { kind: 'node', id: 'b', title: 'Target' }
  ] };
  const plain = { body, edges: [{ from: 'a', to: 'b' }] };
  const document = { ...plain, motion: [{ kind: 'flow', from: 'a', to: 'b' }] };
  const source = JSON.stringify(document);
  const embedded = renderDiagramView(source).svg;
  assert.match(embedded, /data-visual-motion="/);
  assert.match(embedded, /data-visual-flow-path="[\d., -]+"/);
  for (const theme of ['light', 'dark']) {
    assert.equal(renderDiagramSvg(source, theme), renderDiagramSvg(JSON.stringify(plain), theme));
  }
  assert.throws(() => renderDiagramSvg(JSON.stringify({ ...document, edges: [...plain.edges, ...plain.edges] })), /unambiguous directed edge/);
});

test('vertical memory preserves byte proportions, offsets, segment IDs and label clearance', async () => {
  const { renderDiagramView } = await import('../../../packages/visuals/src/index.ts');
  const body = { kind: 'memory-layout', id: 'memory', orientation: 'vertical', scale: 20,
    segments: [{ id: 'tag', name: 'Tag', bytes: 1 }, { id: 'pad', name: 'Padding', bytes: 3, padding: true },
      { id: 'value', name: 'Value', bytes: 4 }] };
  const source = JSON.stringify({ body });
  const view = renderDiagramView(source).svg;
  const rectangles = [...view.matchAll(/data-visual-key="segment:memory:[^"]+"[^>]*>.*?<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)].map(match => match.slice(1).map(Number));
  assert.equal(rectangles.length, 3);
  assert.deepEqual(rectangles.map(rect => rect[3]), [20, 60, 80]);
  assert.equal(new Set(rectangles.map(rect => rect[0])).size, 1);
  assert.equal(rectangles[1][1], rectangles[0][1] + rectangles[0][3]);
  assert.equal(rectangles[2][1], rectangles[1][1] + rectangles[1][3]);
  for (const theme of ['light', 'dark']) {
    const svg = renderDiagramSvg(source, theme);
    assert.match(svg, /Padding · 3 B/);
    assert.match(svg, /stroke-dasharray="5 3"/);
    assert.match(svg, /text-anchor="end"[^>]*>8<\/text>/);
  }
  const horizontal = { ...body };
  delete horizontal.orientation;
  assert.equal(renderDiagramSvg(JSON.stringify({ body: horizontal })),
    renderDiagramSvg(JSON.stringify({ body: { ...horizontal, orientation: 'horizontal' } })));
});

test('vertical bar fills from the bottom including an empty state', () => {
  const render = value => renderDiagramSvg(JSON.stringify({ body: { kind: 'bar', orientation: 'vertical', value, max: 4, height: 224 } }));
  for (const value of [0, 1, 4]) {
    const rects = [...render(value).matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)].map(match => match.slice(1).map(Number));
    const [track, fill] = rects.slice(-2);
    assert.equal(fill[3], track[3] * value / 4);
    assert.equal(fill[1] + fill[3], track[1] + track[3]);
  }
});

test('authored grid aligns columns and retains the final incomplete row', async () => {
  const { parse } = await import('../../../packages/visuals/src/render/parse.ts');
  const { measure } = await import('../../../packages/visuals/src/render/layout.ts');
  const { materializeDiagram } = await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({ body: { kind: 'grid', columns: 2, gap: 12, title: 'Grid', children: [
    { kind: 'node', title: 'A', width: 90, height: 50 },
    { kind: 'node', title: 'B', width: 160, height: 80 },
    { kind: 'node', title: 'C', width: 120, height: 40 },
    { kind: 'node', title: 'D', width: 90, height: 50 },
    { kind: 'node', title: 'E', width: 80, height: 40 }
  ] } });
  const layout = measure(parse(materializeDiagram(source)).body);
  const [a, b, c, d, e] = layout.children.map(child => child.bounds);
  assert.equal(a.x, c.x);
  assert.equal(a.x, e.x);
  assert.equal(b.x, d.x);
  assert.equal(a.w, b.w);
  assert.equal(a.h, b.h);
  assert.ok(c.y >= a.y + a.h + 12);
  assert.ok(e.y >= c.y + c.h + 12);
  assert.ok(a.y > 0, 'header reserves space');
  assert.equal(layout.lines[0].value, 'Grid');
  assert.match(renderDiagramSvg(source), />Grid<\/text>/);
});

test('grid supports mixed intrinsic cells and twelve tracks without clipping', async () => {
  const { parse } = await import('../../../packages/visuals/src/render/parse.ts');
  const { measure } = await import('../../../packages/visuals/src/render/layout.ts');
  const { materializeDiagram } = await import('../../../packages/visuals/src/index.ts');
  const source = JSON.stringify({ body: { kind: 'grid', columns: 12, children: [
    { kind: 'icon', icon: 'check', width: 24, height: 24 },
    ...Array.from({ length: 11 }, (_, i) => ({ kind: 'node', title: String(i), width: 52 }))
  ] } });
  const layout = measure(parse(materializeDiagram(source)).body);
  assert.equal(layout.children.length, 12);
  assert.equal(layout.children[0].bounds.w, 24);
  assert.equal(layout.children[0].bounds.h, 24);
  assert.ok(layout.children.at(-1).bounds.x > layout.children[0].bounds.x);
  assert.match(renderDiagramSvg(source), /<\/svg>$/);
});

test('viewport controls are opt-in HTML and never enter the portable SVG', () => {
  const source = JSON.stringify({ body: { kind: 'node', title: 'Sample' } });
  for (const locale of ['en', 'ru']) {
    const figure = renderDiagramFigure(source, locale, 'viewport');
    assert.match(figure, /data-diagram-viewport-action="open"/);
    assert.match(figure, /class="book-diagram-view-controls"[^>]* hidden>/);
    for (const action of ['in', 'out', 'reset', 'fullscreen', 'close']) {
      assert.ok(figure.includes('data-diagram-viewport-action="' + action + '"'));
    }
    assert.doesNotMatch(figure, /data-diagram-explore=/);
  }
  assert.doesNotMatch(renderDiagramSvg(source), /data-diagram-viewport-action|diagram-zoom/);
});

test('adjacent memory outlines do not cover a selected segment border', async () => {
  const { renderDiagramView } = await import('../../../packages/visuals/src/index.ts');
  for (const orientation of ['horizontal', 'vertical']) {
    const source = JSON.stringify({ body: { kind: 'memory-layout', id: 'memory', orientation, scale: 40,
      segments: [
        { id: 'integer', name: 'Integer', bytes: 4, tone: 'owner', description: 'Integer' },
        { id: 'floating', name: 'Floating', bytes: 4, description: 'Floating' }
      ] } });
    const svg = renderDiagramView(source).svg;
    const rects = [...svg.matchAll(/data-visual-key="segment:memory:[^"]+"[^>]*>.*?<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)].map(match => match.slice(1).map(Number));
    assert.equal(rects.length, 2);
    const axis = orientation === 'horizontal' ? 0 : 1;
    const gap = rects[1][axis] - rects[0][axis] - rects[0][axis + 2];
    assert.equal(gap, 0, 'byte intervals remain contiguous');
    assert.equal([...svg.matchAll(/style="clip-path:inset\(0\) fill-box"/g)].length, 2);
    assert.ok(Math.abs(rects[1][axis] + rects[1][axis + 2] - rects[0][axis] - 320) < .001);
  }
});

test('plot headings reserve enough width for unbroken text and code in both orientations', async () => {
  const { parse } = await import('../../../packages/visuals/src/render/parse.ts');
  const { measure, textWidth } = await import('../../../packages/visuals/src/render/layout.ts');
  for (const orientation of ['horizontal', 'vertical']) {
    for (const body of [
      { kind: 'memory-layout', segments: [{ bytes: 1 }], scale: 4 },
      { kind: 'bar', value: 1, max: 2 }
    ]) {
      const element = { ...body, orientation, title: 'VeryLongUnbrokenMemoryIdentifier', code: '0123456789'.repeat(5) };
      const layout = measure(parse(JSON.stringify({ body: element })).body);
      for (const line of layout.lines) assert.ok(textWidth(line.value, line.size, line.mono) <= layout.bounds.w - 24);
      assert.match(renderDiagramSvg(JSON.stringify({ body: element })), /<\/svg>$/);
    }
  }
});

test('stretch preserves the supported column and group contracts', async () => {
  const { parse } = await import('../../../packages/visuals/src/render/parse.ts');
  const { measure } = await import('../../../packages/visuals/src/render/layout.ts');
  const children = [{ kind: 'node', title: 'A', height: 60 }, { kind: 'node', title: 'B', height: 100 }];
  for (const kind of ['column', 'group']) {
    const layout = measure(parse(JSON.stringify({ body: { kind, stretch: true, gap: 16, width: 360, children } })).body);
    const [a, b] = layout.children.map(child => child.bounds);
    assert.equal(a.w, b.w);
    assert.equal(a.x, b.x);
    assert.ok(b.y >= a.y + a.h + 16);
    assert.ok(b.x + b.w <= layout.bounds.w);
    assert.ok(b.y + b.h <= layout.bounds.h);
  }
  assert.throws(() => parse(JSON.stringify({ body: { kind: 'row', stretch: true, children } })), /stretch requires a column or group/);
});

test('contiguous cells retain their intrinsic widths and share a height', async () => {
  const { parse } = await import('../../../packages/visuals/src/render/parse.ts');
  const { measure } = await import('../../../packages/visuals/src/render/layout.ts');
  const layout = measure(parse(JSON.stringify({ body: { kind: 'cells', children: [
    { kind: 'node', title: 'A', width: 120, height: 60 },
    { kind: 'node', title: 'B', width: 180, height: 100 }
  ] } })).body);
  const [a, b] = layout.children.map(child => child.bounds);
  assert.equal(a.w, 120);
  assert.equal(b.w, 180);
  assert.equal(a.h, 100);
  assert.equal(b.h, 100);
  assert.equal(a.y, b.y);
  assert.equal(a.x + a.w, b.x);
});

test('grid headings reserve width independently of the cells', async () => {
  const { parse } = await import('../../../packages/visuals/src/render/parse.ts');
  const { measure, textWidth } = await import('../../../packages/visuals/src/render/layout.ts');
  const layout = measure(parse(JSON.stringify({ body: { kind: 'grid', columns: 2,
    title: 'VeryLongUnbrokenGridHeadingIdentifier', children: [
      { kind: 'node', title: 'A' }, { kind: 'node', title: 'B' }
    ] } })).body);
  assert.ok(textWidth(layout.lines[0].value, layout.lines[0].size, false) <= layout.bounds.w);
  assert.ok(layout.children[0].bounds.y >= 22);
});


test('figure translations are isolated and escaped', () => {
  const source = JSON.stringify({body:{kind:'node',title:'A'}});
  const de = renderDiagramFigure(source, {locale:'de',messages:{diagramActions:'Aktionen "<test>"',viewSource:'Quelltext'}}, 'de');
  assert.match(de, /Aktionen &quot;&lt;test&gt;&quot;/);
  assert.match(de, /Quelltext/);
  assert.match(de, /Download SVG/);
  assert.match(renderDiagramFigure(source,'ru','ru'), /Действия со схемой/);
  assert.match(renderDiagramFigure(source,'en','en'), /Diagram actions/);
});
