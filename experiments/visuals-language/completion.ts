import { DefaultCompletionProvider, type LangiumServices } from 'langium/lsp';
import type { LangiumDocument } from 'langium';
import { CompletionItemKind, type CompletionParams, type CompletionList, type CancellationToken } from 'vscode-languageserver';
import schema from '../../packages/visuals/diagram.schema.json';

const kinds = new Set(['canvas','row','column','group','grid','node','text','metric','math','rect','circle','line','chart']);
const elementFields: Record<string,string[]> = {
    canvas:['width','height'], row:['width','height','gap','align'], column:['width','height','gap','align'],
    group:['title','text','width','height','gap','align'], grid:['width','height','gap','columns','align'],
    node:['title','text','code','width','height','tone','action','pressed','description'],
    text:['title','text','width','height'], metric:['title','code','width','height'],
    math:['latex','title','width','height'], rect:['width','height'], circle:['width'], line:['points']
};

type Token = { image: string; startOffset: number };
const functions = ['sin','cos','sqrt','abs','pow','min','max','linspace','sum','length','at','slice','concat','formatNumber'];
type Block = { kind: string; variant?: string; used: Set<string> };

/** Use Langium's lexer, not textual brace matching: comments and strings
 * cannot accidentally introduce scopes, even in an incomplete document. */
export function propertyContext(tokens: Token[]): Block | undefined {
    const stack: Block[] = [];
    let statement: string[] = [];
    for (const { image } of tokens) {
        if (image === '{') {
            const kind = statement.includes('=') ? (statement[0] === 'style' ? 'inline-style' : 'object') : statement[0] ?? '';
            stack.push({kind, variant: kind === 'chart' ? statement[1] : undefined, used:new Set()});
            statement = [];
        } else if (image === '}') {
            stack.pop();
            statement = [];
        } else if (image === ';') {
            if (statement[1] === '=') stack.at(-1)?.used.add(statement[0]);
            statement = [];
        } else statement.push(image);
    }
    // Only offer property names at a statement boundary or partial identifier.
    if (statement.length > 0) return undefined;
    return stack.at(-1);
}

export function propertiesFor(block: Block): string[] {
    if (block.kind === 'chart') {
        const variant = schema.$defs.element.anyOf.find(entry => 'properties' in entry && entry.properties?.kind?.const === 'chart' &&
            entry.properties.chartType?.anyOf?.some(value => value.enum?.includes(block.variant ?? '')));
        const fields = Object.keys(variant?.properties ?? {}).filter(key => !['kind','id','chartType','series','x','y'].includes(key));
        return fields.filter(key => !(block.variant === 'bar' || block.variant === 'scatter') || !['showPoints','interpolation'].includes(key));
    }
    if (block.kind === 'inline-style') return Object.keys(schema.$defs.style.properties);
    if (block.kind === 'series') return ['values','styleRef','style'];
    if (block.kind === 'style') return ['width','height',...Object.keys(schema.$defs.style.properties)];
    if (kinds.has(block.kind)) return [...(elementFields[block.kind] ?? []),'style'];
    return [];
}

const details: Record<string,string> = {
    width:'Width in diagram units', height:'Height in diagram units', gap:'Spacing between children',
    xValues:'Horizontal-axis samples or categories', yDomain:'Fixed vertical-axis range [min, max]',
    showPoints:'Show markers on line or area charts', interpolation:'linear or smooth',
    latex:'LaTeX formula source', values:'Series samples', style:'Local visual properties',
    title:'Visible title', text:'Visible text'
};

export class VisualsCompletionProvider extends DefaultCompletionProvider {
    constructor(private readonly services: LangiumServices) { super(services); }

    override async getCompletion(document: LangiumDocument, params: CompletionParams, cancelToken?: CancellationToken): Promise<CompletionList> {
        const result = await super.getCompletion(document,params,cancelToken) ?? {items:[],isIncomplete:true};
        const text = document.textDocument.getText();
        const offset = document.textDocument.offsetAt(params.position);
        const prefix = /[A-Za-z_][A-Za-z_0-9]*$/.exec(text.slice(0,offset))?.[0] ?? '';
        const start = offset-prefix.length;
        const tokens = this.services.parser.Lexer.tokenize(text.slice(0,start)).tokens;
        const block = propertyContext(tokens);

        const end = offset + (/^[A-Za-z_0-9]*/.exec(text.slice(offset))?.[0].length ?? 0);
        const range = {start:document.textDocument.positionAt(start),end:document.textDocument.positionAt(end)};
        const names = block ? propertiesFor(block).filter(name => !block.used.has(name) && name.startsWith(prefix)) : [];
        const items: import('vscode-languageserver').CompletionItem[] = names.map(name => ({
            label:name, kind:CompletionItemKind.Property, detail:details[name] ?? 'Visuals property',
            textEdit:{range,newText:name}, sortText:'0'+name
        }));
        // Only add expression symbols after an assignment or expression operator.
        const previous = tokens.at(-1)?.image;
        if (!block && previous && ['=','+=','(','[',',','+','-','*','/','%','?','colon',':','=>','&&','||','!','==','!=','<','>','<=','>=','when'].includes(previous)) {
            const symbols = new Map<string,{kind:CompletionItemKind;detail:string}>();
            const root = document.parseResult.value as {members?: { $type:string; name?:string }[]};
            for (const member of root.members ?? []) {
                if (member.name && ['Slider','Toggle','Constant'].includes(member.$type)) symbols.set(member.name,{kind:CompletionItemKind.Variable,detail:member.$type === 'Constant' ? 'Computed value' : 'Interactive control'});
            }
            for (const name of functions) symbols.set(name,{kind:CompletionItemKind.Function,detail:'Visuals built-in function'});
            for (const [name,info] of symbols) {
                if (!name.startsWith(prefix)) continue;
                items.push({label:name,kind:info.kind,detail:info.detail,textEdit:{range,newText:name},sortText:'0'+name});
                names.push(name);
            }
        }
        const labels = new Set(names);
        return {isIncomplete:true,items:[...items,...result.items.filter(item=>!labels.has(item.label))]};
    }
}
