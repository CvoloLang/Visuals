# Visuals DSL experiment

This isolated Langium experiment compiles C-style .cvis files into the existing Visuals authored model. It is not part of the renderer package or the Book browser editor yet.

## Usage

Run the commands below from `experiments/visuals-language`. To start the Book Playground from this directory, use `cd ../..` followed by `npm run dev -- --force` (after installing Book dependencies in the root). The experiment itself has no dev server. If migrating from the old TextMate output location, delete only `generated/visuals.tmLanguage.json` once; subsequent generation writes the grammar under `syntaxes/`.

```sh
npm install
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

No reverse DSL generation, browser integration, LSP, user-defined functions, arbitrary code execution or complete diagram-model coverage yet. Langium dependencies are isolated in this experiment. The dependency audit from the initial version needs separate remediation.

## Object expressions and editor completion

Object literals use `{ field = expression; }` and can be nested in arrays and other objects. For example, `style = { fill = "#5893B0"; radius = 4; };`. Duplicate and reserved keys are rejected. The browser Playground connects to the Langium language server for context-sensitive property and expression completion. Use Ctrl+Space to request suggestions. Local lambda parameter completion, navigation and rename are not yet supported.

## Reusable components

Declare `component Name(parameter, ...) { element ... }` and instantiate it using `use Name instance(arguments);`. Parameters bind authored expressions, including runtime control values. Each instance has an independent root ID. See `examples/components.cvis`. Components currently have one anonymous root element, anonymous descendants, no internal connections, nested instances or map expressions with parameter bindings. Expansion is limited to 60 elements. Parameters are untyped; the renderer validates instantiated values. Component-specific symbol navigation and completion are not implemented yet.
