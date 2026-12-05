import { GrammarUtils, type AstNode } from 'langium';
import { AbstractSemanticTokenProvider, AbstractInlayHintProvider, type SemanticTokenAcceptor, type InlayHintAcceptor } from 'langium/lsp';
import { builtinHelp } from './help.ts';

type VisualNode = AstNode & {name?:string; called?:boolean; parameters?:string[]; arguments?:AstNode[]; component?:string; parameter?:string; indexParameter?:string; body?:AstNode; members?:VisualNode[]};

function rootOf(node: VisualNode): VisualNode {
    while (node.$container) node = node.$container as VisualNode;
    return node;
}

function valueKind(node: VisualNode): {type:string; modifier?:string} | undefined {
    let child: AstNode = node;
    for (let parent = node.$container as VisualNode | undefined; parent; child = parent, parent = parent.$container as VisualNode | undefined) {
        if (parent.$type === 'MapExpression' && parent.body === child && (parent.parameter === node.name || parent.indexParameter === node.name)) return {type:'parameter'};
        if (parent.$type === 'Component' && parent.parameters?.includes(node.name ?? '')) return {type:'parameter',modifier:'readonly'};
    }
    const declaration = rootOf(node).members?.find(member => ['Constant','Slider','Toggle','ListControl','ControlDeclaration'].includes(member.$type) && member.name === node.name);
    if (declaration) return {type:'variable',modifier:declaration.$type === 'Constant' ? 'readonly' : undefined};
    return undefined;
}

export class VisualsSemanticTokenProvider extends AbstractSemanticTokenProvider {
    protected highlightElement(astNode: AstNode, accept: SemanticTokenAcceptor): void {
        const node = astNode as VisualNode;
        function mark(property: string, type: string, modifier?: string | string[]) {
            for (const cst of GrammarUtils.findNodesForProperty(node.$cstNode,property)) {
                if (cst.length > 0) accept({cst,type,modifier});
            }
        }
        switch (node.$type) {
            case 'Component':
                mark('name','type','declaration');
                mark('parameters','parameter',['declaration','readonly']);
                break;
            case 'Instance':
                mark('component','type');
                mark('name','variable','declaration');
                break;
            case 'Constant':
                mark('name','variable',['declaration','readonly']);
                break;
            case 'Slider': case 'Toggle': case 'ListControl': case 'ControlDeclaration': case 'Element': case 'Style': case 'Action':
                mark('name','variable','declaration');
                if (node.$type === 'Element') mark('style','variable');
                break;
            case 'Property':
                mark('name','property');
                break;
            case 'MapExpression':
                mark('parameter','parameter','declaration');
                mark('indexParameter','parameter','declaration');
                break;
            case 'ReferenceOrCall':
                if (node.called && Object.hasOwn(builtinHelp,node.name ?? '')) mark('name','function','defaultLibrary');
                else if (!node.called) {
                    const kind = valueKind(node);
                    if (kind) mark('name',kind.type,kind.modifier);
                }
                break;
            case 'Endpoint':
                mark('name','variable');
                break;
            case 'Update':
                mark('target','variable','modification');
                break;
        }
    }
}

export class VisualsInlayHintProvider extends AbstractInlayHintProvider {
    computeInlayHint(astNode: AstNode, accept: InlayHintAcceptor): void {
        const node = astNode as VisualNode;
        let parameters: string[] | undefined;
        if (node.$type === 'ReferenceOrCall' && node.called && Object.hasOwn(builtinHelp,node.name ?? '')) {
            const signature = builtinHelp[node.name!].signature;
            parameters = signature.slice(signature.indexOf('(')+1,-1).split(', ').map(name => name.replace(/\?$/,''));
        } else if (node.$type === 'Instance') {
            parameters = rootOf(node).members?.find(member => member.$type === 'Component' && member.name === node.component)?.parameters;
        }
        if (!parameters || parameters.length < 2) return;
        for (const [index,arg] of (node.arguments ?? []).entries()) {
            const name = parameters[index];
            const cst = arg.$cstNode;
            if (!name || !cst || cst.length === 0 || cst.text === name) continue;
            accept({position:cst.range.start,label:name+':',kind:2,paddingRight:true});
        }
    }
}
