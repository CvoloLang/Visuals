import test from 'node:test';
import assert from 'node:assert/strict';
import { EmptyFileSystem, inject, URI } from 'langium';
import { createDefaultCoreModule, createDefaultSharedCoreModule } from 'langium';
import { VisualsGeneratedModule, VisualsGeneratedSharedModule } from '../generated/module.ts';
import { VisualsFormatter } from '../formatter.ts';
import { compileVisuals } from '../compiler.ts';

const shared = inject(createDefaultSharedCoreModule(EmptyFileSystem),VisualsGeneratedSharedModule);
const services = inject(createDefaultCoreModule({shared}),VisualsGeneratedModule);
shared.ServiceRegistry.register(services);

async function format(source: string) {
    const doc = shared.workspace.LangiumDocumentFactory.fromString(source,URI.parse('file:///format.cvis'));
    const edits = await new VisualsFormatter().formatDocument(doc,{textDocument:{uri:doc.textDocument.uri},options:{tabSize:4,insertSpaces:true}});
    for (const edit of edits.sort((a,b)=>doc.textDocument.offsetAt(b.range.start)-doc.textDocument.offsetAt(a.range.start))) {
        source = source.slice(0,doc.textDocument.offsetAt(edit.range.start))+edit.newText+source.slice(doc.textDocument.offsetAt(edit.range.end));
    }
    return source;
}

test('Allman formatting preserves model, comments and literal escapes', async () => {
    const source = 'diagram "Test"{column{// comment\nmath "x^2";node{title="a { b }";width=80;}}}';
    const result = await format(source);
    assert.match(result,/diagram "Test"\n\{/);
    assert.match(result,/\n    column\n    \{/);
    assert.match(result,/title = "a \{ b \}";/);
    assert.match(result,/\/\/ comment/);
    assert.deepEqual(compileVisuals(result),compileVisuals(source));
    assert.equal(await format(result),result);
});

test('invalid syntax is not reformatted', async () => {
    const source = 'diagram "Broken" { node { title = ; } }';
    assert.equal(await format(source),source);
});
