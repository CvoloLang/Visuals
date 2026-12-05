# 15. Tooling

## 15.1. Compiler and runtime

CVIS is compiled into the authored Visuals model. The compiler parses source, resolves names, lowers expressions and validates the model with the renderer. The runtime evaluates state-dependent data and renders diagrams. JSON and TOML retain expressions; SVG represents a static snapshot of the default state.

## 15.2. Build from source

Use Node.js 22.12 or newer and npm. From the Visuals repository root:

```sh
npm ci
npm run language:setup
npm run language:generate
```

The compiler and language server are built in packages/cvis/dist. Browser workers are built separately. To run the Playground, use npm run dev from the repository root.

## 15.3. Command line

The built CVIS package exposes the cvis executable when installed. From a source checkout, invoke node packages/cvis/dist/cli.js with the same arguments.

```sh
cvis --help
cvis check example.cvis
cvis check first.cvis second.cvis
cvis export example.cvis json example.json
cvis export example.cvis toml example.toml
cvis export example.cvis svg example.svg dark
```

The check command validates each supplied file and reports failures on stderr. It does not generate files or print successful results. A failed file does not prevent checking subsequent files. Success returns exit code zero; failure returns one.

Export accepts json, toml or svg, defaults to json and writes to stdout when the output filename is omitted or is a hyphen. Input may be a hyphen to read stdin. Light is the default SVG theme. The original positional syntax without export remains supported. The source checkout also supports npm run compile -- followed by these arguments from packages/cvis.

## 15.4. Public API

```ts
import { compileVisuals, exportVisuals } from '@cvolo/cvis';

const source = 'diagram "Example" { node "Hello"; }';
const model = compileVisuals(source);
const svg = exportVisuals(source, 'svg', 'dark');
```

compileVisuals returns authored model data. exportVisuals returns a string in the selected format. Invalid input throws an error. The Visuals package supplies state evaluation and interactive figure rendering. Use matching package versions.

## 15.5. Editor and language server

The Playground uses Monaco and a Langium language server. Current support includes syntax highlighting, diagnostics, context-sensitive completion, hover, definition navigation, references, value rename, semantic highlighting, inlay hints and formatting. Support for component-local symbols and lambda parameter completion remains incomplete.

For a source checkout, npm run lsp in packages/cvis starts the language server over stdio. A separate editor adapter must configure and launch it; the package itself is not a complete VS Code extension.

## 15.6. Diagnostics and testing

Lexer and parser errors include source positions. Some lowering errors include positions, while renderer validation may identify a model property or element path instead. CLI errors include the filename. A successful compile checks the default and supported finite state variants, not every continuous value. Test representative extremes and action transitions independently.

The repository's npm run check runs the engine, language and installed-package checks. npm run playground:build builds the web application; npm run playground:test runs its browser tests after the required browser installation.

## 15.7. Distribution and limitations

The package contains the Node API, CLI, browser workers, language service, grammar, examples and bilingual Markdown documentation. The installed-package smoke test checks these public entry points. The new CLI belongs to the current source implementation and is not implied to exist in older release archives. Static SVG cannot play state changes. There is no automatic reverse conversion from JSON or TOML to CVIS. The full standalone web book remains a separate integration task.

[Previous chapter](14-functions.md) · [Contents](README.md)
