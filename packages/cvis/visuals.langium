grammar Visuals

entry Diagram:
    'diagram' title=STRING '{' members+=Member* '}';

Member:
    Slider | Toggle | ListControl | ControlDeclaration | Action | Constant | Style | Component | Instance | Element | Connection | MotionDeclaration | SharedDeclaration | EdgesDeclaration;

EdgesDeclaration:
    'edges' '=' value=Expression ';';

SharedDeclaration:
    'shared' '=' value=Expression ';';

MotionDeclaration:
    'motion' '=' value=Expression ';';

Slider:
    'slider' name=ID '=' initial=Expression 'in' minimum=Expression '..' maximum=Expression
    ('step' step=Expression)? ('rate' rate=Expression)? ';';

Toggle:
    'toggle' name=ID '=' initial=('true' | 'false') ';';

ListControl:
    'list' name=ID ':' itemType=('number' | 'string' | 'boolean') '=' initial=Expression ('capacity' capacity=NUMBER)? ';';

ControlDeclaration:
    'control' name=ID (label=STRING)? ':' kind=ControlKind '{' properties+=Property* '}';

ControlKind returns string:
    'slider' | 'number' | 'toggle' | 'text' | 'list' | 'tabs' | 'select' | 'steps' | 'array' | 'matrix' | 'bits' | 'blocks' | 'fields';

Action:
    'action' name=ID label=STRING (hidden?='hidden')? ('when' condition=Expression)?
    '{' updates+=Update* '}';

Update:
    target=ID ('=' value=Expression | '+=' increment=Expression | '-=' decrement=Expression) ';' |
    reset?='reset' target=ID ';' |
    flip?='toggle' target=ID ';' |
    append?='append' target=ID '(' value=Expression ')' ';' |
    remove?='remove' target=ID ('(' index=Expression ')')? ';';

Constant:
    'val' name=ID '=' value=Expression ';';

Style:
    'style' name=ID (':' baseStyle=ID)? '{' properties+=Property* '}';

Component:
    'component' name=ID '(' (parameters+=ID (',' parameters+=ID)*)? ')'
    '{' body=Element '}';

Instance:
    'use' component=ID name=ID '(' (namedArguments+=ComponentArgument (',' namedArguments+=ComponentArgument)* | arguments+=Expression (',' arguments+=Expression)*)? ')' ';';

ComponentArgument:
    name=ID ':' value=Expression;

Element:
    (kind='chart' variant=ChartKind | kind=ElementKind) (name=ID)? (label=STRING)?
    ('(' (namedArguments+=NamedArgument (',' namedArguments+=NamedArgument)* | arguments+=Expression (',' arguments+=Expression)*) ')')?
    (':' style=ID)?
    ('{' members+=ElementMember* '}' | ';');

NamedArgument:
    name=PropertyName ':' value=Expression;

ElementMember:
    Property | Element | Instance | Connection | Series | Slice | Interval;

Series:
    'series' (name=ID)? label=STRING (':' style=ID)? '{' properties+=Property* '}';

Slice:
    'slice' (name=ID)? label=STRING (':' style=ID)? '{' properties+=Property* '}';

Interval:
    'interval' (name=ID)? label=STRING (':' style=ID)? '{' properties+=Property* '}';

Property:
    name=PropertyName '=' value=Expression ';';

PropertyName returns string: ID | 'step' | 'width' | 'height' | 'style' | 'action' | 'series' | 'capacity' | 'string' | 'boolean' | 'append' | 'remove' | 'control' | 'hidden' | 'motion' | 'slice' | 'interval' | 'slider' | 'number' | 'toggle' | 'list' | 'tabs' | 'select' | 'steps' | 'array' | 'matrix' | 'bits' | 'blocks' | 'fields' | ElementKind;

Connection:
    from=Endpoint '->' to=Endpoint ('{' properties+=Property* '}' | ';');

Endpoint:
    parts+=ID '.' (parts+=ID '.')* side=Side;

ElementKind returns string:
    'canvas' | 'row' | 'column' | 'group' | 'grid' | 'node' | 'text' |
    'metric' | 'math' | 'rect' | 'circle' | 'line' |
    'cells' | 'space' | 'memoryLayout' | 'bar' | 'divider' | 'ellipse' | 'icon' | 'code' | 'table' | 'legend' | 'tree' | 'polyline' | 'polygon' | 'path' | 'arc' | 'image' | 'section' | 'stackFlow' | 'cardRow' | 'chipGrid';

ChartKind returns string:
    'line' | 'area' | 'bar' | 'scatter' | 'pie' | 'donut' | 'timeline' | 'gantt';

Side returns string:
    'top' | 'right' | 'bottom' | 'left';

Expression:
    Conditional;

Conditional infers Expression:
    LogicalOr ({infer ConditionalExpression.condition=current} '?' yes=Expression ':' no=Expression)?;

LogicalOr infers Expression:
    LogicalAnd ({infer Binary.left=current} operator='||' right=LogicalAnd)*;

LogicalAnd infers Expression:
    Equality ({infer Binary.left=current} operator='&&' right=Equality)*;

Equality infers Expression:
    Comparison ({infer Binary.left=current} operator=('==' | '!=') right=Comparison)*;

Comparison infers Expression:
    Addition ({infer Binary.left=current} operator=('<' | '<=' | '>' | '>=') right=Addition)*;

Addition infers Expression:
    Multiplication ({infer Binary.left=current} operator=('+' | '-') right=Multiplication)*;

Multiplication infers Expression:
    Unary ({infer Binary.left=current} operator=('*' | '/' | '%') right=Unary)*;

Unary infers Expression:
    {infer Negation} '-' operand=Unary | {infer LogicalNot} '!' operand=Unary | Postfix;

Postfix infers Expression:
    Primary (
        {infer IndexExpression.source=current} '[' index=Expression ']' |
        {infer MapExpression.source=current} '.' method=('map' | 'filter') '(' (parameter=ID | '(' parameter=ID ',' indexParameter=ID ')') '=>' body=Expression ')' |
        {infer FieldExpression.source=current} '.' field=PropertyName
    )*;

Primary infers Expression:
    {infer NumberLiteral} value=NUMBER |
    {infer StringLiteral} value=STRING |
    {infer BooleanLiteral} value=('true' | 'false') |
    {infer ObjectLiteral} '{' properties+=Property* '}' |
    {infer ArrayLiteral} '[' (items+=Expression (',' items+=Expression)*)? ']' |
    {infer ReferenceOrCall} name=CallableName (called?='(' (arguments+=Expression (',' arguments+=Expression)*)? ')')? |
    '(' Expression ')';

CallableName returns string: ID | 'slice' | 'fields';

hidden terminal WS: /\s+/;
hidden terminal LINE_COMMENT: /\/\/[^\r\n]*/;
hidden terminal BLOCK_COMMENT: /\/\*[\s\S]*?\*\//;
terminal ID: /[a-zA-Z_][a-zA-Z_0-9]*/;
terminal NUMBER returns number: /[0-9]+(\.[0-9]+)?/;
terminal STRING: /"(\\.|[^"\\\r\n])*"/;
