import { AstUtils, CstUtils, GrammarUtils, type AstNode, type LangiumDocument } from 'langium';
import type { DefinitionParams, HoverParams, LocationLink, Hover } from 'vscode-languageserver';

type SymbolNode = AstNode & { name?: string; called?: boolean; parameter?: string; style?: string; target?: string; body?: AstNode };

function field(node: AstNode, property: string) {
    return GrammarUtils.findNodeForProperty(node.$cstNode, property);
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
    if (node.$type === 'ReferenceOrCall' && !node.called && matches('name')) {
        let child: AstNode = node;
        for (let parent = node.$container as SymbolNode | undefined; parent; child = parent, parent = parent.$container as SymbolNode | undefined) {
            if (parent.$type === 'MapExpression' && parent.parameter === node.name && parent.body === child) {
                target = parent; property = 'parameter'; break;
            }
        }
        target ??= all.find(item => ['Slider','Toggle','Constant'].includes(item.$type) && item.name === node.name);
    } else if (node.$type === 'Element' && matches('style')) {
        target = all.find(item => item.$type === 'Style' && item.name === node.style);
    } else if (node.$type === 'Endpoint' && matches('name')) {
        target = all.find(item => item.$type === 'Element' && item.name === node.name);
    } else if (node.$type === 'Update' && matches('target')) {
        target = all.find(item => ['Slider','Toggle'].includes(item.$type) && item.name === node.target);
    }
    if (!target && ['Slider','Toggle','Constant','Style','Element'].includes(node.$type) && matches('name')) target = node;
    if (!target && node.$type === 'MapExpression' && matches('parameter')) { target = node; property = 'parameter'; }
    if (!target) return undefined;
    const selection = field(target,property);
    if (!selection) return undefined;
    return {target,selection,origin:leaf.range,name:property === 'parameter' ? target.parameter : target.name};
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
        if (!symbol) return undefined;
        const description: Record<string,string> = {
            Slider:'Numeric interactive control', Toggle:'Boolean interactive control', Constant:'Computed diagram value',
            Style:'Named visual style', Element:'Diagram element', MapExpression:'Local map parameter'
        };
        return {contents:{kind:'markdown',value:'**'+symbol.name+'** — '+(description[symbol.target.$type] ?? symbol.target.$type)+'\n\n`'+symbol.selection.text+'`'},range:symbol.origin};
    }
}
