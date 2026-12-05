# Public package API

The installed `@cvolo/visuals` package uses native ESM on Node.js 22.12+ and modern browsers. It has no runtime npm dependencies. Only documented package entry points are public; internal source paths are not an external integration contract. JSON is the package input. Book and its CLI normalize TOML and prepare optional code highlighting/style libraries before invoking it.

## Render and mount

```ts
import { renderDiagramSvg, renderDiagramFigure } from '@cvolo/visuals';

const source = JSON.stringify({
  controls: [{ kind: 'slider', id: 'used', label: 'Used', min: 0, max: 100, default: 40 }],
  body: {
    kind: 'bar',
    id: 'usage',
    title: 'Used capacity',
    value: { $var: 'used' },
    max: 100
  }
});

const svg = renderDiagramSvg(source, 'light', { used: 75 });
const html = renderDiagramFigure(source, 'en', 'capacity');
```

Insert the returned HTML into a host-owned container (not arbitrary user HTML). Include the stylesheet, then enhance that container once:

```ts
import { enhanceDiagrams } from '@cvolo/visuals/client';
import '@cvolo/visuals/styles.css';

const cleanup = enhanceDiagrams(container);
// On host unmount:
cleanup();
```

Use unique figure IDs. A `.dark` ancestor sets the embedded palette. The optional `openSource(markdown, title)` host callback replaces the default native source dialog. Mounting installs delegated events and observes inserted/removed content; cleanup removes listeners, cancels animations and restores inert controls. Shared scope is confined to the enhanced container. Portable SVG is static, with explicit colors and embedded raster bytes; current-state downloads are synchronized by the runtime.

## Root exports

| Function(s) | Contract |
| --- | --- |
| `renderDiagramSvg(source, theme?, state?, windows?)` | Render portable SVG. Use light or dark; defaults to light. State overrides validated defaults. |
| `buildDiagramViews(source, state?, windows?)` | Prepare embedded and portable view geometry together. Each view exposes svg(theme), width, height, title and align. | 
| `renderDiagramExports(source, state?, windows?)` | Return light/dark SVG from one materialization and measured geometry. |
| `renderDiagramView(source, state?, windows?)` | Return embedded SVG and title; theme uses CSS variables. |
| `renderDiagramFigure(source, locale, id, originalSource?, format?)` | Initial HTML figure; locale en/ru, format json/toml/cvis for source display (source must still be the compiled JSON model). |
| `getControls`, `getState`, `getVariants`, `getControlAvailability` | Read validated definitions, defaults/overrides, finite choice combinations and visibility/enabled conditions. |
| `evaluateExpression`, `materializeDiagram` | Evaluate an expression or resolve an authored document with bounded state; materialized JSON is internal render data, not authored source. |
| `getActions`, `isActionEnabled`, `applyAction` | Inspect actions and calculate a validated transactional state update. |
| `getSharedScope`, `projectSharedState` | Read declared sharing and project compatible changed controls to another document. |
| `computeMemoryLayout`, `fieldsForLayout`, `fieldDeclarations`, `readFieldRows`, `orderFields`, `moveField`, `parseFieldDeclarations` | Pure memory layout and field-editor helpers. |
| `readNumberGrid`, `resizeNumberGrid`, `transposeNumberGrid` | Validate and manipulate numeric editor grids. |
| `readMask`, `changeMask`, `maskProjection` | Validate and manipulate bit/block masks. |
| `prepareCodeHighlights`, `normalizeCode` | Code preparation with an optional host highlighter. |
| `mergeStyleLibrary`, `resolveNamedStyles`, `readStyles`, `validateStyle`, `styleName` | Validate and resolve styles; host resolves external library references before rendering. `styleName(value, location)` validates an identifier or throws. |

TypeScript declarations describe each helper's arguments and result types, including State, Control, NumberWindows, DiagramAction, SharedScope and editor types. NumberWindows is view-only pagination, not reader state. The public renderer accepts the same source and state in Node and browsers.

## Authoring contract

The package exports `@cvolo/visuals/schema.json` (JSON Schema 2020-12). It describes authored JSON, including expressions and composite recipes. Runtime validation additionally checks resolved values, identifiers, reference relationships, geometry and resource limits. Validation errors throw; the interactive figure reports invalid updates and retains its prior state. See README and the bilingual Book authoring examples for the complete property descriptions.

Stable element IDs represent logical identity; they must not depend on screen coordinates. Generated chart IDs include chart and series/slice/interval IDs and sometimes a point index. Avoid collisions. Shapes can be composed in automatic layouts or positioned in a canvas; straight/cubic edges do not avoid obstacles. The renderer does not execute scripts, fetch resources, parse arbitrary SVG or run Cvolo. Images accept only bounded embedded raster sources. No arbitrary path/pixel morphing, 3D, scheduling engine or visual editor is promised.

## Build and verify

From the repository root: `npm ci`, `npm run visuals:build`, `npm run visuals:package:test`. See ARCHITECTURE.md for unit, schema, browser and export tests and ROADMAP.md for acceptance evidence. The package is private until explicit maintainer approval.

## Formula rendering

The ordinary renderer accepts a `math` element with `latex`, e.g. `{ "kind": "math", "latex": "\\sqrt{a^2+b^2}" }`. Formulas use the bounded TeX subset in the syntax reference; malformed or unsupported input throws the same location-aware diagram error as other elements. The renderer does not execute TeX macros or evaluate mathematical expressions inside the string. Use the existing state expression API for numerical evaluation. Both embedded and portable SVG use generated text and line geometry. The Book browser playground is a host integration, not an additional package API.
