import { EmptyFileSystem, inject } from 'langium';
import { createDefaultCoreModule, createDefaultSharedCoreModule } from 'langium';
import { VisualsGeneratedModule, VisualsGeneratedSharedModule } from './generated/module.js';
import { renderDiagramSvg } from '../../packages/visuals/src/index.ts';

const shared = inject(createDefaultSharedCoreModule(EmptyFileSystem), VisualsGeneratedSharedModule);
const services = inject(createDefaultCoreModule({ shared }), VisualsGeneratedModule);
shared.ServiceRegistry.register(services);

type Ast = { $type: string; [key: string]: any };
type Model = Record<string, any>;
const operators: Record<string,string> = { '+':'add','-':'sub','*':'mul','/':'div','%':'mod' };
const calls = new Set(['sin','cos','sqrt','abs','pow','min','max','linspace','sum','length','at','slice']);
const op = (name: string, ...args: unknown[]) => ({ $op: name, args });
function fail(node: Ast, message: string): never {
    const start = node.$cstNode?.range.start;
    throw new Error((start ? (start.line + 1) + ':' + (start.character + 1) + ': ' : '') + message);
}

export function compileVisuals(source: string): Model {
    if (source.length > 64000) throw new Error('Source exceeds 64,000 characters');
    const parsed = services.parser.LangiumParser.parse(source);
    const error = parsed.lexerErrors[0] ?? parsed.parserErrors[0];
    if (error) throw new Error(error.message);
    const root = parsed.value as Ast;
    const controls = new Set<string>(), constants = new Set<string>(), styles = new Set<string>(), ids = new Set<string>();
    const model: Model = { title: root.title };
    const edges: Model[] = [];
    const styleDimensions = new Map<string, Model>();
    for (const member of root.members as Ast[]) {
        const target = member.$type === 'Slider' ? controls : member.$type === 'Constant' ? constants : member.$type === 'Style' ? styles : undefined;
        if (!target) continue;
        if (target.has(member.name) || (target !== styles && (controls.has(member.name) || constants.has(member.name)))) fail(member,'Duplicate declaration ' + member.name);
        target.add(member.name);
    }

    function expr(node: Ast, locals = new Set<string>()): any {
        const next = (value: Ast) => expr(value, locals);
        switch (node.$type) {
            case 'NumberLiteral': case 'StringLiteral': return node.value;
            case 'BooleanLiteral': return node.value === 'true';
            case 'ArrayLiteral': return node.items.map(next);
            case 'Binary': return op(operators[node.operator],next(node.left),next(node.right));
            case 'Negation': return node.operand.$type === 'NumberLiteral' ? -node.operand.value : op('sub',0,next(node.operand));
            case 'MapExpression': return { $map:next(node.source), as:node.parameter, template:expr(node.body,new Set([...locals,node.parameter])) };
            case 'ReferenceOrCall':
                if (calls.has(node.name) && node.called) return op(node.name,...node.arguments.map(next));
                if (node.called) fail(node,'Unknown function ' + node.name);
                if (locals.has(node.name) || controls.has(node.name)) return { $var:node.name };
                if (constants.has(node.name)) return { $ref:node.name };
                return fail(node,'Unknown variable ' + node.name);
            default: return fail(node,'Unsupported expression ' + node.$type);
        }
    }
    function properties(items: Ast[], target: Model) {
        for (const p of items) {
            if (Object.hasOwn(target,p.name) || ['__proto__','constructor','prototype'].includes(p.name)) fail(p,'Duplicate or reserved property ' + p.name);
            target[p.name] = expr(p.value);
        }
    }
    // DSL styles can supply dimensions, but the renderer's named styles
    // contain paint properties only. Collect definitions before lowering
    // elements so forward style references behave identically.
    for (const member of root.members as Ast[]) {
        if (member.$type !== 'Style') continue;
        const definition: Model = {};
        properties(member.properties,definition);
        const dimensions: Model = {};
        for (const key of ['width','height']) {
            if (!Object.hasOwn(definition,key)) continue;
            dimensions[key] = definition[key];
            delete definition[key];
        }
        styleDimensions.set(member.name,dimensions);
        (model.styles ??= Object.create(null))[member.name] = definition;
    }

    function connection(node: Ast) {
        const edge = { from:node.from.name, to:node.to.name, fromSide:node.from.side, toSide:node.to.side, arrow:true };
        properties(node.properties,edge);
        edges.push(edge);
    }
    function element(node: Ast, parent?: string): Model {
        const result: Model = { kind:node.kind };
        if (node.name) {
            if (ids.has(node.name)) fail(node,'Duplicate element ' + node.name);
            ids.add(node.name); result.id = node.name;
        }
        if (node.style) {
            if (!styles.has(node.style)) fail(node,'Unknown style ' + node.style);
            result.styleRef = node.style;
        }
        if (node.variant) result.chartType = node.variant;
        if (node.label !== undefined) result[node.kind === 'math' ? 'latex' : node.kind === 'text' ? 'text' : 'title'] = node.label;
        const args = node.arguments.map((arg: Ast) => expr(arg));
        if (args.length) {
            if (args.length !== 2) fail(node,'Expected two coordinates or canvas dimensions');
            if (parent === 'canvas') [result.x,result.y] = args;
            else if (node.kind === 'canvas') [result.width,result.height] = args;
            else fail(node,'Coordinates require a canvas parent');
        }
        const children: Model[] = [], series: Model[] = [];
        for (const item of node.members as Ast[]) {
            if (item.$type === 'Property') properties([item],result);
            else if (item.$type === 'Element') children.push(element(item,node.kind));
            else if (item.$type === 'Connection') connection(item);
            else if (item.$type === 'Series') {
                const entry = { id:'s'+series.length, label:item.label };
                properties(item.properties,entry); series.push(entry);
            }
        }
        if (node.style) {
            for (const [key,value] of Object.entries(styleDimensions.get(node.style) ?? {})) {
                if (!Object.hasOwn(result,key)) result[key] = value;
            }
        }
        if (children.length) result.children = children;
        if (series.length) result.series = series;
        if (Array.isArray(result.points)) result.points = result.points.map((point: any) => Array.isArray(point) && point.length === 2 ? {x:point[0],y:point[1]} : point);
        return result;
    }
    for (const member of root.members as Ast[]) {
        switch (member.$type) {
            case 'Slider': {
                const slider: Model = { kind:'slider',id:member.name,label:member.name,min:expr(member.minimum),max:expr(member.maximum),default:expr(member.initial) };
                if (member.step) slider.step = expr(member.step);
                if (member.rate) slider.playbackRate = expr(member.rate);
                (model.controls ??= []).push(slider); break;
            }
            case 'Constant': (model.data ??= Object.create(null))[member.name] = expr(member.value); break;
            case 'Style': break;
            case 'Element':
                if (model.body) fail(member,'Only one root element is allowed');
                model.body = element(member); break;
            case 'Connection': connection(member); break;
        }
    }
    if (!model.body) fail(root,'Expected a root element');
    if (edges.length) model.edges = edges;
    // Reuse the renderer's existing validation, rather than duplicating its contracts.
    renderDiagramSvg(JSON.stringify(model));
    return model;
}
