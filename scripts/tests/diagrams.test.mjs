import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderDiagramSvg, renderDiagramFigure, renderDiagramView } from '../../packages/visuals/src/index.ts';
import { extractDiagrams } from '../export-diagrams.mjs';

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
    const filename = new URL('../../src/content/main/' + lang + '/authoring/03-visuals/3-1-diagrams.md', import.meta.url);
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
  const { computeMemoryLayout } = await import('../../packages/visuals/src/index.ts');
  const fields = [{name:'Kind',size:1,alignment:1},{name:'Value',size:4,alignment:4},{name:'Flags',size:1,alignment:1}];
  const before = computeMemoryLayout(fields);
  const after = computeMemoryLayout([fields[1],fields[0],fields[2]]);
  assert.deepEqual([before.size,before.alignment,before.padding],[12,4,6]);
  assert.deepEqual([after.size,after.alignment,after.padding],[8,4,2]);
  assert.deepEqual(before.segments.map(s=>s.bytes),[1,3,4,1,3]);
  assert.throws(()=>computeMemoryLayout([{name:'Bad',size:4,alignment:3}]),/alignment/);
});

test('named data expressions can be reused and cycles are rejected', async () => {
  const { materializeDiagram } = await import('../../packages/visuals/src/index.ts');
  const source = JSON.stringify({data:{n:4,total:{$op:'mul',args:[{$ref:'n'},2]}},body:{kind:'node',code:{$format:'bytes',value:{$ref:'total'}}}});
  assert.equal(JSON.parse(materializeDiagram(source)).body.code,'8 B');
  assert.throws(()=>materializeDiagram(JSON.stringify({data:{a:{$ref:'b'},b:{$ref:'a'}},body:{$ref:'a'}})),/cyclic/);
});

for (const lang of ['ru','en']) {
  test('visual gallery renders finite states and slider endpoints (' + lang + ')', async () => {
    const { getVariants, getControls } = await import('../../packages/visuals/src/index.ts');
    const filename = new URL('../../src/content/main/' + lang + '/authoring/03-visuals/3-2-interactive-diagrams.md',import.meta.url);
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
  const { composeStandaloneHtml } = await import('../export-diagram-html.mjs');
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
  const { getVariants } = await import('../../packages/visuals/src/index.ts');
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
    const { getVariants } = await import('../../packages/visuals/src/index.ts');
    const url = new URL('../../src/content/main/' + lang + '/authoring/03-visuals/3-3-step-diagrams.md',import.meta.url);
    const [block] = extractDiagrams(await readFile(url,'utf8'));
    assert.equal(getVariants(block.source).length,3);
    for (const state of getVariants(block.source)) {
      for (const theme of ['light','dark']) assert.match(renderDiagramSvg(block.source,theme,state),/<\/svg>$/);
    }
    assert.match(renderDiagramFigure(block.source,lang,'steps'),/data-diagram-step-count/);
  });
}

test('field editors validate state, recompute padding, and export current fields', async () => {
  const {getControls,getState,getVariants,orderFields,materializeDiagram} = await import('../../packages/visuals/src/index.ts');
  const fields = {kind:'fields',id:'fields',label:'Fields',maxFields:6,types:[
    {name:'byte',size:1,alignment:1},{name:'int',size:4,alignment:4}],
    default:[{name:'Kind',type:'byte'},{name:'Value',type:'int'},{name:'Flags',type:'byte'}]};
  const source=JSON.stringify({controls:[fields],data:{fields:{$fields:'fields'}},
    title:{$format:'bytes',value:{$layout:{$ref:'fields'},pick:'size'}},
    body:{kind:'column',children:[{kind:'memory-layout',segments:{$layout:{$ref:'fields'},pick:'segments'}},{kind:'node',code:{$fieldCode:'fields'}}]}});
  const [control]=getControls(source);
  const original=getState([control]).fields;
  const sorted=orderFields(control,original);
  assert.deepEqual(sorted.map(row=>row.name),['Value','Kind','Flags']);
  assert.equal(JSON.parse(materializeDiagram(source)).title,'12 B');
  assert.equal(JSON.parse(materializeDiagram(source,{fields:sorted})).title,'8 B');
  assert.match(renderDiagramSvg(source,'dark',{fields:sorted}),/int Value;/);
  assert.match(renderDiagramFigure(source,'en','fields'),/data-diagram-field-editor="fields"/);
  assert.equal(getVariants(source).length,1);
  for (const bad of [[],[{name:'<script>',type:'int'}],[{name:'X',type:'unknown'}],[{name:'X',type:'int'},{name:'X',type:'byte'}]]) {
    assert.throws(()=>renderDiagramSvg(source,'light',{fields:bad}),/Diagram:/);
  }
});

test('field editors support the full declared field limit with long names', () => {
  const names=Array.from({length:12},(_,i)=>({name:'LongFieldNameForTest'+i,type:'VeryLongTypeIdentifier'}));
  const source=JSON.stringify({controls:[{kind:'fields',id:'fields',label:'Fields',maxFields:12,
    types:[{name:'VeryLongTypeIdentifier',size:64,alignment:64}],default:names}],
    body:{kind:'column',children:[{kind:'memory-layout',segments:{$layout:{$fields:'fields'},pick:'segments'}},{kind:'node',code:{$fieldCode:'fields'}}]}});
  assert.match(renderDiagramSvg(source,'dark'),/LongFieldNameForTest11;/);
});

for (const lang of ['ru','en']) {
  test('field editor authoring example renders default and reordered states ('+lang+')', async () => {
    const {getControls,orderFields} = await import('../../packages/visuals/src/index.ts');
    const url=new URL('../../src/content/main/'+lang+'/authoring/03-visuals/3-4-interactive-editors.md',import.meta.url);
    const [block]=extractDiagrams(await readFile(url,'utf8'));
    const [control]=getControls(block.source);
    for (const theme of ['light','dark']) {
      assert.match(renderDiagramSvg(block.source,theme),/<\/svg>$/);
      assert.match(renderDiagramSvg(block.source,theme,{fields:orderFields(control,control.default)}),/<\/svg>$/);
    }
    assert.match(renderDiagramFigure(block.source,lang,'editor'),/data-field-action="add"/);
  });
}

test('field reorder supports arbitrary positions and does not mutate input', async () => {
  const {moveField}=await import('../../packages/visuals/src/field-editor.ts');
  const control={kind:'fields',id:'f',label:'Fields',maxFields:4,types:[{name:'Point',size:8,alignment:4}],default:[]};
  const rows=['A','B','C'].map(name=>({name,type:'Point'}));
  assert.deepEqual(moveField(control,rows,0,2).map(r=>r.name),['B','C','A']);
  assert.deepEqual(rows.map(r=>r.name),['A','B','C']);
  assert.throws(()=>moveField(control,rows,0,3),/position/);
});

test('array and matrix state validates dimensions and values and exports live values', async () => {
  const { getControls,resizeNumberGrid,transposeNumberGrid,materializeDiagram }=await import('../../packages/visuals/src/index.ts');
  const input=JSON.stringify({controls:[{kind:'matrix',id:'m',label:'Matrix',default:[[1,2],[3,4]]}],
    title:{$format:'number',value:{$numbers:'m',pick:'sum'}},body:{$numbers:'m',pick:'grid'}});
  const [control]=getControls(input);
  const state=resizeNumberGrid(control,control.default,3,2);
  assert.deepEqual(state,[[1,2],[3,4],[0,0]]);
  assert.deepEqual(transposeNumberGrid(state),[[1,3,0],[2,4,0]]);
  assert.equal(JSON.parse(materializeDiagram(input,{m:state})).title,'10');
  assert.match(renderDiagramFigure(input,'en','matrix'),/data-number-cell="1,1"/);
  assert.match(renderDiagramSvg(input,'dark',{m:[[9]]}),/>9<\/text>/);
  assert.throws(()=>renderDiagramSvg(input,'dark',{m:[[1],[2,3]]}),/rectangular/);
  assert.throws(()=>renderDiagramSvg(input,'dark',{m:[[10000]]}),/grid value/);
});

test('code editor parses only declarations from the author type catalog',async()=>{
  const {getControls,parseFieldDeclarations}=await import('../../packages/visuals/src/index.ts');
  const input=JSON.stringify({controls:[{kind:'fields',id:'fields',label:'Code',editor:'code',types:[{name:'Point',size:8,alignment:4},{name:'byte',size:1,alignment:1}],default:[{name:'P',type:'Point'}]}],body:{kind:'node',code:{$fieldCode:'fields'}}});
  const [control]=getControls(input);
  assert.deepEqual(parseFieldDeclarations(control,'Point Position;\nbyte Flags;'),[{name:'Position',type:'Point'},{name:'Flags',type:'byte'}]);
  assert.match(renderDiagramFigure(input,'en','code'),/<textarea data-field-code/);
  assert.throws(()=>parseFieldDeclarations(control,'Point P = getPoint();'),/Type Name/);
  assert.throws(()=>parseFieldDeclarations(control,'Unknown P;'),/unknown field type/);
  assert.throws(()=>parseFieldDeclarations(control,'Point P; Point P;'),/duplicate/);
});

for (const lang of ['ru','en']) {
  test('all editor examples render in both themes ('+lang+')',async()=>{
    const {getVariants,getControls,resizeNumberGrid}=await import('../../packages/visuals/src/index.ts');
    const url=new URL('../../src/content/main/'+lang+'/authoring/03-visuals/3-4-interactive-editors.md',import.meta.url);
    const blocks=extractDiagrams(await readFile(url,'utf8'));
    assert.equal(blocks.length,6);
    for (const {source} of blocks) {
      const controls=getControls(source);
      for (const state of getVariants(source)) {
        const states=[state,...controls.filter(c=>c.kind==='array'||c.kind==='matrix').map(c=>({...state,[c.id]:resizeNumberGrid(c,c.default,c.maxRows,c.maxColumns)}))];
        for (const s of states) for (const theme of ['light','dark']) assert.match(renderDiagramSvg(source,theme,s),/<\/svg>$/);
      }
      assert.match(renderDiagramFigure(source,lang,'editor'),/data-diagram-source=/);
    }
  });
}

test('stable keys and linked inspection are embedded-only, with safe descriptions',()=>{
  const source=JSON.stringify({body:{kind:'column',children:[
    {kind:'node',id:'code',link:'value',code:'int Value;',description:'<unsafe>'},
    {kind:'memory-layout',id:'layout',segments:[{id:'value',link:'value',name:'Value',bytes:4,description:'Integer'}]}
  ]}});
  const figure=renderDiagramFigure(source,'en','inspect');
  assert.match(figure,/data-visual-key="element:code"/);
  assert.match(figure,/data-visual-key="segment:layout:value"/);
  assert.match(figure,/data-visual-description="&lt;unsafe&gt;"/);
  assert.match(figure,/data-visual-inspector hidden/);
  const svg=renderDiagramSvg(source,'dark');
  assert.doesNotMatch(svg,/data-visual-|tabindex=/);
  assert.match(svg,/<title>int Value;: &lt;unsafe&gt;<\/title>/);
});

test('bit and block controls expose bounded state and deterministic actions',async()=>{
  const {getControls,changeMask,maskProjection}=await import('../../packages/visuals/src/index.ts');
  const src=JSON.stringify({controls:[{kind:'bits',id:'b',label:'Bits',count:8,default:45}],body:{$mask:'b',pick:'layout'}});
  const [bits]=getControls(src);
  const signed=changeMask(bits,45,'toggle',7);
  assert.equal(signed,173);
  assert.equal(maskProjection(bits,signed,'signed'),-83);
  assert.equal(maskProjection(bits,signed,'hex'),'0xAD');
  assert.match(renderDiagramFigure(src,'en','bits'),/data-mask-action="toggle"/);
  const heap={kind:'blocks',id:'h',label:'Heap',count:4,blockBytes:16,default:5};
  assert.equal(changeMask(heap,5,'allocate'),7);
  assert.equal(changeMask(heap,7,'release',1),5);
  assert.equal(changeMask(heap,15,'allocate'),15);
  assert.equal(maskProjection(heap,5,'free'),32);
  assert.throws(()=>changeMask(bits,256,'reset'),/mask value/);
});

test('large arrays keep all values while bounding the rendered window',async()=>{
  const {getControls,resizeNumberGrid,materializeDiagram}=await import('../../packages/visuals/src/index.ts');
  const source=JSON.stringify({controls:[{kind:'array',id:'a',label:'Array',default:[[1,2]]}],title:{$format:'number',value:{$numbers:'a',pick:'length'}},body:{$numbers:'a',pick:'grid',columnOffset:1000}});
  const [control]=getControls(source);
  const grid=resizeNumberGrid(control,control.default,1,1024);
  grid[0][1000]=19;
  const resolved=JSON.parse(materializeDiagram(source,{a:grid}));
  assert.equal(resolved.title,'1024');
  const svg=renderDiagramSvg(source,'dark',{a:grid});
  assert.match(svg,/\[1000\]/);
  assert.match(svg,/>19<\/text>/);
  assert.doesNotMatch(svg,/\[1023\]/);
  assert.throws(()=>resizeNumberGrid(control,grid,1,1025),/columns/);
});

test('field identities survive layout reordering',async()=>{
  const {getControls,orderFields,materializeDiagram}=await import('../../packages/visuals/src/index.ts');
  const source=JSON.stringify({controls:[{kind:'fields',id:'f',label:'Fields',types:[{name:'byte',size:1,alignment:1},{name:'int',size:4,alignment:4}],default:[{name:'Kind',type:'byte'},{name:'Value',type:'int'},{name:'Flags',type:'byte'}]}],
    body:{kind:'memory-layout',id:'memory',segments:{$layout:{$fields:'f'},pick:'segments'}}});
  const [control]=getControls(source);
  const after=JSON.parse(materializeDiagram(source,{f:orderFields(control,control.default)}));
  assert.deepEqual(after.body.segments.filter(s=>!s.padding).map(s=>s.id),['field-Value','field-Kind','field-Flags']);
  assert.match(renderDiagramView(source).svg,/data-visual-key="segment:memory:field-Value"/);
});

for(const lang of ['ru','en']) {
  test('animation and memory examples render every finite state ('+lang+')',async()=>{
    const {getControls,getVariants}=await import('../../packages/visuals/src/index.ts');
    for(const name of ['3-5-animated-diagrams','3-6-memory-visualizations']) {
      const url=new URL('../../src/content/main/'+lang+'/authoring/03-visuals/'+name+'.md',import.meta.url);
      const blocks=extractDiagrams(await readFile(url,'utf8'));
      assert.equal(blocks.length,2);
      for(const {source} of blocks) {
        const controls=getControls(source);
        for(const state of getVariants(source)) {
          const extra=controls.filter(c=>c.kind==='bits'||c.kind==='blocks').flatMap(c=>[{...state,[c.id]:0},{...state,[c.id]:2**c.count-1}]);
          for(const value of [state,...extra]) for(const theme of ['light','dark']) assert.match(renderDiagramSvg(source,theme,value),/<\/svg>$/);
        }
        assert.match(renderDiagramFigure(source,lang,'visual'),/book-diagram/);
      }
    }
  });
}

test('numeric editor pages select the exported window without changing the full array',()=>{
  const source=JSON.stringify({controls:[{kind:'array',id:'a',label:'Array',default:[Array.from({length:30},(_,i)=>i)]}],
    title:{$format:'number',value:{$numbers:'a',pick:'length'}},body:{$numbers:'a',pick:'grid'}});
  const svg=renderDiagramSvg(source,'dark',{}, {a:{rowOffset:0,columnOffset:12}});
  assert.match(svg,/\[12\]/);
  assert.match(svg,/\[23\]/);
  assert.doesNotMatch(svg,/\[0\]/);
  assert.match(svg,/<title>30<\/title>/);
});

test('expressions evaluate conditionals lazily, map local values, and bound bit operations', async () => {
  const { materializeDiagram } = await import('../../packages/visuals/src/index.ts');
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
  const { getControls, getState, getActions, applyAction, isActionEnabled, materializeDiagram } = await import('../../packages/visuals/src/index.ts');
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
  const { getState, getControls, projectSharedState } = await import('../../packages/visuals/src/index.ts');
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
    const { getControls, getState, getVariants, applyAction, projectSharedState } = await import('../../packages/visuals/src/index.ts');
    const url = new URL('../../src/content/main/' + lang + '/authoring/03-visuals/3-7-state-and-actions.md', import.meta.url);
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
  const { getControls, getState, getControlAvailability } = await import('../../packages/visuals/src/index.ts');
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

test('legend and tree components use the ordinary layout and edge renderer', async () => {
  const { materializeDiagram } = await import('../../packages/visuals/src/index.ts');
  const leaf = (id, title) => ({ node: { kind: 'node', id, title } });
  const source = JSON.stringify({
    body: { kind: 'column', children: [
      { kind: 'tree', root: { ...leaf('root', 'Expression'), children: [leaf('left', 'Left'), leaf('right', 'Right')] } },
      { kind: 'legend', items: [{ label: 'Value', tone: 'read' }, { label: 'Valid', icon: 'check', tone: 'success' }] }
    ] }
  });
  const result = JSON.parse(materializeDiagram(source));
  assert.equal(result.edges.length, 2);
  assert.equal(result.edges[0].from, 'root');
  assert.equal(result.edges[0].to, 'left');
  assert.match(renderDiagramSvg(source), /Expression/);
  assert.match(renderDiagramSvg(source), /M5 12l4 4L19 6/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'icon', icon: '<svg>' } })), /icon/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'tree', root: { ...leaf('same', 'A'), children: [leaf('same', 'B')] } } })), /duplicate tree/);
});

test('code blocks preserve whitespace and safely render prepared dual-theme tokens', async () => {
  const { prepareCodeHighlights } = await import('../../packages/visuals/src/index.ts');
  const source = JSON.stringify({ body: { kind: 'code', language: 'cvolo', code: 'int X;\n    X;', highlightLines: [2] } });
  const prepared = await prepareCodeHighlights(source, async code => code.split('\n').map(line => [
    { text: line, light: '#112233', dark: '#AABBCC' }
  ]));
  assert.match(renderDiagramSvg(prepared, 'light'), /fill="#112233"/);
  assert.match(renderDiagramSvg(prepared, 'dark'), /fill="#AABBCC"/);
  assert.match(renderDiagramSvg(prepared, 'dark'), /xml:space="preserve">.*    X;/);
  assert.match(renderDiagramFigure(prepared, 'en', 'code', source), /--book-token-dark:#AABBCC/);
  assert.doesNotMatch(renderDiagramSvg(prepared, 'light'), /--book-token-dark/);
  const unsafe = JSON.stringify({ body: { kind: 'code', code: '<script>' } });
  assert.match(renderDiagramSvg(unsafe), /&lt;script&gt;/);
  assert.throws(() => renderDiagramSvg(prepared.replace('#112233', 'url(evil)')), /hex color/);
  assert.throws(() => renderDiagramSvg(prepared.replace('"text":"int X;"', '"text":"different"')), /source exactly/);
});

for (const locale of ['ru', 'en']) {
  test('component examples render in both themes (' + locale + ')', async () => {
    const { getVariants, getControls, getState, applyAction, prepareCodeHighlights } = await import('../../packages/visuals/src/index.ts');
    const url = new URL('../../src/content/main/' + locale + '/authoring/03-visuals/3-8-visual-components.md', import.meta.url);
    const diagrams = extractDiagrams(await readFile(url, 'utf8'));
    assert.equal(diagrams.length, 3);
    for (const { source } of diagrams) {
      const prepared = await prepareCodeHighlights(source, async code =>
        code.split('\n').map(line => line ? [{ text: line, light: '#112233', dark: '#AABBCC' }] : []));
      for (const state of getVariants(prepared)) {
        for (const theme of ['light', 'dark']) assert.match(renderDiagramSvg(prepared, theme, state), /<\/svg>$/);
      }
      assert.match(renderDiagramFigure(prepared, locale, 'components', source), /book-diagram/);
    }
    const queue = diagrams[0].source;
    const state = getState(getControls(queue));
    assert.deepEqual(applyAction(queue, state, 'dequeue').queue, [20, 30]);
    assert.deepEqual(applyAction(queue, state, 'enqueue').queue, [10, 20, 30, 40]);
  });
}

test('step playback is optional and validates interval bounds', async () => {
  const { getControls, getVariants } = await import('../../packages/visuals/src/index.ts');
  const document = { controls: [{ kind: 'steps', id: 'step', label: 'Step', options: [{ label: 'First', value: 0 }, { label: 'Last', value: 1 }], default: 0, playback: { interval: 800 } }], body: { kind: 'node', title: 'Step' } };
  const source = JSON.stringify(document);
  assert.equal(getControls(source)[0].playback.interval, 800);
  assert.equal(getVariants(source).length, 2);
  assert.match(renderDiagramFigure(source, 'en', 'steps'), /data-step-playback data-interval="800"/);
  assert.doesNotMatch(renderDiagramSvg(source), /data-step-playback/);
  document.controls[0].playback.interval = 10;
  assert.throws(() => getControls(JSON.stringify(document)), /playback interval/);
});

test('inspector metadata validates nested properties, source ranges and safe links', () => {
  const document = { body: { kind: 'node', id: 'field', title: 'Field',
    inspector: { properties: [{ label: 'Type', value: 'int', children: [{ label: 'Size', value: 4 }] }],
      source: { block: 'entry', from: 3 }, links: [{ label: 'Docs', href: '#layout' }] } } };
  const source = JSON.stringify(document);
  assert.match(renderDiagramFigure(source, 'en', 'inspect'), /data-visual-details=/);
  assert.doesNotMatch(renderDiagramSvg(source), /data-visual-details/);
  document.body.inspector.links[0].href = 'javascript:alert(1)';
  assert.throws(() => renderDiagramSvg(JSON.stringify(document)), /unsafe inspector link/);
});

test('embedded edges have stable keys while exported edges remain plain SVG', async () => {
  const { renderDiagramView } = await import('../../packages/visuals/src/index.ts');
  const source = JSON.stringify({ body: { kind: 'column', children: [
    { kind: 'node', id: 'a', title: 'A' }, { kind: 'node', id: 'b', title: 'B' }
  ] }, edges: [{ from: 'a', to: 'b' }] });
  assert.match(renderDiagramView(source).svg, /data-visual-edge="a:b:0"/);
  assert.doesNotMatch(renderDiagramSvg(source), /data-visual-edge/);
});

for (const locale of ['ru', 'en']) {
  test('interaction examples render all finite states (' + locale + ')', async () => {
    const { getVariants } = await import('../../packages/visuals/src/index.ts');
    const url = new URL('../../src/content/main/' + locale + '/authoring/03-visuals/3-9-visual-interactions.md', import.meta.url);
    const diagrams = extractDiagrams(await readFile(url, 'utf8'));
    assert.equal(diagrams.length, 3);
    for (const { source } of diagrams) {
      for (const state of getVariants(source)) {
        for (const theme of ['light', 'dark']) assert.match(renderDiagramSvg(source, theme, state), /<\/svg>$/);
      }
      assert.match(renderDiagramFigure(source, locale, 'interaction'), /book-diagram/);
    }
  });
}

test('named styles resolve local overrides and reject invalid references', async () => {
  const { materializeDiagram, mergeStyleLibrary } = await import('../../packages/visuals/src/index.ts');
  const source = JSON.stringify({ styleLibrary: 'memory', styles: { value: { radius: 12 } },
    body: { kind: 'node', title: 'Value', styleRef: 'value', style: { strokeWidth: 3 } } });
  const prepared = mergeStyleLibrary(source, { value: { fill: '#12345680', radius: 8 } });
  assert.deepEqual(JSON.parse(materializeDiagram(prepared)).body.style, { fill: '#12345680', radius: 12, strokeWidth: 3 });
  assert.match(renderDiagramSvg(prepared), /#12345680/);
  assert.throws(() => materializeDiagram(source), /resolve the library/);
  assert.throws(() => materializeDiagram(prepared.replace('"styleRef":"value"', '"styleRef":"missing"')), /body.styleRef/);
  assert.throws(() => materializeDiagram(prepared.replace('"strokeWidth":3', '"strokeWidth":-1')), /body.style.strokeWidth/);
});

test('renderer reports nested element locations and validates shared styling properties', () => {
  const source = JSON.stringify({ body: { kind: 'column', children: [{ kind: 'node', title: 'Item', width: -1 }] } });
  assert.throws(() => renderDiagramSvg(source), /body\.children\[0\].*width/);
  const styled = JSON.stringify({ body: { kind: 'ellipse', style: { padding: 24, dashed: true, strokeOpacity: .5 }, children: [{ kind: 'node', title: 'Item' }] } });
  assert.match(renderDiagramSvg(styled), /stroke-dasharray="6 4"/);
});

test('TOML libraries resolve consistently for both localized examples', async () => {
  const { resolveDiagramStyleLibrary } = await import('../lib/visual-styles.mjs');
  const { materializeDiagram } = await import('../../packages/visuals/src/index.ts');
  for (const locale of ['ru', 'en']) {
    const url = new URL('../../src/content/main/' + locale + '/authoring/03-visuals/3-10-visual-styles.md', import.meta.url);
    const [{ source }] = extractDiagrams(await readFile(url, 'utf8'));
    const prepared = await resolveDiagramStyleLibrary(source);
    const document = JSON.parse(materializeDiagram(prepared));
    assert.equal(document.body.children[0].children[0].style.radius, 10);
    assert.equal(document.body.children[0].children[1].style.strokeWidth, 3);
    assert.equal(document.body.children[1].segments[1].style.dashed, true);
    for (const theme of ['light', 'dark']) assert.match(renderDiagramSvg(prepared, theme), /<\/svg>$/);
    assert.match(renderDiagramFigure(prepared, locale, 'styles', source), /styleLibrary/);
  }
  await assert.rejects(resolveDiagramStyleLibrary(JSON.stringify({ styleLibrary: '../book' })), /invalid style name/);
});

test('JSON and TOML diagram documents produce identical output', async () => {
  const { normalizeDiagramDocument } = await import('../lib/diagram-formats.ts');
  const json = JSON.stringify({ title: 'Transfer', body: { kind: 'row', children: [
    { kind: 'node', id: 'a', title: 'First' }, { kind: 'node', id: 'b', title: 'Second' }
  ] }, edges: [{ from: 'a', to: 'b' }] });
  const toml = [
    'title = "Transfer"', '[body]', 'kind = "row"',
    '[[body.children]]', 'kind = "node"', 'id = "a"', 'title = "First"',
    '[[body.children]]', 'kind = "node"', 'id = "b"', 'title = "Second"',
    '[[edges]]', 'from = "a"', 'to = "b"'
  ].join('\n');
  const prepared = normalizeDiagramDocument(toml, 'toml');
  assert.deepEqual(JSON.parse(prepared), JSON.parse(json));
  for (const theme of ['light', 'dark']) assert.equal(renderDiagramSvg(prepared, theme), renderDiagramSvg(json, theme));
  assert.match(renderDiagramFigure(prepared, 'en', 'toml', toml, 'toml'), /diagram toml/);
  assert.throws(() => normalizeDiagramDocument('title = inf', 'toml'), /non-JSON value/);
  assert.throws(() => normalizeDiagramDocument('title = 2025-01-01', 'toml'), /non-JSON value/);
  assert.throws(() => normalizeDiagramDocument('title = "A"\ntitle = "B"', 'toml'));
});

test('TOML expressions use quoted directive keys and nested tables', async () => {
  const { normalizeDiagramDocument } = await import('../lib/diagram-formats.ts');
  const { getControls, getState, applyAction } = await import('../../packages/visuals/src/index.ts');
  const source = normalizeDiagramDocument([
    '[[controls]]', 'kind = "number"', 'id = "count"', 'label = "Count"', 'min = 0', 'max = 5', 'default = 1',
    '[[actions]]', 'id = "next"', 'label = "Next"',
    '[[actions.updates]]', 'target = "count"', 'op = "increment"', 'value = 1',
    '[body]', 'kind = "metric"', 'title = "Count"', 'code = { "$format" = "number", value = { "$var" = "count" } }'
  ].join('\n'), 'toml');
  const state = getState(getControls(source));
  assert.equal(applyAction(source, state, 'next').count, 2);
  assert.match(renderDiagramSvg(source, 'light', { count: 3 }), />3<\/text>/);
});

test('portable extraction preserves linked code and explicit diagram formats in article order', async () => {
  const { extractVisualBlocks } = await import('../lib/visual-fences.ts');
  const tick = String.fromCharCode(96).repeat(3);
  const blocks = extractVisualBlocks([
    tick + 'cvolo visual-id=entry', '    int Value;', tick,
    tick + 'diagram toml', '[body]', 'kind = "node"', tick,
    tick + 'diagram format=json', '{"body":{"kind":"node"}}', tick
  ].join('\n'));
  assert.deepEqual(blocks.map(block => block.kind), ['code', 'diagram', 'diagram']);
  assert.equal(blocks[0].source, 'int Value;');
  assert.equal(blocks[0].id, 'entry');
  assert.equal(blocks[1].format, 'toml');
  assert.equal(blocks[2].format, 'json');
});

test('localized JSON and TOML authoring examples are equivalent', async () => {
  const { prepareDiagram } = await import('../lib/prepare-diagram.ts');
  for (const locale of ['ru', 'en']) {
    for (const article of ['3-10-visual-styles', '3-11-visual-portability']) {
      const url = new URL('../../src/content/main/' + locale + '/authoring/03-visuals/' + article + '.md', import.meta.url);
      const blocks = extractDiagrams(await readFile(url, 'utf8'));
      assert.equal(blocks.length, 2);
      const [json, toml] = await Promise.all(blocks.map(block => prepareDiagram(block.source, block.format)));
      for (const theme of ['light', 'dark']) assert.equal(renderDiagramSvg(json, theme), renderDiagramSvg(toml, theme));
    }
  }
});

test('portable linked code uses the shared inspection attributes and escapes text', async () => {
  const { renderLinkedCode } = await import('../lib/linked-code.ts');
  const markup = await renderLinkedCode({
    kind: 'code', id: 'entry', language: 'text', line: 1, source: 'struct Entry\n{\n    <unsafe>&;\n}'
  });
  assert.match(markup, /data-visual-code-block="entry"/);
  assert.match(markup, /data-visual-code-line="3"/);
  assert.match(markup, /&lt;unsafe&gt;&amp;/);
  assert.doesNotMatch(markup, /<unsafe>/);
});

test('style libraries support explicit extensions and legacy extensionless TOML names', async () => {
  const { resolveDiagramStyleLibrary } = await import('../lib/visual-styles.mjs');
  const makeSource = styleLibrary => JSON.stringify({ styleLibrary, body: { kind: 'node', styleRef: 'value' } });
  const [legacy, toml, json] = await Promise.all(['memory', 'memory.toml', 'memory.json'].map(name => resolveDiagramStyleLibrary(makeSource(name))));
  assert.equal(renderDiagramSvg(legacy), renderDiagramSvg(toml));
  assert.equal(renderDiagramSvg(toml), renderDiagramSvg(json));
});

test('TOML rejects unsafe keys and unrepresentable integers', async () => {
  const { normalizeDiagramDocument } = await import('../lib/diagram-formats.ts');
  assert.throws(() => normalizeDiagramDocument('__proto__ = {}', 'toml'));
  assert.throws(() => normalizeDiagramDocument('width = 9007199254740993', 'toml'), /non-JSON value/);
});

for (const locale of ['en', 'ru']) {
  test('collection examples implement indexed, LIFO, FIFO and deque operations (' + locale + ')', async () => {
    const { getControls, getState, getActions, applyAction, isActionEnabled } = await import('../../packages/visuals/src/index.ts');
    const url = new URL('../../src/content/main/' + locale + '/authoring/03-visuals/3-12-collection-simulations.md', import.meta.url);
    const diagrams = extractDiagrams(await readFile(url, 'utf8'));
    assert.equal(diagrams.length, 4);
    const scenarios = [
      { actions: [['insert', [10, 40, 20, 30]], ['replace', [10, 40, 20, 30]], ['remove', [10, 20, 30]], ['add', [10, 20, 30, 40]]], add: 'add', remove: 'remove' },
      { actions: [['push', [10, 20, 30, 40]], ['pop', [10, 20, 30]]], add: 'push', remove: 'pop' },
      { actions: [['enqueue', [10, 20, 30, 40]], ['dequeue', [20, 30, 40]]], add: 'enqueue', remove: 'dequeue' },
      { actions: [['pushFront', [40, 10, 20, 30]], ['pushBack', [40, 10, 20, 30, 40]], ['popFront', [10, 20, 30, 40]], ['popBack', [10, 20, 30]]], add: 'pushBack', remove: 'popFront' }
    ];
    for (const [index, { source }] of diagrams.entries()) {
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
  });
}

test('architecture recipes lower to equal-size cells and routed sections', async () => {
  const { materializeDiagram } = await import('../../packages/visuals/src/index.ts');
  const source = JSON.stringify({
    styles: { card: { radius: 7 }, selected: { strokeWidth: 2 } },
    body: { kind: 'stackFlow', children: [
      { kind: 'section', id: 'libraries', title: 'Libraries', subtitle: 'User types',
        children: [{ kind: 'cardRow', styleRef: 'card', items: ['List<T>', { label: 'Dictionary<K,V>', styleRef: 'selected' }, 'Pool<T>'] }] },
      { kind: 'section', id: 'storage', title: 'Storage' },
      { kind: 'section', title: 'Lifetime', children: [{ kind: 'chipGrid', columns: 3, items: ['Initialize', 'Move', 'Replace', 'Destroy', 'Borrow', 'IsLive'] }] }
    ] }
  });
  const document = JSON.parse(materializeDiagram(source));
  assert.equal(document.body.kind, 'column');
  assert.equal(document.body.children[0].children[1].kind, 'grid');
  assert.equal(document.body.children[0].children[1].children[1].style.radius, 7);
  assert.equal(document.body.children[0].children[1].children[1].style.strokeWidth, 2);
  assert.equal(document.edges.length, 2);
  assert.deepEqual([document.edges[0].from, document.edges[0].to], ['libraries', 'storage']);
  for (const theme of ['light', 'dark']) {
    const svg = renderDiagramSvg(source, theme);
    assert.equal([...svg.matchAll(/<polygon /g)].length, 2);
    assert.match(svg, /List&lt;T&gt;/);
    const rectangles = [...svg.matchAll(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/g)].map(match => match.slice(1).map(Number));
    const sections = rectangles.filter(rect => rect[2] >= 760 && rect[2] < rectangles[0][2]);
    assert.equal(sections.length, 3);
    assert.equal(new Set(sections.map(rect => rect[2])).size, 1);
    const cards = rectangles.filter(rect => rect[2] > 100 && rect[2] < 300);
    assert.equal(cards.length, 9);
    assert.equal(new Set(cards.slice(0, 3).map(rect => rect[2])).size, 1);
    assert.equal(new Set(cards.slice(3).map(rect => rect[2])).size, 1);
    assert.equal(new Set(cards.slice(3).map(rect => rect[3])).size, 1);
  }
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'chipGrid', columns: 0, items: ['A'] } })), /columns/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'stackFlow', children: [{ kind: 'node', title: 'A' }] } })), /only sections/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'section', title: 'A', children: [], rows: [] } })), /either rows or children/);
});

test('architecture recipes support both root shorthand and the composable body form', () => {
  const sections = [
    { title: 'Libraries', rows: [{ kind: 'cardRow', items: ['List', 'Queue'] }] },
    { title: 'Storage' }
  ];
  const short = JSON.stringify({ layout: 'stackFlow', sections });
  const body = JSON.stringify({ body: { kind: 'stackFlow', children: sections.map(section => ({ kind: 'section', ...section })) } });
  assert.equal(renderDiagramSvg(short), renderDiagramSvg(body));
});

for (const locale of ['en', 'ru']) {
  test('layout recipe examples render and match across JSON and TOML (' + locale + ')', async () => {
    const { prepareDiagram } = await import('../lib/prepare-diagram.ts');
    const url = new URL('../../src/content/main/' + locale + '/authoring/03-visuals/3-13-layout-recipes.md', import.meta.url);
    const blocks = extractDiagrams(await readFile(url, 'utf8'));
    assert.equal(blocks.length, 4);
    const prepared = await Promise.all(blocks.map(block => prepareDiagram(block.source, block.format)));
    for (const theme of ['light', 'dark']) {
      assert.equal(renderDiagramSvg(prepared[0], theme), renderDiagramSvg(prepared[1], theme));
      for (const source of prepared) assert.match(renderDiagramSvg(source, theme), /<\/svg>$/);
    }
    for (const [index, source] of prepared.entries()) {
      assert.match(renderDiagramFigure(source, locale, 'recipe-' + index, blocks[index].source, blocks[index].format), /book-diagram/);
    }
  });
}
