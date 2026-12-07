# Cvolo Visuals

Framework-independent TypeScript engine for declarative, interactive 2D diagrams and data visualization.

- `src/index.ts`: server-safe public API.
- `src/model/`: authored controls, state validation, template expansion and memory layout.
- `src/render/`: validated render tree, geometry, edge routing, SVG and figure markup.
- `src/client/`: browser controls, toolbar and viewport. `src/client.ts` coordinates their lifecycle and redraws.
- `src/diagram.css`: responsive styles and theme tokens.
- `src/standalone.ts`: entry for the portable HTML bundle.

The original `model.ts` and `render.ts` entry points re-export the existing APIs. See [API.md](API.md) for the supported package surface. Start with [ARCHITECTURE.md](ARCHITECTURE.md) when changing the engine; it describes the render pipeline, dependencies, invariants and test suites.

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

Inspector metadata supports nested properties, safe links and article-local source ranges. Book code fences opt in using `visual-id`. Step controls support optional discrete playback. A numeric `slider` may declare `playbackRate` (0.001–1000 units per second). Its play button advances the validated value using elapsed browser frame time until the maximum, then stops; playing again at the end restarts at the minimum. Manual seeking, actions, hidden/disabled controls, document visibility loss and teardown stop playback. A figure with a playable slider renders its state directly rather than adding transition interpolation. SVG export remains a static snapshot. This is an elapsed-time control for analytic or authored models, not a physics solver. Stable element IDs and edge endpoint pairs enable interrupted motion, color transitions and compatible route interpolation. Expand/collapse can be expressed with a toggle and conditional branches. See authoring section 3.9.

## Semantic motion

The optional root `motion` array declares up to eight effects for entering a materialized state: `move`, `copy`, `swap`, `reveal`, and `flow`, each with `from` and `to` element IDs. Effects run on activation, never on initial load or an unchanged entry. A flow can specify an integer `delay` of 0–400 ms (default 400); choose 0 for a stationary sequence route. They do not update state, and portable SVGs contain no motion metadata. See sections 3.9 and 3.12 for bilingual ownership, sorting, tree, data-flow and FIFO examples.

## Authoring styles

Use `styles`, `styleRef` and local `style` overrides. Book and CLI optionally resolve `styleLibrary` from `config/visuals/*.toml or *.json` before rendering. The core remains independent of files and TOML. See `diagram.schema.json` and authoring section 3.10 for the format. The runtime validates dynamic values beyond static schema checks.

## Portable authoring

Use `diagram json` (or `diagram`) and `diagram toml` fences. CLI accepts Markdown, `.json` and `.toml`; style libraries accept either extension. A full TOML parser is used only in Book's host preparation layer; the core and bundled runtime continue to consume JSON. See sections 3.10 and 3.11 for equivalent examples and export commands. Explicit `visual-id` source fences are included in standalone HTML.

## Architecture layouts

`stackFlow`, `section`, `cardRow` and `chipGrid` compose ordinary containers, equal-size grids and edges. See authoring section 3.13 for equivalent JSON/TOML architecture diagrams, pipelines and capability grids. Shared example styles live in `config/visuals/architecture.toml` and `.json`.

## Action nodes

A keyed `node` may reference a declared state action through `action`. Optional `pressed` exposes the current toggle state; use an authored tone to visualize selection. Click, Enter and Space invoke the same validated state transaction as a toolbar button. Set `toolbar: false` on an action to omit its button. Action nodes cannot also be inspection targets. Portable SVG exports contain no action metadata. The List example in section 3.12 uses this for selecting and deselecting a cell and loading its value for replacement.

## Coordinate composition

`canvas` places direct children at local nonnegative `x` and `y` coordinates (top-left). Children retain normal intrinsic sizes and may overlap; later children paint over earlier ones. The canvas is unframed and expands to fit its contents; optional width and height are minimums. It can be nested in ordinary layouts, or contain them. Use ordinary `group` around a canvas for a frame. Coordinates are not accepted outside a canvas.

`rect` has explicit width and height (8–1200 by 8–800); `circle` has width as its diameter (8–800). Both accept normal colors and strokes, stable IDs, inspection or actions, and optional title as an accessible label. For visible text, place a `text` or `node` beside or over the shape. Existing `ellipse` container behavior is unchanged.

```json
{
  "body": {
    "kind": "canvas", "width": 360, "height": 160,
    "children": [
      { "kind": "rect", "x": 20, "y": 20, "width": 160, "height": 100, "tone": "read" },
      { "kind": "circle", "id": "marker", "x": 145, "y": 50, "width": 36, "tone": "owner" },
      { "kind": "node", "x": 220, "y": 50, "title": "Result" }
    ]
  }
}
```

Positions, dimensions and styles can use existing expressions. Stable IDs retain the existing move/resize and color transition behavior. Circle size changes use the existing ellipse geometry transition. No arbitrary markup or new execution engine is introduced.

## Vector primitives

`line` takes exactly two `points`, `polyline` takes 2–128, and `polygon` takes 3–128. Points are objects `{ "x": 0, "y": 0 }`, in local units, within 0–1200 horizontally and 0–800 vertically. Lines and polylines are open; polygons close automatically. Their layout reserves the point extent, including leading space.

`path` takes 2–128 structured `commands`. Each subpath begins with `M`, then uses `L`, quadratic `Q`, or cubic `C` and optionally `Z` to close. Endpoints use x/y, Q and C use x1/y1, C also uses x2/y2. All coordinates obey the same bounds. The layout reserves the control-point hull. Raw SVG strings are not accepted. Paths are unfilled by default; specify `style.fill` when a filled contour is needed.

`arc` takes `width` (diameter), `startAngle` (0–360 degrees) and nonzero `sweepAngle` (−360 to 360). Zero degrees is rightward; positive sweeps run clockwise. A full sweep is rendered as two arcs. Arcs reserve their full diameter square and are unfilled.

All use the existing style and expression system and can be inspected or invoke declared actions when keyed. Stable-key position/size and color transitions use the existing motion engine. Compatible multi-vertex M/L/Z contours interpolate their corresponding coordinates; incompatible contours use final geometry. Arbitrary path morphing is not supported. The SVG path is generated exclusively from validated numeric values and fixed commands.

## Connection geometry

Edges accept optional `mode`: `orthogonal` (default), `rounded`, `straight`, or `bezier`. Orthogonal routing remains unchanged. Rounded edges follow the same obstacle-aware route, with bounded quadratic corners; they retain the original clipped shaft if a text annotation intersects the route. Straight and cubic edges connect the selected ports directly, without obstacle avoidance or annotation clipping. Set `fromSide` and `toSide` when exact attachment is required. These modes can intentionally cross other content; use orthogonal routing when clearance matters.

All modes support existing arrow, gap, color, stroke, dashed and label options. Compatible unlabelled routes interpolate their geometry; changes of command topology or labelled routes use the existing cross-fade. Flow effects sample the curve rather than following its control polygon. Exports remain static.

## Cartesian charts

A `chart` is a composable recipe lowered into a coordinate canvas. Choose `chartType` from `line`, `area`, `bar` or `scatter`. Give the chart a stable `id` (up to 32 characters), `xValues`, and one to four `series`, each with its own stable ID (up to 16 characters), label and equally sized numeric values. All series share the scales. Numeric x values use a linear scale; string categories are evenly spaced. Bar charts require categories and scatter charts require numeric x values. Numeric line/area x values strictly increase. Up to 64 numeric samples for line/area; categorical, bar and scatter x values remain limited to 24. Bar/scatter permit at most 24 total marks. The global document limits still apply.

Y bounds are inferred, including zero for area and bar. Optional `yDomain: [min, max]` must contain all values (and zero for bar/area). Constant data has a nondegenerate scale. Negative values retain their sign. Axis labels are thinned when they would overlap. Width and height default to 600 × 320; allowed sizes are 360–1000 × 260–600. Series may use the existing color/stroke/fill style properties or named styles. Data may come from existing expressions. Click a keyed mark or series for its values; export uses the same geometry and no browser code. For line/area, `showPoints` defaults to true when there are at most 24 points in total; each point is independently inspectable. Set it to false to hide markers. Explicit true requires at most 24 points. Generated IDs use the chart and series IDs, plus the point index for all visible point/bar marks; do not reuse them elsewhere. Optional `interpolation: "smooth"` on line/area charts uses a bounded sampled cubic Hermite contour that passes through the original samples without overshooting neighboring values; default `linear` is unchanged. Only original samples receive point markers. Compatible contours interpolate using the existing motion engine.

For numerical functions, use `{ "$op": "linspace", "args": [min, max, count] }` (2–64 samples) as named data, and `$map` over the same samples for each series' values. The bounded expression engine supports `pow`, `sin`, `cos`, `sqrt` and `abs`; trigonometric arguments are radians and all results must be finite. Controls and actions can change parameters directly. For computed labels, `{ "$format": "number", "value": expression, "digits": 4 }` preserves trailing zeros; optional `digits` is a literal integer from 0 to 6 and only applies to the number format. Omitting it preserves the existing two-decimal rounding behavior. See the bilingual function plot in section 3.17.

```json
{
  "body": {
    "kind": "chart", "id": "timing", "chartType": "line",
    "xValues": [1, 2, 4, 8],
    "series": [
      { "id": "baseline", "label": "Baseline", "values": [2, 4, 8, 16] },
      { "id": "optimized", "label": "Optimized", "values": [1, 2, 3, 5] }
    ],
    "yDomain": [0, 20]
  }
}
```

## Radial and interval charts

Use `chartType: "pie"` or `"donut"` with `slices` instead of Cartesian data. Each slice has a stable ID, label, nonnegative value and optional style or styleRef. One to eight slices, positive total; zero slices appear only in the legend. The donut hole ratio defaults to .55 (allowed .2–.85). Curved sectors use bounded cubic commands, without raw SVG input. The legend shows values and percentages rounded to one decimal; rounding need not sum to exactly 100%. Donuts show the total when it fits. Each visible sector is inspectable.

Use `chartType: "timeline"` or `"gantt"` with `intervals`: one to twelve entries containing ID, label, numeric start and optional end, and style or styleRef. Each entry occupies its own lane. Timeline entries with omitted or equal end are milestones; Gantt entries require end > start. An optional increasing `xDomain: [min, max]` contains every endpoint. Units are chosen by the author (days, years, seconds, etc.); no date parsing, scheduling engine or dependency calculation is implied. All rows share the same linear scale. The usual dimension and document limits apply; interval height grows to fit lanes by default. IDs are generated from chart and entry IDs, so avoid collisions with other elements. Changes use existing stable-key transitions; changed curved contours render directly at their final geometry rather than undergoing an invalid bounding-box stretch. Filled curved marks entering/leaving do not leave overlapping ghosts. Arbitrary sector morphing is not supported.

```json
{
  "body": {
    "kind": "chart", "id": "plan", "chartType": "gantt",
    "xDomain": [0, 10],
    "intervals": [
      { "id": "design", "label": "Design", "start": 0, "end": 3 },
      { "id": "build", "label": "Build", "start": 2, "end": 8 }
    ]
  }
}
```

## Embedded raster images

An `image` element requires `src` (canonical base64 `data:image/png;base64,...` or `data:image/jpeg;base64,...`), nonempty `alt`, width and height. The viewport is fixed, and `fit` is `contain` (default), `cover`, or `stretch`. Images compose with ordinary containers, including canvas. Optional styles are border color, stroke, stroke width, stroke opacity and dashed. Keyed images can be inspected or invoke declared actions, using the same runtime as other shapes.

The renderer does not fetch URLs or read files. It accepts static PNG (standard critical chunks and common uncompressed ancillary chunks) and baseline/progressive JPEG, up to 12,000 encoded binary bytes and 1024 × 1024 source pixels per image. Container checks reject unsupported types, malformed framing, out-of-range dimensions and noncanonical base64; browser decoders still validate compressed pixels. Strip unsupported PNG metadata when preparing thumbnails. Existing total source/materialization limits (64,000/32,000 characters) remain in force, including repeated image data. No SVG images, remote resources, file URLs or external image loaders. Use small optimized thumbnails; this is not a photo asset manager.

Both SVG themes and portable HTML embed the same bytes. Alternative text is included in the SVG. Image source changes replace the pixels; stable-key movement and resize use the existing group transition. No pixel morphing is promised.

For an existing thumbnail, generate its source string locally with Node:
```sh
node -e "console.log('data:image/png;base64,' + require('node:fs').readFileSync('thumbnail.png').toString('base64'))"
```

## Examples and integration

The bilingual Book authoring chapter includes a combined gallery in section 3.20: a finite state machine, sequence diagram, synchronized chart dashboard, illustrated palette, UML-like relationships, a focusable relationship network, a circle-node network with color categories, independent subgraphs, family trees with shared junctions, opposing dependency arrows, continuity layouts, resource and time budgets, relative chronology, independent measurement calculators, interval histories, smooth line and area plots, continuous small-angle pendulum physics, mirrored plans, and geometric musical interval cards. The earlier sections cover collection simulations, architecture, coordinate geometry, connection modes, all eight chart types and embedded images. These use the same JSON schema and renderer as an installed package; Book-specific source linking is optional.

## Formula elements and live authoring

Use `kind: "math"` with a `latex` string, e.g. `"\\frac{L}{g}"` in JSON or a TOML literal string `'\frac{L}{g}'`. The bounded math subset supports groups, superscripts, subscripts, fractions, roots, selected Greek letters and operators. Formula text can be computed by the same expression engine. Formulas are measured and painted into both embedded and portable SVG using escaped text and generated rules. No browser-only typesetting, external fonts, HTML injection or runtime dependency is required. This is not a complete TeX implementation; macros, environments and unknown commands are rejected. The math string is limited to 512 characters, 256 tokens and 12 nested levels. See bilingual section 3.21 for supported commands and syntax.

Book's `/visuals/` playground accepts JSON or TOML source, reports syntax and renderer errors, and mounts the actual interactive figure. It retains the last valid preview on invalid input. Each format has an independent in-memory draft; explicit JSON/TOML conversion replaces the target draft, rejects unrepresentable values, and preserves authored data rather than comments or formatting. The source viewer can open the original diagram in the playground; the full-viewport Monaco workspace provides inline Shiki/TextMate highlighting and JSON schema completion. Visual drag-and-drop editing and external style library loading are not included. The standalone package remains JSON-only.

The Book playground also has an authored-element tree, a core element palette, a literal-property inspector and native per-format Monaco undo/redo history. Builder edits are validated before changing the source. Computed properties and generated templates remain source-only; direct canvas dragging and TOML schema autocomplete are not yet included.

## Interface localization

Pass a locale string for built-in English or Russian, or supply per-figure overrides:

```ts
renderDiagramFigure(source, {
  locale: 'de',
  messages: { diagramActions: 'Diagrammaktionen', viewSource: 'Quelltext', reset: 'Zurücksetzen' }
}, 'example');
```

The exported `DiagramMessages` type describes the catalog. Missing entries use English (Russian for `ru`). Interactive editors retain their own messages during updates; authored diagram labels and compiler diagnostics are separate from interface translations.
