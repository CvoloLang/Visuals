import { EmptyFileSystem, inject } from 'langium';
import { createDefaultCoreModule, createDefaultSharedCoreModule } from 'langium';
import { VisualsGeneratedModule, VisualsGeneratedSharedModule } from './generated/module.ts';
import { renderDiagramFigure } from '@cvolo/visuals';

const shared = inject(createDefaultSharedCoreModule(EmptyFileSystem), VisualsGeneratedSharedModule);
const services = inject(createDefaultCoreModule({ shared }), VisualsGeneratedModule);
shared.ServiceRegistry.register(services);

type Ast = { $type: string; [key: string]: any };
type Model = Record<string, any>;
const operators: Record<string,string> = { '+':'add','-':'sub','*':'mul','/':'div','%':'mod','==':'eq','!=':'ne','<':'lt','<=':'lte','>':'gt','>=':'gte' };
const calls = new Set(['sin','cos','sqrt','abs','pow','min','max','linspace','sum','length','at','slice','reverse','swap','bitAnd','bitOr','bitXor','bitNot','shiftLeft','shiftRight','floor','ceil','round','trunc','mean','sort','range','hypot','clamp','lerp']);
const op = (name: string, ...args: unknown[]) => ({ $op: name, args });
function fail(node: Ast, message: string): never {
    const start = node.$cstNode?.range.start;
    throw new Error((start ? (start.line + 1) + ':' + (start.character + 1) + ': ' : '') + message);
}

export function compileVisuals(source: string): Model {
    if (source.length > 64000) throw new Error('Source exceeds 64,000 characters');
    const parsed = services.parser.LangiumParser.parse(source);
    const lexer = parsed.lexerErrors[0];
    if (lexer) throw new Error((lexer.line ?? 1) + ':' + (lexer.column ?? 1) + ': ' + lexer.message);
    const parser = parsed.parserErrors[0];
    if (parser) {
        const token = parser.token;
        const lines = source.split(/\r?\n/);
        const line = Number.isFinite(token.startLine) ? token.startLine : lines.length;
        const column = Number.isFinite(token.startColumn) ? token.startColumn : lines[lines.length - 1].length + 1;
        throw new Error(line + ':' + column + ': ' + parser.message);
    }
    const root = parsed.value as Ast;
    const controls = new Set<string>(), constants = new Set<string>(), styles = new Set<string>(), ids = new Set<string>(), actions = new Set<string>();
    const model: Model = { title: root.title };
    const edges: Model[] = [];
    const components = new Map<string, Ast>();
    const componentNames = new Map<string, Map<string, Ast>>();
    let expanded = 0;
    const styleDimensions = new Map<string, Model>();
    for (const member of root.members as Ast[]) {
        if (member.$type === 'Component') {
            if (components.has(member.name)) fail(member,'Duplicate component ' + member.name);
            if (new Set(member.parameters).size !== member.parameters.length) fail(member,'Duplicate component parameter');
            components.set(member.name,member);
        }
        const target = (['Slider','Toggle','ListControl','ControlDeclaration'].includes(member.$type)) ? controls : member.$type === 'Constant' ? constants : member.$type === 'Style' ? styles : member.$type === 'Action' ? actions : undefined;
        if (!target) continue;
        if (target.has(member.name) || ((target === controls || target === constants) && (controls.has(member.name) || constants.has(member.name)))) fail(member,'Duplicate declaration ' + member.name);
        target.add(member.name);
    }

    function expr(node: Ast, locals = new Set<string>(), bindings = new Map<string, unknown>()): any {
        const next = (value: Ast) => expr(value, locals, bindings);
        switch (node.$type) {
            case 'NumberLiteral': case 'StringLiteral': return node.value;
            case 'BooleanLiteral': return node.value === 'true';
            case 'ObjectLiteral': {
                const value: Model = {};
                for (const property of node.properties as Ast[]) {
                    if (Object.hasOwn(value,property.name) || ['__proto__','constructor','prototype'].includes(property.name)) fail(property,'Duplicate or reserved property ' + property.name);
                    value[property.name] = next(property.value);
                }
                return value;
            }
            case 'ArrayLiteral': return node.items.map(next);
            case 'Binary':
                if (node.operator === '&&') return { $if:next(node.left), then:op('and',true,next(node.right)), else:false };
                if (node.operator === '||') return { $if:next(node.left), then:true, else:op('or',false,next(node.right)) };
                return op(operators[node.operator],next(node.left),next(node.right));
            case 'LogicalNot': return op('not',next(node.operand));
            case 'ConditionalExpression': return { $if:next(node.condition), then:next(node.yes), else:next(node.no) };
            case 'Negation': return node.operand.$type === 'NumberLiteral' ? -node.operand.value : op('sub',0,next(node.operand));
            case 'FieldExpression':
                if (['constructor','prototype','__proto__'].includes(node.field)) fail(node,'Reserved field ' + node.field);
                return op('field',next(node.source),node.field);
            case 'IndexExpression': return op('at',next(node.source),next(node.index));
            case 'MapExpression': {
                if (node.indexParameter === node.parameter) fail(node,'Duplicate map parameter');
                const names = [node.parameter,...(node.indexParameter ? [node.indexParameter] : [])];
                if (names.some(name => controls.has(name) || locals.has(name))) fail(node,'Map variable shadows an existing variable');
                const result: Model = { [node.method === 'filter' ? '$filter' : '$map']:next(node.source), as:node.parameter, template:expr(node.body,new Set([...locals,...names]),bindings) };
                if (node.indexParameter) result.index = node.indexParameter;
                return result;
            }
            case 'ReferenceOrCall':
                if (node.called && node.name === 'concat') return { $concat:node.arguments.map(next) };
                if (node.called && (node.name === 'fields' || node.name === 'fieldCode')) {
                    const [control] = node.arguments;
                    if (node.arguments.length !== 1 || control.$type !== 'ReferenceOrCall' || control.called || !controls.has(control.name) ||
                        locals.has(control.name) || bindings.has(control.name)) fail(node,node.name + ' expects a fields control identifier');
                    const declaration = (root.members as Ast[]).find(member => member.name === control.name && member.$type === 'ControlDeclaration');
                    if (!declaration || declaration.kind !== 'fields') fail(node,node.name + ' requires a fields control');
                    return { [node.name === 'fields' ? '$fields' : '$fieldCode']:control.name };
                }
                if (node.called && node.name === 'layout') {
                    const [fields,pick] = node.arguments;
                    if (node.arguments.length !== 2) fail(node,'layout expects a field array and a literal projection');
                    if (pick.$type !== 'StringLiteral' || !['size','alignment','padding','segments'].includes(pick.value)) fail(node,'Invalid layout projection');
                    return { $layout:next(fields),pick:pick.value };
                }
                if (node.called && node.name === 'numbers') {
                    const [control,pick,rowOffset,columnOffset] = node.arguments;
                    if (node.arguments.length < 2 || node.arguments.length > 4 || control.$type !== 'ReferenceOrCall' || control.called || !controls.has(control.name) ||
                        locals.has(control.name) || bindings.has(control.name)) fail(node,'numbers expects a control identifier, a literal projection and optional offsets');
                    if (pick.$type !== 'StringLiteral' || !['grid','transpose','rows','columns','length','sum'].includes(pick.value)) fail(node,'Invalid numbers projection');
                    const declaration = (root.members as Ast[]).find(member => member.name === control.name && member.$type === 'ControlDeclaration');
                    if (!declaration || !['array','matrix'].includes(declaration.kind)) fail(node,'numbers requires an array or matrix control');
                    const result: Model = { $numbers:control.name,pick:pick.value };
                    if (rowOffset) result.rowOffset = next(rowOffset);
                    if (columnOffset) result.columnOffset = next(columnOffset);
                    return result;
                }
                if (node.called && node.name === 'mask') {
                    const [control,pick] = node.arguments;
                    if (node.arguments.length !== 2 || control.$type !== 'ReferenceOrCall' || control.called || !controls.has(control.name) ||
                        locals.has(control.name) || bindings.has(control.name)) fail(node,'mask expects a control identifier and a literal projection');
                    if (pick.$type !== 'StringLiteral' || !['unsigned','signed','binary','hex','used','free','capacity','layout'].includes(pick.value)) fail(node,'Invalid mask projection');
                    const declaration = (root.members as Ast[]).find(member => member.name === control.name && member.$type === 'ControlDeclaration');
                    if (!declaration || !['bits','blocks'].includes(declaration.kind)) fail(node,'mask requires a bits or blocks control');
                    return { $mask:control.name,pick:pick.value };
                }
                if (node.called && node.name === 'formatNumber') {
                    if (node.arguments.length < 1 || node.arguments.length > 2) fail(node,'formatNumber expects a value and optional literal precision');
                    const result: Model = { $format:'number',value:next(node.arguments[0]) };
                    if (node.arguments.length === 2) {
                        const digits = next(node.arguments[1]);
                        if (!Number.isInteger(digits) || digits < 0 || digits > 6) fail(node,'Precision must be a literal integer from 0 to 6');
                        result.digits = digits;
                    }
                    return result;
                }
                if (calls.has(node.name) && node.called) return op(node.name,...node.arguments.map(next));
                if (node.called) fail(node,'Unknown function ' + node.name);
                if (locals.has(node.name)) return { $var:node.name };
                if (bindings.has(node.name)) return bindings.get(node.name);
                if (controls.has(node.name)) return { $var:node.name };
                if (constants.has(node.name)) return { $ref:node.name };
                return fail(node,'Unknown variable ' + node.name);
            default: return fail(node,'Unsupported expression ' + node.$type);
        }
    }
    function properties(items: Ast[], target: Model, bindings = new Map<string, unknown>()) {
        for (const p of items) {
            if (Object.hasOwn(target,p.name) || ['__proto__','constructor','prototype'].includes(p.name)) fail(p,'Duplicate or reserved property ' + p.name);
            target[p.name] = expr(p.value,new Set(),bindings);
        }
    }
    // Flatten style inheritance before exporting the existing paint-only model.
    // Dimensions remain element defaults rather than renderer paint properties.
    const styleDeclarations = new Map<string, Ast>(
        (root.members as Ast[]).filter(member => member.$type === 'Style').map(member => [member.name,member])
    );
    const resolvedStyles = new Map<string, Model>();
    const activeStyles = new Set<string>();
    function resolveStyle(member: Ast): Model {
        const cached = resolvedStyles.get(member.name);
        if (cached) return cached;
        if (activeStyles.has(member.name)) fail(member,'Recursive style dependency ' + member.name);
        if (activeStyles.size >= 64) fail(member,'Style dependency depth exceeds 64');
        activeStyles.add(member.name);
        const own: Model = {};
        properties(member.properties,own);
        let definition = own;
        if (member.baseStyle) {
            const base = styleDeclarations.get(member.baseStyle);
            if (!base) fail(member,'Unknown base style ' + member.baseStyle);
            definition = { ...resolveStyle(base), ...own };
        }
        activeStyles.delete(member.name);
        resolvedStyles.set(member.name,definition);
        return definition;
    }
    for (const member of styleDeclarations.values()) {
        const definition = { ...resolveStyle(member) };
        const dimensions: Model = {};
        for (const key of ['width','height']) {
            if (!Object.hasOwn(definition,key)) continue;
            dimensions[key] = definition[key];
            delete definition[key];
        }
        styleDimensions.set(member.name,dimensions);
        (model.styles ??= Object.create(null))[member.name] = definition;
    }

    function connection(node: Ast, bindings = new Map<string, unknown>(), scope?: string) {
        const qualify = (name: string) => scope ? scope + '.' + name : name;
        const edge = { from:qualify(node.from.parts.join('.')), to:qualify(node.to.parts.join('.')), fromSide:node.from.side, toSide:node.to.side, arrow:true };
        properties(node.properties,edge,bindings);
        edges.push(edge);
    }
    function element(node: Ast, parent?: string, bindings = new Map<string, unknown>(), instanceId?: string, scope?: string): Model {
        if (++expanded > 60) fail(node,'Component expansion exceeds 60 elements');
        const result: Model = { kind:node.kind === 'memoryLayout' ? 'memory-layout' : node.kind };
        if (instanceId && node.name) fail(node,'Component root must not declare an ID; use the instance name');
        const id = instanceId ?? (node.name && scope ? scope + '.' + node.name : node.name);
        if (id) {
            if (ids.has(id)) fail(node,'Duplicate element ' + id);
            ids.add(id); result.id = id;
        }
        if (node.style) {
            if (!styles.has(node.style)) fail(node,'Unknown style ' + node.style);
            result.styleRef = node.style;
        }
        if (node.variant) result.chartType = node.variant;
        if (node.label !== undefined) result[node.kind === 'math' ? 'latex' : node.kind === 'text' ? 'text' : 'title'] = node.label;
        const args = node.arguments.map((arg: Ast) => expr(arg,new Set(),bindings));
        if (args.length) {
            if (parent === 'canvas') {
                if (args.length !== 2) fail(node,'Expected two canvas coordinates');
                [result.x,result.y] = args;
            } else if (node.kind === 'circle' && args.length === 1) {
                result.width = args[0];
            } else if (['canvas','rect'].includes(node.kind) && args.length === 2) {
                [result.width,result.height] = args;
            } else {
                fail(node,'Expected two coordinates or dimensions (one diameter for a circle)');
            }
        }
        for (const argument of node.namedArguments ?? []) {
            if (!['x','y','width','height'].includes(argument.name)) fail(argument,'Unknown geometry argument ' + argument.name);
            if (Object.hasOwn(result,argument.name)) fail(argument,'Duplicate geometry argument ' + argument.name);
            result[argument.name] = expr(argument.value,new Set(),bindings);
        }
        const children: Model[] = [], series: Model[] = [], slices: Model[] = [], intervals: Model[] = [];
        for (const item of node.members as Ast[]) {
            if (item.$type === 'Property') properties([item],result,bindings);
            else if (item.$type === 'Element') children.push(element(item,node.kind,bindings,undefined,scope));
            else if (item.$type === 'Instance') children.push(instance(item,node.kind,bindings,scope));
            else if (item.$type === 'Connection') connection(item,bindings,scope);
            else if (['Series','Slice','Interval'].includes(item.$type)) {
                const [key, entries, prefix] = item.$type === 'Series' ? ['series',series,'s'] as const :
                    item.$type === 'Slice' ? ['slices',slices,'p'] as const : ['intervals',intervals,'i'] as const;
                if (node.kind !== 'chart' || !(key === 'series' ? ['line','area','bar','scatter'] : key === 'slices' ? ['pie','donut'] : ['timeline','gantt']).includes(node.variant)) {
                    fail(item,'Invalid ' + key + ' declaration for element kind');
                }
                const entry: Model = { id:item.name ?? prefix+entries.length, label:item.label };
                if (item.style) {
                    if (!styles.has(item.style)) fail(item,'Unknown style ' + item.style);
                    entry.styleRef = item.style;
                }
                properties(item.properties,entry,bindings);
                if (entries.some(existing => existing.id === entry.id)) fail(item,'Duplicate chart entry ' + entry.id);
                entries.push(entry);
            }
        }
        if (node.style) {
            for (const [key,value] of Object.entries(styleDimensions.get(node.style) ?? {})) {
                if (!Object.hasOwn(result,key)) result[key] = value;
            }
        }
        if (children.length) {
            if (Object.hasOwn(result,'children')) fail(node,'Cannot combine children property with nested elements');
            result.children = children;
        }
        for (const [key,entries] of [['series',series],['slices',slices],['intervals',intervals]] as const) {
            if (!entries.length) continue;
            if (Object.hasOwn(result,key)) fail(node,'Cannot combine ' + key + ' property with ' + key + ' declarations');
            result[key] = entries;
        }
        if (Array.isArray(result.points)) result.points = result.points.map((point: any) => Array.isArray(point) && point.length === 2 ? {x:point[0],y:point[1]} : point);
        return result;
    }
    // A nested instance owns a qualified ID in its enclosing instance.
    // Validate the declaration graph before expansion, including unused components.
    /** Resolve argument order without evaluating expressions in the callee's scope. */
    function instanceArguments(node: Ast, component: Ast): Ast[] {
        const parameters: string[] = component.parameters;
        if (!node.namedArguments?.length) {
            if (parameters.length !== node.arguments.length) fail(node,'Component ' + node.component + ' expects ' + parameters.length + ' arguments');
            return node.arguments;
        }
        const supplied = new Map<string, Ast>();
        for (const argument of node.namedArguments as Ast[]) {
            if (!parameters.includes(argument.name)) fail(argument,'Unknown parameter ' + argument.name + ' of component ' + node.component);
            if (supplied.has(argument.name)) fail(argument,'Duplicate argument ' + argument.name);
            supplied.set(argument.name,argument.value);
        }
        return parameters.map(name => {
            const value = supplied.get(name);
            if (!value) fail(node,'Missing argument ' + name + ' of component ' + node.component);
            return value;
        });
    }

    const validated = new Set<string>();
    const visiting = new Set<string>();
    function validateComponent(component: Ast) {
        if (validated.has(component.name)) return;
        visiting.add(component.name);
        if (component.body.name) fail(component.body,'Component root must not declare an ID; use the instance name');
        const localIds = new Map<string, Ast>();
        const localEdges: Ast[] = [];
        function visit(node: Ast) {
            if (node.name) {
                if (localIds.has(node.name)) fail(node,'Duplicate element ' + node.name);
                localIds.set(node.name,node);
            }
            for (const item of node.members ?? []) {
                if (item.$type === 'Connection') localEdges.push(item);
                if (item.$type === 'Property' && item.name === 'id') fail(item,'Component IDs are assigned by the instance');
                if (item.$type === 'Element') visit(item);
                if (item.$type === 'Instance') {
                    if (localIds.has(item.name)) fail(item,'Duplicate element ' + item.name);
                    localIds.set(item.name,item);
                    const nested = components.get(item.component);
                    if (!nested) fail(item,'Unknown component ' + item.component);
                    instanceArguments(item,nested);
                    if (visiting.has(nested.name)) fail(item,'Recursive component dependency: ' + nested.name);
                    if (visiting.size >= 60) fail(item,'Component dependency depth exceeds 60');
                    validateComponent(nested);
                }
            }
        }
        visit(component.body);
        componentNames.set(component.name,localIds);
        for (const edge of localEdges) {
            for (const endpoint of [edge.from,edge.to]) {
                let scopeNames = localIds;
                const parts: string[] = endpoint.parts;
                const name = parts.join('.');
                for (let i = 0; i < parts.length; i++) {
                    const target = scopeNames.get(parts[i]);
                    if (!target) fail(endpoint,'Unknown local element ' + name);
                    if (i === parts.length - 1) break;
                    if (target.$type !== 'Instance') fail(endpoint,'Expected component instance in endpoint ' + name);
                    scopeNames = componentNames.get(target.component)!;
                }
            }
        }
        visiting.delete(component.name);
        validated.add(component.name);
    }
    for (const component of components.values()) validateComponent(component);

    function instance(node: Ast, parent?: string, outer = new Map<string, unknown>(), scope?: string): Model {
        const component = components.get(node.component);
        if (!component) return fail(node,'Unknown component ' + node.component);
        const args = instanceArguments(node,component);
        const bindings = new Map<string,unknown>();
        for (let i = 0; i < component.parameters.length; i++) {
            bindings.set(component.parameters[i],expr(args[i],new Set(),outer));
        }
        const id = scope ? scope + '.' + node.name : node.name;
        return element(component.body,parent,bindings,id,id);
    }

    for (const member of root.members as Ast[]) {
        switch (member.$type) {
            case 'Slider': {
                const slider: Model = { kind:'slider',id:member.name,label:member.name,min:expr(member.minimum),max:expr(member.maximum),default:expr(member.initial) };
                if (member.step) slider.step = expr(member.step);
                if (member.rate) slider.playbackRate = expr(member.rate);
                (model.controls ??= []).push(slider); break;
            }
            case 'Toggle':
                (model.controls ??= []).push({kind:'toggle',id:member.name,label:member.name,default:member.initial === 'true'}); break;
            case 'ListControl': {
                const list: Model = {kind:'list',id:member.name,label:member.name,itemType:member.itemType,default:expr(member.initial)};
                if (member.capacity !== undefined) list.maxLength = member.capacity;
                (model.controls ??= []).push(list); break;
            }
            case 'ControlDeclaration': {
                const control: Model = {kind:member.kind,id:member.name,label:member.label ?? member.name};
                properties(member.properties,control);
                (model.controls ??= []).push(control); break;
            }
            case 'Action': {
                const action: Model = {id:member.name,label:member.label,updates:member.updates.map((update: Ast) => {
                    if (!controls.has(update.target)) fail(update,'Unknown action target ' + update.target);
                    if (update.append) return {target:update.target,op:'append',value:expr(update.value)};
                    if (update.remove) return {target:update.target,op:'remove',...(update.index ? {index:expr(update.index)} : {})};
                    if (update.reset) return {target:update.target,op:'reset'};
                    if (update.flip) return {target:update.target,op:'toggle'};
                    if (update.decrement) return {target:update.target,op:'increment',value:op('sub',0,expr(update.decrement))};
                    if (update.increment) return {target:update.target,op:'increment',value:expr(update.increment)};
                    return {target:update.target,op:'set',value:expr(update.value)};
                })};
                if (member.hidden) action.toolbar = false;
                if (member.condition) action.enabledWhen = expr(member.condition);
                (model.actions ??= []).push(action); break;
            }
            case 'EdgesDeclaration':
                if (Object.hasOwn(model,'edges')) fail(member,'Duplicate edges declaration');
                model.edges = expr(member.value); break;
            case 'SharedDeclaration':
                if (Object.hasOwn(model,'shared')) fail(member,'Duplicate shared declaration');
                model.shared = expr(member.value); break;
            case 'MotionDeclaration':
                if (Object.hasOwn(model,'motion')) fail(member,'Duplicate motion declaration');
                model.motion = expr(member.value); break;
            case 'Constant': (model.data ??= Object.create(null))[member.name] = expr(member.value); break;
            case 'Style': case 'Component': break;
            case 'Instance':
                if (model.body) fail(member,'Only one root element is allowed');
                model.body = instance(member); break;
            case 'Element':
                if (model.body) fail(member,'Only one root element is allowed');
                model.body = element(member); break;
            case 'Connection': connection(member); break;
        }
    }
    if (!model.body) fail(root,'Expected a root element');
    if (edges.length) {
        if (Object.hasOwn(model,'edges')) fail(root,'Cannot combine edges declaration with connections');
        model.edges = edges;
    }
    // Reuse the renderer's existing validation, rather than duplicating its contracts.
    renderDiagramFigure(JSON.stringify(model),'en','dsl-validation');
    return model;
}
