import test from 'node:test';
import assert from 'node:assert/strict';
import { EmptyFileSystem, inject, URI } from 'langium';
import { createDefaultCoreModule, createDefaultSharedCoreModule } from 'langium';
import { VisualsGeneratedModule, VisualsGeneratedSharedModule } from '../generated/module.ts';
import { resolveSymbol, VisualsDefinitionProvider, VisualsHoverProvider, VisualsReferencesProvider, VisualsRenameProvider } from '../navigation.ts';

const shared = inject(createDefaultSharedCoreModule(EmptyFileSystem),VisualsGeneratedSharedModule);
const services = inject(createDefaultCoreModule({shared}),VisualsGeneratedModule);
shared.ServiceRegistry.register(services);

function document(source: string) {
    const doc = shared.workspace.LangiumDocumentFactory.fromString(source,URI.parse('file:///test.cvis'));
    assert.equal(doc.parseResult.parserErrors.length,0);
    return doc;
}

test('navigation resolves a computed value to its declaration', () => {
    const source = 'diagram "Test" { val amount = 10; metric { code = formatNumber(amount); } }';
    const doc = document(source);
    const offset = source.lastIndexOf('amount') + 2;
    const symbol = resolveSymbol(doc,offset);
    assert.equal(symbol?.target.$type,'Constant');
    assert.equal(symbol?.selection.offset,source.indexOf('amount'));
    const params = {textDocument:{uri:doc.textDocument.uri},position:doc.textDocument.positionAt(offset)};
    assert.equal(new VisualsDefinitionProvider().getDefinition(doc,params)?.[0].targetSelectionRange.start.character,source.indexOf('amount'));
    assert.match(JSON.stringify(new VisualsHoverProvider().getHoverContent(doc,params)),/Computed diagram value/);
});

test('lambda parameter shadows a global value only in its body', () => {
    const source = 'diagram "Test" { val x = 2; val samples = [1,2].map(x => x * 2); metric { code = formatNumber(x); } }';
    const doc = document(source);
    const local = resolveSymbol(doc,source.indexOf('x * 2'));
    assert.equal(local?.target.$type,'MapExpression');
    assert.equal(local?.selection.offset,source.indexOf('x =>'));
    assert.equal(resolveSymbol(doc,source.lastIndexOf('x)'))?.target.$type,'Constant');
});

test('strings are not references', () => {
    const source = 'diagram "Test" { val name = 2; node { title = "name"; } }';
    assert.equal(resolveSymbol(document(source),source.lastIndexOf('name')+1),undefined);
});

test('rename updates only the selected value and its uses', () => {
    const source = 'diagram "Test" { val x = 2; val samples = [1,2].map(x => x * 2); column { node { title = "x"; } metric { code = formatNumber(x); } } }';
    const doc = document(source);
    const params = {textDocument:{uri:doc.textDocument.uri},position:doc.textDocument.positionAt(source.lastIndexOf('x)'))};
    const references = new VisualsReferencesProvider().findReferences(doc,{...params,context:{includeDeclaration:false}});
    assert.equal(references.length,1);
    const provider = new VisualsRenameProvider();
    const edits = provider.rename(doc,{...params,newName:'amount'})!.changes![doc.textDocument.uri];
    assert.equal(edits.length,2);
    assert.ok(edits.every(edit => edit.newText === 'amount'));
    assert.throws(() => provider.rename(doc,{...params,newName:'samples'}),/conflict/);
    assert.throws(() => provider.rename(doc,{...params,newName:'node'}));
});

test('hover documents built-in functions, properties and keywords without matching strings', () => {
    const source = 'diagram "formatNumber" { slider count = 1 in 0..10; metric { width = 160; code = formatNumber(count, 2); } }';
    const doc = document(source);
    const provider = new VisualsHoverProvider();
    function hover(offset: number) {
        return provider.getHoverContent(doc,{textDocument:{uri:doc.textDocument.uri},position:doc.textDocument.positionAt(offset)});
    }
    assert.match(JSON.stringify(hover(source.lastIndexOf('formatNumber')+2)),/literal integer from 0 to 6/);
    assert.match(JSON.stringify(hover(source.indexOf('width')+1)),/Width in diagram units/);
    assert.match(JSON.stringify(hover(source.indexOf('slider')+1)),/interactive numeric control/);
    assert.equal(hover(source.indexOf('formatNumber')+2),undefined);
});


test('list references and action targets resolve to the same declaration', () => {
    const source = 'diagram "Queue" { list values: number = [1]; action pop "Pop" { remove values; } metric { code = formatNumber(length(values)); } }';
    const doc = document(source);
    const offset = source.indexOf('values;',source.indexOf('remove'));
    const symbol = resolveSymbol(doc,offset);
    assert.equal(symbol?.target.$type,'ListControl');
    assert.equal(symbol?.selection.offset,source.indexOf('values'));
    const params = {textDocument:{uri:doc.textDocument.uri},position:doc.textDocument.positionAt(offset)};
    const edits = new VisualsRenameProvider().rename(doc,{...params,newName:'items'})!.changes![doc.textDocument.uri];
    assert.equal(edits.length,3);
});


test('indexed map parameters have distinct reference and rename identities', () => {
    const source = 'diagram "Index" { row { children = [10,20].map((item, position) => { kind = "node"; title = concat(item, position); }); } }';
    const doc = document(source);
    const item = resolveSymbol(doc,source.lastIndexOf('item'));
    const position = resolveSymbol(doc,source.lastIndexOf('position'));
    assert.equal(item?.selection.offset,source.indexOf('item'));
    assert.equal(position?.selection.offset,source.indexOf('position'));
    const params = {textDocument:{uri:doc.textDocument.uri},position:doc.textDocument.positionAt(source.lastIndexOf('position'))};
    const references = new VisualsReferencesProvider().findReferences(doc,{...params,context:{includeDeclaration:true}});
    assert.equal(references.length,2);
    const provider = new VisualsRenameProvider();
    const edits = provider.rename(doc,{...params,newName:'ordinal'})!.changes![doc.textDocument.uri];
    assert.equal(edits.length,2);
    assert.ok(edits.every(edit => doc.textDocument.getText(edit.range) === 'position'));
    assert.throws(() => provider.rename(doc,{...params,newName:'item'}),/conflict/);
});

test('component navigation distinguishes parameters and repeated local names', () => {
    const source = 'diagram "Test" { val amount = 9; component A(amount) { row { node input { code = formatNumber(amount); } node output; input.right -> output.left; } } component B() { row { node input; node output; input.right -> output.left; } } row { use A first(amount); use B second(); first.output.right -> second.input.left; } }';
    const doc = document(source);
    assert.equal(resolveSymbol(doc,source.indexOf('amount); }'))?.selection.offset,source.indexOf('amount) {'));
    assert.equal(resolveSymbol(doc,source.indexOf('A first'))?.selection.offset,source.indexOf('A(amount'));
    assert.equal(resolveSymbol(doc,source.lastIndexOf('output.right'))?.selection.offset,source.indexOf('output;'));
    assert.equal(resolveSymbol(doc,source.lastIndexOf('input.left'))?.selection.offset,source.indexOf('input;',source.indexOf('component B')));
    assert.equal(resolveSymbol(doc,source.indexOf('first.output'))?.selection.offset,source.indexOf('first(amount'));
});
