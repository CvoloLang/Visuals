# CVIS language

CVIS compiles declarative .cvis files into the Visuals authored model. The compiler, language server and browser workers are distributed as @cvolo/cvis.

## Language book

[English](docs/en/README.md) · [Русский](docs/ru/README.md)

## Usage

From the Visuals repository root run `npm ci` and `npm run language:setup`, then enter `packages/cvis` for the commands below. Use `npm run dev` from the root for the standalone Playground.

```sh
npm test
npm run compile -- examples/network.cvis json network.json
npm run compile -- examples/wave.cvis toml wave.toml
npm run compile -- examples/pendulum.cvis svg pendulum.svg dark
npm run compile -- examples/counter.cvis json
```

Run `npm run generate` before compilation if the generated parser is missing. JSON and TOML retain runtime expressions; SVG exports the default state. Output without a filename goes to stdout. Errors exit nonzero.

## Syntax

- One `diagram "Title" { ... }` declaration, one root element.
- `style name { ... }` defines named paint properties and optional width/height defaults.
- `val` defines computed data; `slider` and `toggle` define interactive state.
- Elements, nested containers, charts, series, math, and directed connections.
- Arithmetic, comparison, logical operators and ternary expressions. Logical operators short-circuit via the runtime's lazy conditional.
- Arrays and `values.map(x => expression)`; math calls and `concat`, `formatNumber(value, digits)`.
- `action name "Label" when condition { ... }` changes controls using assignment, `+=`, `reset` and `toggle`. The when clause is optional. Actions use the existing transactional state engine.

See examples/counter.cvis for an interactive example. Compilation validates the model with the actual figure renderer (default and finite control variants). Continuous values are validated at runtime.

## Limitations

No reverse DSL generation, user-defined functions, arbitrary code execution or complete diagram-model coverage yet. Browser integration, LSP, hover, definition, references, value rename, formatting, semantic highlighting and inlay hints are implemented.

## Object expressions and editor completion

Object literals use `{ field = expression; }` and can be nested in arrays and other objects. For example, `style = { fill = "#5893B0"; radius = 4; };`. Duplicate and reserved keys are rejected. The browser Playground connects to the Langium language server for context-sensitive property and expression completion. Use Ctrl+Space to request suggestions. Local lambda parameter completion is not yet supported; navigation and rename are implemented.

## Reusable components

Declare `component Name(parameter, ...) { element ... }` and instantiate it using `use Name instance(arguments);`. Parameters bind authored expressions, including runtime control values. Each instance has an independent root ID. See `examples/components.cvis`. Components currently have one anonymous root element, named or anonymous descendants, local connections, and nested component instances with qualified IDs such as `outer.inner`. Recursive dependencies are rejected even in unused declarations. Local IDs and connection endpoints are qualified by the instance ID. Maps may use component arguments; their local parameters shadow component parameters but may not shadow controls or active map locals. Expansion is limited to 60 elements. Parameters are untyped; the renderer validates instantiated values. Component-specific symbol navigation and completion are not implemented yet.

## Visual elements

The language accepts the existing Visuals layout, memory, chart, vector, image and architecture components. `memoryLayout` lowers to `memory-layout`; other element names match the authored model. Object properties use the same schema names and validation as JSON. Nested element declarations and an explicit `children` property cannot be mixed in the same element.

```cvis
diagram "Memory"
{
    column
    {
        cells
        {
            node "A";
            node "B";
        }
        memoryLayout
        {
            segments = [{ name = "Value"; bytes = 4; }];
        }
    }
}
```

## Interactive lists

`list values: number = [10,20] capacity 4;` declares bounded mutable state. Item types are `number`, `string` and `boolean`. Capacity defaults to 32 and must be between 1 and 128. Initial values must be literal data accepted by the renderer. Actions can append a value, remove an item by zero-based index, remove the last item, replace the list or reset it. Use conditions to guard empty or full collections. All actions retain the renderer's transactional validation.

See [queue.cvis](examples/queue.cvis) for a complete example.

## Indexed expressions

Use `values[index]` for zero-based array access; it has the same bounds checking as `at(values, index)`. Indexing may be chained. Use `values.map((item, position) => expression)` to access both an item and its zero-based index. The original one-parameter form remains valid. Index-derived IDs identify positions, not persistent item identities; use explicit stable IDs for animations tracking items across reordering.

## Bitwise functions

`bitAnd(a,b,width)`, `bitOr(a,b,width)`, `bitXor(a,b,width)`, `bitNot(value,width)`, `shiftLeft(value,count,width)` and `shiftRight(value,count,width)` use unsigned integer operands fitting the explicit width (1–32 bits). Shifts by the entire width yield zero; left shifts truncate overflow. Invalid operands, widths and shift counts are errors. See [bitwise.cvis](examples/bitwise.cvis).

## Object fields

`record.field` reads an own data field from an object, and can be chained with indexing and map. Missing fields, non-object receivers and reserved names are rejected. No prototype lookup, method invocation or field assignment is supported. This is a read-only data operation, not host-object access.

## Explicit controls

Use `control name "Label": kind { ... }` for the full control model, including choice controls, number and text inputs, collection editors, visibility and enabled conditions. The label is optional and defaults to the identifier. Properties use the renderer's control schema; `kind`, `id` and `label` are supplied by the declaration. See [State](docs/en/05-state.md).

## Collection transformations

`values.filter(item => condition)` retains matching entries in order; the optional index parameter follows the same syntax as map. `reverse(values)` and `swap(values, first, second)` return new arrays without mutating the source. See [Collections](docs/en/06-collections.md).

## Action presentation and subtraction

`action decrease "Decrease" hidden when count > 0 { count -= 1; }` hides the action from the toolbar without preventing visual elements from invoking it. `-=` lowers to an increment with a negated numeric expression. See [Actions](docs/en/07-actions.md).

## Compact geometry

Outside a canvas, `rect(80,40)` supplies width and height and `circle(40)` supplies a diameter. Direct canvas children retain the existing coordinate convention; specify their dimensions in the property block. See [Visual elements](docs/en/08-elements.md).

## Named geometry arguments

`canvas(width: 240, height: 160)` and `rect box(x: 10, y: 20, width: 80, height: 40)` accept named geometry properties. Positional forms remain valid; do not mix positional and named arguments or repeat properties in the body. See [Geometry](docs/en/09-geometry.md).

## Style inheritance

`style Derived: Base { radius = 4; }` inherits the base style's paint and dimension defaults. Derived properties replace base properties; element dimensions and inline paint override their respective defaults. Forward references are supported. Unknown bases and cycles are rejected, including unused declarations. The compiler exports flattened named styles without changing the Visuals model. See [Styles](docs/en/11-styles.md).

## Motion and playback

A diagram-level `motion = expression;` declares arrival effects (move, copy, swap, reveal, flow). The expression produces an array of model effect objects. Use step controls with playback or sliders with rate for playback. See [Animation](docs/en/12-animation.md). Motion timing and easing remain engine-defined; no arbitrary keyframe scripting is provided.

## Chart entries

Use `series signal "Signal" { values = ...; }`, `slice used "Used" { value = ...; }`, and `interval task "Task" { start = 0; end = 3; }`. IDs are optional and an optional `: Style` applies named paint. See [Charts](docs/en/13-charts.md).

## Numeric helpers

`floor`, `ceil`, `round`, `trunc`, `hypot`, `clamp`, `lerp`, `range`, `mean` and `sort` are bounded, pure built-in functions. See [Built-in functions](docs/en/14-functions.md).

## Command-line interface

The built package exposes the `cvis` executable. `cvis check file.cvis` validates without writing output; `cvis export file.cvis svg output.svg dark` exports a static snapshot. The legacy positional syntax remains supported. Use `-` as the input for stdin or output for stdout. See [Tooling](docs/en/15-tooling.md).
