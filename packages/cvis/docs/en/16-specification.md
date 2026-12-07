# 16. Language specification

This chapter specifies the current source implementation, rather than a proposed future language. The executable syntax definition is [visuals.langium](../../visuals.langium); the lowering rules are implemented in [compiler.ts](../../compiler.ts). Visuals supplies the final model and state validation contracts.

## 16.1. Lexical grammar

Source consists of case-sensitive tokens separated by whitespace and comments. Line comments begin with two slashes; block comments begin with slash-star and end with star-slash without nesting. Identifiers match [A-Za-z_][A-Za-z_0-9]*, subject to reserved keywords and model-specific identifier constraints. Decimal number tokens match [0-9]+(\.[0-9]+)?; the minus sign is a separate unary operator. Strings are double-quoted, allow escaped characters according to the Langium converter and do not contain unescaped line breaks. There are no hexadecimal, exponent, null or single-quoted literals.

## 16.2. Declaration grammar

The following EBNF summarizes the declaration syntax. Quoted strings denote literal tokens; brackets denote optional parts, braces denote repetition, and alternatives are separated by a vertical bar. The executable grammar remains authoritative for the precise permitted property names and tokenization.

```ebnf
Diagram     = "diagram" STRING "{" { Member } "}" ;
Member      = Slider | Toggle | List | Control | Action | Constant
            | Style | Component | Instance | Element | Connection | Motion | Shared | Edges ;
Slider      = "slider" ID "=" Expr "in" Expr ".." Expr
              [ "step" Expr ] [ "rate" Expr ] ";" ;
Toggle      = "toggle" ID "=" ("true" | "false") ";" ;
List        = "list" ID ":" ("number" | "string" | "boolean")
              "=" Expr [ "capacity" NUMBER ] ";" ;
Control     = "control" ID [ STRING ] ":" ControlKind "{" { Property } "}" ;
Constant    = "val" ID "=" Expr ";" ;
Style       = "style" ID [ ":" ID ] "{" { Property } "}" ;
Component   = "component" ID "(" [ ID { "," ID } ] ")" "{" Element "}" ;
Instance    = "use" ID ID "(" [ Arguments | ComponentArgs ] ")" ";" ;
ComponentArgs = ID ":" Expr { "," ID ":" Expr } ;
Motion      = "motion" "=" Expr ";" ;
Shared      = "shared" "=" Expr ";" ;
Edges       = "edges" "=" Expr ";" ;
Property    = PropertyName "=" Expr ";" ;
Element     = (ElementKind | "chart" ChartKind) [ ID ] [ STRING ]
              [ "(" (Arguments | NamedArgs) ")" ] [ ":" ID ]
              (";" | "{" { ElementMember } "}") ;
Arguments   = Expr { "," Expr } ;
NamedArgs   = PropertyName ":" Expr { "," PropertyName ":" Expr } ;
ElementMember = Property | Element | Instance | Connection
              | Series | Slice | Interval ;
Series      = "series" [ ID ] STRING [ ":" ID ] "{" { Property } "}" ;
Slice       = "slice" [ ID ] STRING [ ":" ID ] "{" { Property } "}" ;
Interval    = "interval" [ ID ] STRING [ ":" ID ] "{" { Property } "}" ;
Connection  = Endpoint "->" Endpoint (";" | "{" { Property } "}") ;
Endpoint    = ID { "." ID } "." ("top" | "right" | "bottom" | "left") ;
Action      = "action" ID STRING [ "hidden" ] [ "when" Expr ]
              "{" { Update } "}" ;
Update      = ID ("=" | "+=" | "-=") Expr ";"
            | ("reset" | "toggle") ID ";"
            | "append" ID "(" Expr ")" ";"
            | "remove" ID [ "(" Expr ")" ] ";" ;
```

A well-formed diagram has exactly one root visual element or instance. Other members describe controls, data, styles, components, edges, actions or motion. Declarations are not an imperative execution sequence. Motion, shared and edges declarations may each occur at most once. Explicit edges cannot be combined with connection declarations.

## 16.3. Expression grammar and precedence

| Precedence (highest first) | Forms | Associativity |
| --- | --- | --- |
| Primary | literals, references, calls, parenthesized expressions | — |
| Postfix | indexing, field access, map, filter | Left |
| Unary | minus, logical not | Right |
| Multiplication | multiplication, division, remainder | Left |
| Addition | addition, subtraction | Left |
| Comparison | less, less-or-equal, greater, greater-or-equal | Left |
| Equality | equal, not equal | Left |
| Logical AND | && | Left |
| Logical OR | or operator (two vertical bars) | Left |
| Conditional | condition ? yes : no | Branches are expressions |

Arrays use comma-separated expressions without a trailing comma. Objects use semicolon-terminated properties. A call takes zero or more arguments; the function contract determines valid arity. Postfix map and filter accept either a single item parameter or a parenthesized item and index pair followed by a fat arrow and an expression. There are no statements in lambda bodies.

## 16.4. Names and binding

Controls and computed data share a declaration namespace. Styles, components and actions have separate namespaces. Declarations within a namespace must be unique. The compiler collects names before lowering; forward references are supported. Expression references are resolved in the order: active lambda parameters, component argument bindings, controls, computed data. Function calls use the built-in function set instead of ordinary variable resolution.

Lambda parameters cannot duplicate one another or shadow controls or enclosing lambda parameters. Component parameters bind authored expressions evaluated in the caller's lexical context. Visual IDs do not introduce expression variables. The root of a component is anonymous; named descendants and nested instances use qualified instance IDs. Local connection paths start in the component's static local namespace and may traverse nested instances. Explicit ID properties inside ordinary component elements are forbidden. Recursion and invalid local endpoints are rejected.

## 16.5. Lowering and evaluation

| CVIS construct | Authored model |
| --- | --- |
| val | data entry, referenced by $ref |
| control reference | $var |
| arithmetic or built-in numeric call | $op and args |
| conditional | $if, then, else |
| map / filter | $map / $filter with as, optional index, template |
| concat | $concat |
| formatNumber | $format with number format |
| visual declaration | element object |
| style inheritance | flattened named paint and dimension defaults |
| component instance | expanded subtree and qualified edges |
| action | validated state update list |
| motion | model motion expression |
| shared | model shared scope |
| edges | model connection array expression |

Numeric operations reject invalid types and non-finite or unsafe magnitudes. Equality compares scalars without coercion. Logical operators and conditionals short-circuit. Array indexing is zero-based and checked. Field access reads only existing own data properties. Reserved object keys constructor, prototype and __proto__ are rejected. Collection transforms preserve order; filter requires boolean predicates. There is no arbitrary host-object access or execution of source strings.

## 16.6. Geometry and presentation

Element properties are validated against their model kind. Positional arguments specify x and y for direct canvas children; otherwise they specify width and height for canvas or rect, or diameter for circle. Named geometry arguments accept x, y, width and height without mixing positional and named forms. Repeated properties are errors. Explicit dimensions override style dimension defaults. Inline paint overrides named paint; derived styles override base styles. Chart entries have separate local identifiers and must match the chart family. Explicit children or chart entry arrays cannot be mixed with corresponding nested declarations.

## 16.7. State and limits

Controls define validated mutable state. Actions execute updates in order; each successful update is visible to the next, and failures reject the transaction. Playback uses the same state update pipeline. Motion describes arrival in a materialized state rather than a program to execute. Compilation validates the initial and supported finite variants; continuous runtime values and action transitions remain subject to validation.

| Limit | Value |
| --- | --- |
| CVIS source length | 64,000 UTF-16 code units |
| Statically expanded visual elements | 60 |
| Ordinary materialized visual tree | 60 elements, depth 10 |
| Template expansion depth | 40 |
| Named styles | 64 |
| Map/filter collection length | 128 |
| Explicit motion effects | 8 |

Additional constraints are kind-specific and are enforced by Visuals; the table is not an exhaustive list of renderer limits.

## 16.8. Conformance and compatibility

A source document is accepted only when lexical analysis, parsing, compiler lowering and initial renderer validation succeed. A syntactically valid program may violate semantic or model constraints. JSON and TOML exports preserve authored expressions; SVG is a static default-state representation. Future language extensions must distinguish syntax changes, lowering changes and runtime model changes. The current specification does not promise complete coverage of the Visuals model, user-defined functions, arbitrary keyframes, imports, generic components or a stable 1.0 language contract.

```cvis
diagram "Specification example"
{
    slider count = 2 in 1..4;
    val values = range(0, count);

    style Card
    {
        width = 100;
        radius = 8;
    }

    component Value(amount)
    {
        node : Card
        {
            code = formatNumber(amount);
        }
    }

    column
    {
        use Value first(count);
        text
        {
            text = concat("Items: ", length(values));
        }
    }
}
```

[Previous chapter](15-tooling.md) · [Contents](README.md)
