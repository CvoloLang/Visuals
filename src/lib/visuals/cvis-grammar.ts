import generated from '../../../packages/cvis/syntaxes/visuals.tmLanguage.json';

// Keep the generated lexical grammar for strings, comments, numbers and
// keywords. Contextual patterns take precedence only at identifier boundaries.
const identifier = '[A-Za-z_][A-Za-z_0-9]*';
const capture = (name: string) => ({name});
const contextual = [
  {
    match: '\\b(component)(\\s+)(' + identifier + ')(\\s*)(\\()',
    captures: {1:capture('keyword.declaration.cvis'),3:capture('entity.name.type.cvis'),5:capture('punctuation.definition.parameters.begin.cvis')}
  },
  {
    match: '\\b(use)(\\s+)(' + identifier + ')(\\s+)(' + identifier + ')',
    captures: {1:capture('keyword.control.cvis'),3:capture('entity.name.type.cvis'),5:capture('variable.other.definition.cvis')}
  },
  {
    match: '\\b(val|slider|toggle|list|control|action|style)(\\s+)(' + identifier + ')\\b',
    captures: {1:capture('keyword.declaration.cvis'),3:capture('variable.other.definition.cvis')}
  },
  {
    match: '\\b(canvas|row|column|group|grid|node|text|metric|math|rect|circle|line|cells|space|memoryLayout|bar|divider|ellipse|icon|code|table|legend|tree|polyline|polygon|path|arc|image|section|stackFlow|cardRow|chipGrid)(\\s+)(' + identifier + ')\\b',
    captures: {1:capture('support.type.cvis'),3:capture('variable.other.definition.cvis')}
  },
  {
    match: '\\b(chart)(\\s+)(line|area|bar|scatter|pie|donut|timeline|gantt)(\\s+)(' + identifier + ')\\b',
    captures: {1:capture('support.type.cvis'),3:capture('support.constant.cvis'),5:capture('variable.other.definition.cvis')}
  },
  {match:'\\b'+identifier+'\\b(?=\\s*=(?!=|>))',name:'variable.other.property.cvis'},
  {match:'\\b'+identifier+'\\b(?=\\s*=>)',name:'variable.parameter.cvis'},
  {match:'\\b(?:floor|ceil|round|trunc|mean|sort|range|hypot|clamp|lerp|sin|cos|sqrt|abs|pow|min|max|linspace|sum|length|at|slice|reverse|swap|bitAnd|bitOr|bitXor|bitNot|shiftLeft|shiftRight|concat|formatNumber|map|filter)\\b(?=\\s*\\()',name:'support.function.cvis'},
  {match:'\\b'+identifier+'\\b(?=\\s*\\()',name:'entity.name.function.cvis'},
  {match:'\\b(?:true|false)\\b',name:'constant.language.cvis'}
];

export const cvisGrammar = {
  ...generated,
  name: 'cvis',
  patterns: [...contextual, ...generated.patterns]
};
