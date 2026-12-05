import { AstUtils, CstUtils, GrammarUtils, type AstNode, type LangiumDocument } from 'langium';
import type { DefinitionParams, HoverParams, LocationLink, Hover, ReferenceParams, RenameParams, Location, WorkspaceEdit } from 'vscode-languageserver';

import { compileVisuals } from './compiler.ts';
import { builtinHelp, propertyHelp, keywordHelp, helpMarkdown } from './help.ts';

type SymbolNode = AstNode & { name?: string; called?: boolean; parameter?: string; indexParameter?: string; style?: string; target?: string; body?: AstNode; component?: string; parameters?: string[]; baseStyle?: string };

function field(node: AstNode, property: string, index?: number) {
    return GrammarUtils.findNodeForProperty(node.$cstNode, property, index);
}

function enclosingComponent(node: AstNode): SymbolNode | undefined {
    for (let current = node.$container; current; current = current.$container) {
        if (current.$type === 'Component') return current as SymbolNode;
    }
    return undefined;
}

/** Resolve the same namespaces and lambda shadowing rules as the compiler.
 * Strings and property names are never treated as variable references. */
export function resolveSymbol(document: LangiumDocument, offset: number) {
    const root = document.parseResult.value;
    if (!root.$cstNode) return undefined;
    const leaf = CstUtils.findLeafNodeAtOffset(root.$cstNode, offset);
    if (!leaf) return undefined;
    const node = leaf.astNode as SymbolNode;
    const matches = (property: string) => {
        const range = field(node,property);
        return range && offset >= range.offset && offset < range.end;
    };
    const all = [root,...AstUtils.streamAllContents(root).toArray()] as SymbolNode[];
    let target: SymbolNode | undefined;
    let property = 'name';
    let parameterIndex: number | undefined;
    if (node.$type === 'ReferenceOrCall' && !node.called && matches('name')) {
        let child: AstNode = node;
        for (let parent = node.$container as SymbolNode | undefined; parent; child = parent, parent = parent.$container as SymbolNode | undefined) {
            if (parent.$type === 'MapExpression' && parent.body === child && (parent.parameter === node.name || parent.indexParameter === node.name)) {
                target = parent; property = parent.parameter === node.name ? 'parameter' : 'indexParameter'; break;
            }
        }
        if (!target) {
            const component = enclosingComponent(node);
            const index = component?.parameters?.indexOf(node.name ?? '') ?? -1;
            if (index >= 0) { target = component; property = 'parameters'; parameterIndex = index; }
        }
        target ??= all.find(item => ['Slider','Toggle','ListControl','ControlDeclaration','Constant'].includes(item.$type) && item.name === node.name);
    } else if (node.$type === 'Style' && matches('baseStyle')) {
        target = all.find(item => item.$type === 'Style' && item.name === (node as SymbolNode & {baseStyle?: string}).baseStyle);
    } else if (['Element','Series','Slice','Interval'].includes(node.$type) && matches('style')) {
        target = all.find(item => item.$type === 'Style' && item.name === node.style);
    } else if (node.$type === 'Instance' && matches('component')) {
        target = all.find(item => item.$type === 'Component' && item.name === node.component);
    } else if (node.$type === 'Endpoint' && node.name) {
        const path = field(node,'name');
        if (!path || offset < path.offset || offset >= path.end) return undefined;
        const parts = node.name.split('.');
        let scope = enclosingComponent(node);
        let segment = 0;
        for (const match of path.text.matchAll(/[A-Za-z_][A-Za-z_0-9]*/g)) {
            if (offset >= path.offset + match.index! && offset < path.offset + match.index! + match[0].length) break;
            segment++;
        }
        if (segment >= parts.length) return undefined;
        for (let i = 0; i <= segment; i++) {
            const next = all.find(item => ['Element','Instance'].includes(item.$type) && item.name === parts[i] && enclosingComponent(item) === scope);
            if (!next) return undefined;
            target = next;
            if (i < segment) {
                if (next.$type !== 'Instance') return undefined;
                scope = all.find(item => item.$type === 'Component' && item.name === next.component);
                if (!scope) return undefined;
            }
        }
    } else if (node.$type === 'Update' && matches('target')) {
        target = all.find(item => ['Slider','Toggle','ListControl','ControlDeclaration'].includes(item.$type) && item.name === node.target);
    }
    if (!target && ['Slider','Toggle','ListControl','ControlDeclaration','Constant','Style','Element','Component','Instance'].includes(node.$type) && matches('name')) target = node;
    if (!target && node.$type === 'MapExpression' && matches('parameter')) { target = node; property = 'parameter'; }
    if (!target && node.$type === 'MapExpression' && matches('indexParameter')) { target = node; property = 'indexParameter'; }
    if (!target && node.$type === 'Component') {
        const index = (node.parameters ?? []).findIndex((_,i) => {
            const location = field(node,'parameters',i);
            return location && offset >= location.offset && offset < location.end;
        });
        if (index >= 0) { target = node; property = 'parameters'; parameterIndex = index; }
    }
    if (!target) return undefined;
    const selection = field(target,property,parameterIndex);
    if (!selection) return undefined;
    return {target,selection,origin:leaf.range,name:selection.text};
}

export class VisualsDefinitionProvider {
    getDefinition(document: LangiumDocument, params: DefinitionParams): LocationLink[] | undefined {
        const symbol = resolveSymbol(document,document.textDocument.offsetAt(params.position));
        if (!symbol) return undefined;
        return [{targetUri:document.textDocument.uri,targetRange:symbol.target.$cstNode!.range,targetSelectionRange:symbol.selection.range,originSelectionRange:symbol.origin}];
    }
}

export class VisualsHoverProvider {
    getHoverContent(document: LangiumDocument, params: HoverParams): Hover | undefined {
        const symbol = resolveSymbol(document,document.textDocument.offsetAt(params.position));
        if (!symbol) {
            const root = document.parseResult.value;
            if (!root.$cstNode) return undefined;
            const offset = document.textDocument.offsetAt(params.position);
            const leaf = CstUtils.findLeafNodeAtOffset(root.$cstNode,offset);
            if (!leaf || leaf.hidden) return undefined;
            const node = leaf.astNode as SymbolNode;
            const text = leaf.text;
            let markdown: string | undefined;
            if (node.$type === 'ReferenceOrCall' && node.called && node.name === text && Object.hasOwn(builtinHelp,text)) {
                const help = builtinHelp[text];
                markdown = helpMarkdown(help.signature,help.description);
            } else if (node.$type === 'Property' && node.name === text && Object.hasOwn(propertyHelp,text)) {
                markdown = helpMarkdown(text,propertyHelp[text]);
            } else if (leaf.grammarSource?.$type === 'Keyword' && Object.hasOwn(keywordHelp,text)) {
                markdown = helpMarkdown(text === 'map' ? 'values.map(item => expression)' : text === 'filter' ? 'values.filter(item => condition)' : text,keywordHelp[text]);
            }
            if (markdown) return {contents:{kind:'markdown',value:markdown},range:leaf.range};
            return undefined;
        }
        const description: Record<string,string> = {
            Slider:'Numeric interactive control', Toggle:'Boolean interactive control', ListControl:'Typed interactive list', ControlDeclaration:'Interactive control', Constant:'Computed diagram value',
            Style:'Named visual style', Element:'Diagram element', MapExpression:'Local collection parameter', Component:'Component declaration or parameter', Instance:'Component instance'
        };
        return {contents:{kind:'markdown',value:'**'+symbol.name+'** — '+(description[symbol.target.$type] ?? symbol.target.$type)+'\n\n`'+symbol.selection.text+'`'},range:symbol.origin};
    }
}


function occurrences(document: LangiumDocument) {
    const root = document.parseResult.value;
    const nodes = [root,...AstUtils.streamAllContents(root).toArray()];
    const result: NonNullable<ReturnType<typeof resolveSymbol>>[] = [];
    const seen = new Set<number>();
    for (const node of nodes) {
        for (const [index] of ((node as SymbolNode).parameters ?? []).entries()) {
            const location = field(node,'parameters',index);
            if (!location) continue;
            const symbol = resolveSymbol(document,location.offset);
            if (symbol) { seen.add(location.offset); result.push(symbol); }
        }
        for (const key of ['name','parameter','indexParameter','style','baseStyle','component','target']) {
            const location = field(node,key);
            if (!location || seen.has(location.offset)) continue;
            const offsets = node.$type === 'Endpoint' && key === 'name'
                ? [...location.text.matchAll(/[A-Za-z_][A-Za-z_0-9]*/g)].map(match => location.offset + match.index!)
                : [location.offset];
            for (const offset of offsets) {
                if (seen.has(offset)) continue;
                const symbol = resolveSymbol(document,offset);
                if (!symbol) continue;
                seen.add(offset);
                result.push(symbol);
            }
        }
    }
    return result;
}

export class VisualsReferencesProvider {
    findReferences(document: LangiumDocument, params: ReferenceParams): Location[] {
        const symbol = resolveSymbol(document,document.textDocument.offsetAt(params.position));
        if (!symbol) return [];
        return occurrences(document).filter(item => item.selection.offset === symbol.selection.offset &&
            (params.context.includeDeclaration || item.origin.start.line !== symbol.selection.range.start.line ||
             item.origin.start.character !== symbol.selection.range.start.character))
            .map(item => ({uri:document.textDocument.uri,range:item.origin}));
    }
}

export class VisualsRenameProvider {
    prepareRename(document: LangiumDocument, params: HoverParams) {
        const symbol = resolveSymbol(document,document.textDocument.offsetAt(params.position));
        // Restrict rename to values and map parameters until string-valued
        // action and element references have a complete semantic model.
        if (!symbol || !['Slider','Toggle','ListControl','ControlDeclaration','Constant','MapExpression'].includes(symbol.target.$type)) return undefined;
        return symbol.origin;
    }

    rename(document: LangiumDocument, params: RenameParams): WorkspaceEdit | undefined {
        if (!this.prepareRename(document,params)) return undefined;
        const symbol = resolveSymbol(document,document.textDocument.offsetAt(params.position))!;
        const root = document.parseResult.value;
        const nodes = [root,...AstUtils.streamAllContents(root).toArray()] as SymbolNode[];
        const name = params.newName;
        if (!/^[A-Za-z_][A-Za-z_0-9]*$/.test(name)) throw new Error('Expected a valid identifier');
        // Conservatively reject names used by other value declarations or
        // lambda parameters. This prevents capture in either direction.
        if (symbol.target.$type === 'MapExpression' && [symbol.target.parameter,symbol.target.indexParameter].some(parameter => parameter === name && parameter !== symbol.name)) throw new Error('Name would conflict with another value or parameter');
        if (nodes.some(node => node !== symbol.target &&
            ((['Slider','Toggle','ListControl','ControlDeclaration','Constant'].includes(node.$type) && node.name === name) ||
             (node.$type === 'MapExpression' && (node.parameter === name || node.indexParameter === name)) ||
             (node.$type === 'Component' && node.parameters?.includes(name))))) throw new Error('Name would conflict with another value or parameter');
        const edits = occurrences(document).filter(item => item.selection.offset === symbol.selection.offset).map(item => ({range:item.origin,newText:name}));
        const text = document.textDocument;
        let updated = text.getText();
        for (const edit of [...edits].sort((a,b) => text.offsetAt(b.range.start)-text.offsetAt(a.range.start))) {
            updated = updated.slice(0,text.offsetAt(edit.range.start))+name+updated.slice(text.offsetAt(edit.range.end));
        }
        // Validate the resulting document using the same compiler as preview.
        // Reject keywords, reserved names and invalid references before editing.
        compileVisuals(updated);
        return {changes:{[text.uri]:edits}};
    }
}
