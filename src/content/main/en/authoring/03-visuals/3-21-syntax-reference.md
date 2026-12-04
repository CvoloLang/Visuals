# 3.21 Syntax reference

This is the Cvolo Visuals declarative format reference, not Cvolo language syntax. JSON and TOML describe the same model. Book accepts `diagram`, `diagram json` and `diagram toml` fences. Open Playground in the top navigation (`/visuals/`). Paste the contents of a fence without backticks. Edits are validated and rendered live; an error retains the last valid diagram. Each format has a separate draft. Explicit JSON ↔ TOML conversion replaces the target draft while preserving authored data; unsupported TOML values (such as null) are rejected. Comments and formatting are not preserved on conversion. Source is edited in Monaco Editor with Shiki/TextMate highlighting for JSON and TOML, line numbers, search, folding, and JSON schema completion. Drag the divider to resize the editor and preview; the Structure panel opens in a separate sidebar. Choose View source → Open in playground from a figure to transfer the original JSON/TOML.

## Visual builder

Enable Structure in Playground. The panel edits the authored diagram tree and its properties without manually changing JSON/TOML. The tree shows authored body elements, not materialized SVG. Select a container or an element within it, choose an element kind, and click +. The insertion target is shown below the selector. Select an element to edit its text, dimensions or coordinates in the inspector. New canvas children receive initial x/y coordinates; adjust them in the inspector.

Each builder edit is checked by the renderer before updating the draft. A rejected edit leaves the source unchanged. Computed properties, templates and generated children remain source-only. Removing a node referenced by an edge is rejected until the connection is fixed. The root and a container's last child cannot be removed.

Undo and Redo use Monaco's native history for each format, including source edits, builder edits and conversions. Cursor and scroll position are retained when switching formats. Visual editing reserializes the document, so comments and formatting are not retained. The palette currently contains core elements; advanced properties, edges, state controls and templates remain editable in source.

## Document structure

| Key | Purpose |
| --- | --- |
| `title`, `caption`, `width`, `align` | Heading, caption, preferred width and alignment. |
| `body` | Root visual element; required except the `layout: stackFlow` shorthand with `sections`. |
| `controls`, `data`, `actions` | State, named computed data and state transitions. |
| `edges`, `motion` | Connections and semantic effects. |
| `style`, `styles`, `styleRef`, `styleLibrary` | Local and reusable styles. External libraries are resolved by Book/CLI; the playground supports inline definitions only. |
| `shared` | Synchronization scope and shared control IDs. |

Equivalent minimal examples:

```json
{
  "title": "Example",
  "body": { "kind": "node", "title": "Hello", "id": "hello" }
}
```

```toml
title = "Example"

[body]
kind = "node"
title = "Hello"
id = "hello"
```

In TOML, `[body]` declares an object and `[[body.children]]` declares one array item. Nested tables belong to the most recent item of their parent array. Inline tables `{ key = value }` work well for short expressions and styles. Quote directive keys containing `$`. TOML has no JSON null; TOML dates and non-finite values are not accepted.

## Elements and placement

| `kind` | Usage |
| --- | --- |
| `row`, `column`, `group`, `grid`, `cells` | Containers with children; grid requires columns, cells contains nodes. |
| `canvas` | Manual placement. Every direct child requires x and y; coordinates are local, Y increases downwards. |
| `node`, `ellipse`, `text`, `metric`, `icon`, `code`, `math` | Cards, labels, metrics, icons, code and formulas. |
| `space`, `divider` | Spacing and separator. |
| `rect`, `circle`, `line`, `polyline`, `polygon`, `path`, `arc`, `image` | Vector primitives and embedded raster images; circle uses width as diameter. |
| `bar`, `memory-layout`, `table`, `legend`, `tree` | Specialized representations. |
| `section`, `stackFlow`, `cardRow`, `chipGrid` | Composition recipes. |
| `chart` | Eight chart types: line, area, bar, scatter, pie, donut, timeline, gantt. |

Canvas child card dimensions are minimums: long labels may increase the measured width. Allow room in manual layouts and align ports to measured bounds; overlaps are not automatically resolved. Give linked and animated nodes unique stable IDs. row/column/grid use gap and align; grid also uses columns. canvas has no frame: add a separate rect. Common styles include color, fill, stroke, textColor, fillOpacity, strokeOpacity, strokeWidth, radius, fontSize, valueSize, padding, dashed and textAlign (depending on kind). Declare reusable styles in styles and refer to them with styleRef; local style wins.

```diagram toml
title = "Connected nodes"

[styles.card]
radius = 9
stroke = "#5893B0"
fill = "#5893B0"
fillOpacity = 0.12

[body]
kind = "canvas"
width = 440
height = 130

[[body.children]]
kind = "node"
id = "a"
title = "A"
x = 10
y = 30
width = 120
styleRef = "card"

[[body.children]]
kind = "node"
id = "b"
title = "B"
x = 300
y = 30
width = 120
styleRef = "card"

[[edges]]
from = "a"
to = "b"
fromSide = "right"
toSide = "left"
mode = "straight"
arrow = true
```

An edge requires from and to referencing existing IDs. Sides: top, right, bottom, left; modes: straight, orthogonal, rounded, bezier. Do not target canvas: it has no own ID. Path geometry uses structured M/L/Q/C/A/Z commands, not raw SVG.

## State, expressions and actions

Controls store values, data computes from state, and body is built from the result. slider/number require min, max and default and accept step. tabs/select/steps require options with label/value and a matching default; steps accepts playback. Other kinds: toggle, text, list, fields, array, matrix, bits, blocks. visibleWhen and enabledWhen accept Boolean expressions. Specialized controls are covered in sections 3.4, 3.6–3.7 and 3.12.

| Directive | Purpose |
| --- | --- |
| `"$var" = "id"` | Control value or local map variable. |
| `"$ref" = "id"` | Resolve a data entry; cycles are rejected. |
| `"$op"`, `args` | Operation over evaluated arguments. |
| `"$if"`, `then`, `else` | Lazy Boolean branch selection. |
| `"$switch"`, `cases` | Select branch by control value. |
| `"$map"`, `as`, `index`, `template` | Generate an array from a template; index is optional. |
| `"$concat"` | Array of values for text concatenation. |
| `"$format"`, `value`, `digits` | number, bytes, kib, mib, mb, percent; digits 0–6 only for number. |
| `"$fields"`, `"$fieldCode"`, `"$layout"`, `"$mask"`, `"$numbers"` | Memory and numeric editor projections; see 3.4, 3.6–3.8 for specialized arguments. |

Operations:

| Group | Names and arguments |
| --- | --- |
| Arithmetic | `add`, `sub`, `mul`, `div`, `mod`, `pow`, `min`, `max` (2) |
| Math | `sin`, `cos`, `sqrt`, `abs` (1); `linspace(start, end, count)` (2–64 samples) |
| Comparison | `eq`, `ne`, `lt`, `lte`, `gt`, `gte` (2) |
| Logic | `and`, `or` (2), `not` (1) |
| Collections | `length`, `sum` (1), `at` (2), `slice` (3) |
| Bitwise | `bitAnd`, `bitOr`, `bitXor`, `shiftLeft`, `shiftRight` (3), `bitNot` (2); last argument is the width, 1–32 bits. |

Trigonometry uses radians; arrays are zero-indexed. Numbers must be finite and in the safe numeric range. Operations do not execute JavaScript or coerce types. and/or evaluate both arguments; use $if to guard division by zero.

```diagram toml
title = "Computed value"

[[controls]]
kind = "slider"
id = "a"
label = "a"
min = 0
max = 10
default = 2

[data]
square = { "$op" = "pow", args = [{ "$var" = "a" }, 2] }

[[actions]]
id = "reset"
label = "Reset"
updates = [{ target = "a", op = "reset" }]

[body]
kind = "metric"
title = "a²"
code = { "$format" = "number", value = { "$ref" = "square" }, digits = 2 }
```

An action has id, label and updates. Updates: set (value), increment (optional value), toggle, reset, append (value), remove (index). append/remove target list and increment targets numeric controls. enabledWhen governs availability and toolbar = false hides the button. A supported keyed node with action invokes it. For synchronization use shared.scope and shared.controls; shared definitions must be compatible.

## Charts and animation

Cartesian charts require chartType, id, xValues and series. Each series has id, label, values and optional style. line/area accept numeric samples or categories; scatter requires numeric X, bar categories. showPoints controls line/area markers; interpolation is linear/smooth. yDomain fixes the Y scale. pie/donut use slices; timeline/gantt use intervals. Complete contracts are in 3.17–3.18.

Stable IDs enable transitions. Root motion describes move, copy, swap, reveal, flow with from/to; flow accepts delay 0–400 ms. For continuous motion use a slider with playbackRate in units per second. Such figures display computed geometry directly without extra transitions. Authors supply the motion equation; there is no physics solver.

## LaTeX formulas

A math element accepts latex, a string without $ or $$ delimiters. Use TOML literal strings to avoid escaping backslashes; double backslashes in JSON. Formula strings can be computed by expressions. style.fontSize sets the base size; width/height are minimum bounds and textAlign sets alignment.

```diagram toml
title = "Physics"

[body]
kind = "column"
gap = 18

[[body.children]]
kind = "math"
latex = 'T \approx 2\pi\sqrt{\frac{L}{g}}'
style = { fontSize = 24 }

[[body.children]]
kind = "math"
latex = 'u_d = \sqrt{u_A^2 + u_B^2}'
style = { fontSize = 24 }
```

A bounded TeX math subset is supported: {} groups, ^ superscripts, _ subscripts, frac, sqrt, Greek letters (alpha, beta, gamma, delta, epsilon, theta, lambda, mu, nu, xi, pi, rho, sigma, tau, phi, psi, omega and some uppercase forms), cdot/times/div/pm/mp, approx/le/leq/ge/geq/ne/neq, infty/partial/nabla, sum/prod/int, sin/cos/tan/log/ln/exp, rightarrow/leftarrow/to and basic delimiters. left/right accept only ()[]|. and do not resize delimiters. This is not full TeX/KaTeX/MathJax: no macros, environments, matrices, automatic TeX kerning or formula evaluation. Unknown commands report a diagnostic. SVG contains text and lines; math glyphs depend on available system fonts.

See section 3.22, the [mathematical formula gallery](./3-22-math-gallery.md), for complex visual samples and a live LaTeX input that does not require Monaco.

## Diagnostics and limits

The property and value reference is diagram.schema.json from @cvolo/visuals. The renderer additionally validates computed values, references, IDs and geometry. The playground uses the same parser and renderer as Book. It validates defaults and finite variants; arbitrary slider positions are validated on interaction. JSON/TOML are data, not HTML or a program.

Main limits: 64,000 source characters, 32,000 expanded characters, 60 elements, 10 nesting levels, 40 edges, 12 controls, 12 actions, 64 named entries, 48 finite combinations and 128 items per map. Formula length is limited to 512 characters and depth 12. SVG export is a static snapshot of the current state. Specialized element syntax and live examples are in sections 3.1–3.20.
