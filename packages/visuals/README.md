# Cvolo Visuals

Framework-independent TypeScript engine for declarative technical diagrams.

- `src/index.ts`: server-safe public API.
- `src/model/`: authored controls, state validation, template expansion and memory layout.
- `src/render/`: validated render tree, geometry, edge routing, SVG and figure markup.
- `src/client/`: browser controls, toolbar and viewport. `src/client.ts` coordinates their lifecycle and redraws.
- `src/diagram.css`: responsive styles and theme tokens.
- `src/standalone.ts`: entry for the portable HTML bundle.

The original `model.ts` and `render.ts` entry points re-export the existing APIs. Start with [ARCHITECTURE.md](ARCHITECTURE.md) when changing the engine; it describes the render pipeline, dependencies, invariants and test suites.

The package does not depend on Svelte, Book or a Markdown parser. Book owns Markdown extraction and the CLI integration.

```ts
import { renderDiagramSvg, renderDiagramFigure } from './packages/visuals/src/index.ts';

const source = JSON.stringify({ body: { kind: 'node', title: 'Example' } });
const svg = renderDiagramSvg(source, 'light');
const html = renderDiagramFigure(source, 'en', 'example');
```

For interactive figures, include `src/diagram.css` and call `enhanceDiagrams(container)` from `src/client.ts` after mounting. The returned function removes event listeners. Figure IDs must be unique within the document. Use a `.dark` ancestor for dark theme or override the CSS variables.

## Standalone package

The package remains in this repository while the API stabilizes. It builds native ESM and TypeScript declarations, with zero runtime npm dependencies. Book continues to consume the same source files.

From the repository root, run `npm ci`, then `npm run visuals:build` and `npm pack ./packages/visuals`. The resulting archive can be installed in another project using `npm install ./cvolo-visuals-0.1.0.tgz`. The package is private until publication is explicitly approved.

```ts
import { renderDiagramSvg, renderDiagramFigure } from '@cvolo/visuals';
import { enhanceDiagrams } from '@cvolo/visuals/client';
import '@cvolo/visuals/styles.css';
```

The package also exports `@cvolo/visuals/schema.json` for editor validation. Server code imports only the root API; browser code mounts interactive markup with the client entry. In an application without a bundler, serve the compiled ESM files and link the CSS separately. `npm run visuals:package:test` packs and installs the actual archive in a temporary, independent project and verifies runtime and declaration resolution.

From the Book root, run `npm run diagrams:test` (includes schema parity) or `npx tsc -p packages/visuals/tsconfig.json`. For browser tests, run `npx playwright install chromium firefox webkit` once and then `npm run diagrams:browser`, or select an installed browser using `-- --project=chromium`. The committed visual baselines target the Ubuntu 24.04 Chromium CI environment. See [ARCHITECTURE.md](ARCHITECTURE.md) for the test contract and explicit baseline updates.

`enhanceDiagrams(container, { openSource: (markdown, title) => { /* host viewer */ } })` optionally delegates source viewing to the host application. Without this callback, the package opens its own native dialog. The callback receives the original Markdown fence, independent of the current parameter state.

## Diagram viewport

Open **Zoom and pan** in a diagram menu to explore it without changing the article's normal layout. Zoom ranges from 50% to 400% of the available width. Use the buttons or focus the diagram and press +, − or 0 (fit). Drag with the mouse, scroll with touch or trackpad, or use the arrow keys. Fullscreen uses the native browser API when available. Closing the viewer restores the previous responsive size mode. Zoom, scroll and fullscreen are presentation state only; simulation and portable SVG exports are unaffected.

## Editors

The `fields` control supports author-defined type catalogs, drag-and-drop ordering, and an optional declaration-only code editor. `array` and `matrix` edit bounded rectangular integer grids. All editors use validated state and the existing SVG renderer. The localized authoring guide (`3-4-interactive-editors.md`) includes six examples: structure, array, matrix, generic arguments, memory usage, and field declarations. No arbitrary source code is executed.

## Animation, inspection and memory tools

Stable node IDs and memory-strip/segment ID pairs enable browser-only transitions. `link` groups highlight associated inspectable elements within a figure; `description` adds text-only details. SVG exports are static. The `bits` and `blocks` controls provide editable bit masks and fixed-block allocation examples. Large numeric grids are paginated in the input editor; visual windows are bounded separately. See authoring sections 3.4–3.6 for localized examples.

## State and actions

The state engine supports scalar inputs, bounded homogeneous lists, safe expressions, conditional views, bounded mapping, and transactional declarative actions. Explicit shared scopes synchronize compatible scalar/list controls within an article or standalone HTML document. See authoring section 3.7 for examples in both locales. The API remains framework-independent. See [ROADMAP.md](ROADMAP.md) for the agreed release scope.

## Visual components

Controls support boolean visibility and enable conditions. Number controls have bounded steppers. Legends and trees lower to the existing primitives and router; icons use fixed SVG paths. Code blocks support numbered lines and highlighted line ranges. `prepareCodeHighlights` accepts an optional host token adapter, shared by Book and its CLI, while the renderer remains independent of Shiki. See authoring section 3.8.

## Interactions

Inspector metadata supports nested properties, safe links and article-local source ranges. Book code fences opt in using `visual-id`. Step controls support optional playback. Stable element IDs and edge endpoint pairs enable interrupted motion, color transitions and compatible route interpolation. Expand/collapse can be expressed with a toggle and conditional branches. See authoring section 3.9.

## Semantic motion

The optional root `motion` array declares up to eight effects for entering a materialized state: `move`, `copy`, `swap`, `reveal`, and `flow`, each with `from` and `to` element IDs. Effects run on activation, never on initial load or an unchanged entry. They do not update state, and portable SVGs contain no motion metadata. See sections 3.9 and 3.12 for bilingual ownership, sorting, tree, data-flow and FIFO examples.

## Authoring styles

Use `styles`, `styleRef` and local `style` overrides. Book and CLI optionally resolve `styleLibrary` from `config/visuals/*.toml or *.json` before rendering. The core remains independent of files and TOML. See `diagram.schema.json` and authoring section 3.10 for the format. The runtime validates dynamic values beyond static schema checks.

## Portable authoring

Use `diagram json` (or `diagram`) and `diagram toml` fences. CLI accepts Markdown, `.json` and `.toml`; style libraries accept either extension. A full TOML parser is used only in Book's host preparation layer; the core and bundled runtime continue to consume JSON. See sections 3.10 and 3.11 for equivalent examples and export commands. Explicit `visual-id` source fences are included in standalone HTML.

## Architecture layouts

`stackFlow`, `section`, `cardRow` and `chipGrid` compose ordinary containers, equal-size grids and edges. See authoring section 3.13 for equivalent JSON/TOML architecture diagrams, pipelines and capability grids. Shared example styles live in `config/visuals/architecture.toml` and `.json`.

## Action nodes

A keyed `node` may reference a declared state action through `action`. Optional `pressed` exposes the current toggle state; use an authored tone to visualize selection. Click, Enter and Space invoke the same validated state transaction as a toolbar button. Set `toolbar: false` on an action to omit its button. Action nodes cannot also be inspection targets. Portable SVG exports contain no action metadata. The List example in section 3.12 uses this for selecting and deselecting a cell and loading its value for replacement.
