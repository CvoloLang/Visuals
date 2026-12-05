import type { LangiumDocument } from 'langium';
import type { LangiumServices } from 'langium/lsp';
import type { SignatureHelp, SignatureHelpParams } from 'vscode-languageserver';
import { builtinHelp } from './help.ts';

const parameterDocs: Record<string, string[]> = {
    sin:['Angle in radians.'], cos:['Angle in radians.'], sqrt:['Nonnegative number.'],
    abs:['Number whose magnitude is returned.'], pow:['Base number.','Exponent.'],
    min:['First number.','Second number.'], max:['First number.','Second number.'],
    linspace:['Inclusive starting value.','Inclusive ending value, greater than start.','Integer sample count from 2 to 64.'],
    sum:['Numeric array.'], length:['Array or string.'], at:['Array.','Zero-based integer index.'],
    slice:['Array.','Inclusive starting index.','Exclusive ending index.'],
    concat:['Values to concatenate.'], formatNumber:['Number to format.','Optional literal integer precision from 0 to 6.']
};

export class VisualsSignatureHelpProvider {
    constructor(private readonly services: LangiumServices) {}

    get signatureHelpOptions() {
        return {triggerCharacters:['(', ','],retriggerCharacters:[',', ')']};
    }

    provideSignatureHelp(document: LangiumDocument, params: SignatureHelpParams): SignatureHelp | undefined {
        const source = document.textDocument.getText();
        const offset = document.textDocument.offsetAt(params.position);
        const tokens = this.services.parser.Lexer.tokenize(source.slice(0,offset)).tokens;
        const frames: {open:string; name?:string; component?:string; index:number}[] = [];
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i].image;
            if (['(', '[', '{'].includes(token)) {
                const name = token === '(' ? tokens[i-1]?.image : undefined;
                const component = token === '(' && tokens[i-3]?.image === 'use' ? tokens[i-2]?.image : undefined;
                frames.push({open:token,name,component,index:0});
            } else if ([')',']','}'].includes(token)) {
                const expected = token === ')' ? '(' : token === ']' ? '[' : '{';
                if (frames.at(-1)?.open === expected) frames.pop();
            } else if (token === ',' && frames.at(-1)?.open === '(') {
                frames[frames.length-1].index++;
            }
        }

        const frame = frames.at(-1);
        if (!frame || frame.open !== '(' || !frame.name) return undefined;
        let label: string;
        let description: string;
        let parameters: string[];
        let docs: string[] = [];
        if (frame.component) {
            const root = document.parseResult.value as {members?: {$type:string;name?:string;parameters?:string[]}[]};
            const component = root.members?.find(member => member.$type === 'Component' && member.name === frame.component);
            if (!component) return undefined;
            parameters = component.parameters ?? [];
            label = frame.component+'('+parameters.join(', ')+')';
            description = 'Instantiates the reusable component '+frame.component+'.';
        } else if (Object.hasOwn(builtinHelp,frame.name)) {
            const help = builtinHelp[frame.name];
            label = help.signature;
            description = help.description;
            parameters = label.slice(label.indexOf('(')+1,-1).split(', ').filter(Boolean);
            docs = parameterDocs[frame.name] ?? [];
        } else return undefined;

        const activeParameter = Math.min(frame.index,Math.max(0,parameters.length-1));
        return {
            signatures:[{label,documentation:description,parameters:parameters.map((label,index)=>({label,documentation:docs[index]}))}],
            activeSignature:0,
            activeParameter
        };
    }
}
