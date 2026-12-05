# 2. Language fundamentals

## 2.1. Source structure

A CVIS document contains one diagram declaration. A diagram has a quoted title and a block containing declarations and exactly one root visual element or component instance. Multiple visible elements must be placed inside a container.

```cvis
diagram "Overview"
{
    val size = 80;

    row
    {
        node first "Input" { width = size; }
        node second "Output" { width = size; }

        first.right -> second.left;
    }
}
```

Declarations describe a model, not a sequential program. Named data and styles may be referenced before their declarations. A connection may refer to an element declared later. Actions execute only when invoked by the host or reader.

## 2.2. Lexical structure

Spaces, tabs and line breaks separate tokens and generally do not affect meaning. Line comments begin with `//`; block comments begin with `/*` and end at the first `*/`. Block comments do not nest. Comment markers inside string literals are not comments.

```cvis
diagram "Comments"
{
    // Computed data.
    val size = 120;

    /* A visual element using the computed width. */
    node "Example"
    {
        width = size;
    }
}
```

The lexer accepts identifiers matching `[A-Za-z_][A-Za-z_0-9]*`. Identifiers and keywords are case-sensitive. Renderer IDs and named data have additional restrictions: they must start with an ASCII letter, and reserved names such as constructor, prototype and __proto__ cannot be used where the model forbids them. Prefer descriptive ASCII identifiers starting with a letter. Text labels may contain Unicode.

Keywords such as diagram, val, slider, list, component, use, node and row are reserved in identifier positions. Some keywords are also accepted as property names because they represent fields in the diagram model.

## 2.3. Literals

| Kind | Examples | Notes |
| --- | --- | --- |
| Number | 0, 42, 0.5 | Decimal notation; negative values use unary minus. |
| String | "Hello", "Привет" | Double-quoted, no unescaped line break. |
| Boolean | true, false | Not numeric aliases. |
| Array | [1, 2, 3], [] | Ordered values, including nested arrays. |
| Object | { width = 80; } | Named fields separated by semicolons. |

Hexadecimal, binary and exponent number syntax, single-quoted strings, null literals and trailing array commas are not part of the current grammar. Numeric operations require finite numbers within the safe magnitude supported by the engine. String escape processing follows the current Langium string converter; do not assume every C# escape sequence is implemented.

Object fields cannot be repeated. The compiler rejects constructor, prototype and __proto__ as property names. An object is authored data, not a class instance.

## 2.4. Declarations and names

- val declares a computed expression; it is not a mutable variable.
- slider, toggle and list declare interactive state. Their initial values and constraints must satisfy the renderer's control contract.
- style declares reusable appearance.
- action declares permitted state updates.
- component declares a reusable visual subtree, instantiated with use.

Computed values and controls share a namespace; styles, actions and components have separate declaration namespaces. Duplicate declarations within a namespace are rejected. Element IDs identify rendered objects rather than computed values. An element name is not automatically an expression variable.

A component parameter is bound to the supplied expression. A map introduces local parameters in its body. The engine rejects a map parameter that shadows a control or another active map parameter. Maps may use component arguments. A map parameter shadows a component parameter of the same name within its body.

## 2.5. Blocks, properties and instances

A visual element may end with a semicolon or have a block of properties and children. Properties use an equals sign followed by an expression and a semicolon. A block is not followed by a mandatory semicolon.

```cvis
diagram "Composition"
{
    component Card(value)
    {
        metric
        {
            code = formatNumber(value);
        }
    }

    component Pair(value)
    {
        row
        {
            use Card first(value);
            use Card second(value * 2);
        }
    }

    column
    {
        use Pair primary(10);
        use Pair secondary(20);
    }
}
```

Each instance receives its own ID. Nested instances are qualified with the enclosing instance ID: primary.first, primary.second, secondary.first and secondary.second. These are generated model IDs, not expression variables. Qualified paths may be used as connection endpoints. Named descendants and internal connections use the enclosing instance scope. The root remains anonymous. Direct and indirect recursive component dependencies are rejected, including unused declarations. Expansion remains bounded.

Do not combine explicit children or series properties with the corresponding nested declarations. This would make the intended structure ambiguous and is rejected.

## 2.6. Errors and conventions

The compiler reports lexer and parser errors with one-based line and column positions. Some semantic errors also have source locations; renderer validation errors may instead identify model fields or contracts. Compilation is not a proof of validity for every future runtime state.

Use four-space indentation, braces on their own lines, lower camel case for values and element identifiers, and PascalCase for component names. These are authoring conventions rather than grammatical requirements. Keep diagram source declarative: prefer computed values and bounded actions instead of encoding arbitrary execution.

[Previous chapter](01-introduction.md) · [Contents](README.md)
