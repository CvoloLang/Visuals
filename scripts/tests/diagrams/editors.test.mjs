import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderDiagramSvg, renderDiagramFigure, renderDiagramView } from '../../../packages/visuals/src/index.ts';
import { extractDiagrams } from '../../export-diagrams.mjs';

test('field editors validate state, recompute padding, and export current fields', async () => {
  const {getControls,getState,getVariants,orderFields,materializeDiagram} = await import('../../../packages/visuals/src/index.ts');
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
    const {getControls,orderFields} = await import('../../../packages/visuals/src/index.ts');
    const url=new URL('../../../src/content/main/'+lang+'/authoring/03-visuals/3-4-interactive-editors.md',import.meta.url);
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
  const {moveField}=await import('../../../packages/visuals/src/field-editor.ts');
  const control={kind:'fields',id:'f',label:'Fields',maxFields:4,types:[{name:'Point',size:8,alignment:4}],default:[]};
  const rows=['A','B','C'].map(name=>({name,type:'Point'}));
  assert.deepEqual(moveField(control,rows,0,2).map(r=>r.name),['B','C','A']);
  assert.deepEqual(rows.map(r=>r.name),['A','B','C']);
  assert.throws(()=>moveField(control,rows,0,3),/position/);
});

test('array and matrix state validates dimensions and values and exports live values', async () => {
  const { getControls,resizeNumberGrid,transposeNumberGrid,materializeDiagram }=await import('../../../packages/visuals/src/index.ts');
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
  const {getControls,parseFieldDeclarations}=await import('../../../packages/visuals/src/index.ts');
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
    const {getVariants,getControls,resizeNumberGrid}=await import('../../../packages/visuals/src/index.ts');
    const url=new URL('../../../src/content/main/'+lang+'/authoring/03-visuals/3-4-interactive-editors.md',import.meta.url);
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
  const {getControls,changeMask,maskProjection}=await import('../../../packages/visuals/src/index.ts');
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
  const {getControls,resizeNumberGrid,materializeDiagram}=await import('../../../packages/visuals/src/index.ts');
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
  const {getControls,orderFields,materializeDiagram}=await import('../../../packages/visuals/src/index.ts');
  const source=JSON.stringify({controls:[{kind:'fields',id:'f',label:'Fields',types:[{name:'byte',size:1,alignment:1},{name:'int',size:4,alignment:4}],default:[{name:'Kind',type:'byte'},{name:'Value',type:'int'},{name:'Flags',type:'byte'}]}],
    body:{kind:'memory-layout',id:'memory',segments:{$layout:{$fields:'f'},pick:'segments'}}});
  const [control]=getControls(source);
  const after=JSON.parse(materializeDiagram(source,{f:orderFields(control,control.default)}));
  assert.deepEqual(after.body.segments.filter(s=>!s.padding).map(s=>s.id),['field-Value','field-Kind','field-Flags']);
  assert.match(renderDiagramView(source).svg,/data-visual-key="segment:memory:field-Value"/);
});

for(const lang of ['ru','en']) {
  test('animation and memory examples render every finite state ('+lang+')',async()=>{
    const {getControls,getVariants}=await import('../../../packages/visuals/src/index.ts');
    for(const name of ['3-5-animated-diagrams','3-6-memory-visualizations']) {
      const url=new URL('../../../src/content/main/'+lang+'/authoring/03-visuals/'+name+'.md',import.meta.url);
      const blocks=extractDiagrams(await readFile(url,'utf8'));
      assert.equal(blocks.length, name === '3-6-memory-visualizations' ? 3 : 2);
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
