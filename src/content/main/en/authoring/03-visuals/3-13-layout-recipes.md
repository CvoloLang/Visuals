# 3.13 Layout recipes

Architecture diagrams should describe hierarchy rather than coordinates. Four composition components use the ordinary renderer: `stackFlow`, `section`, `cardRow` and `chipGrid`. They work in JSON and TOML, in Book and in portable exports.

## Layered architecture

The following conceptual ownership architecture illustrates the layout, not the current implementation status of the compiler. The same diagram is authored twice using equivalent style libraries.

### JSON

```diagram json
{
  "title": "Ownership architecture",
  "styleLibrary": "architecture.toml",
  "body": {
    "kind": "stackFlow",
    "width": 760,
    "gap": 32,
    "connector": {
      "styleRef": "connector"
    },
    "children": [
      {
        "kind": "section",
        "title": "Libraries",
        "subtitle": "Ordinary user-defined types",
        "styleRef": "section",
        "align": "center",
        "children": [
          {
            "kind": "cardRow",
            "styleRef": "card",
            "items": [
              "List<T>",
              "Dictionary<K,V>",
              "CustomPool<T>"
            ]
          }
        ]
      },
      {
        "kind": "section",
        "title": "Storage abstractions",
        "subtitle": "HeapArray, internal storage types, future protocols",
        "styleRef": "section",
        "align": "center"
      },
      {
        "kind": "section",
        "title": "Lifetime primitives",
        "styleRef": "section",
        "align": "start",
        "children": [
          {
            "kind": "chipGrid",
            "columns": 3,
            "styleRef": "chip",
            "items": [
              "Initialize",
              "Move",
              "Replace",
              "Destroy",
              "Borrow",
              "IsLive"
            ]
          }
        ]
      },
      {
        "kind": "section",
        "title": "Canonical Ownership Analysis",
        "subtitle": "Places · Storage · Lifetime · Effects · Provenance",
        "styleRef": "section",
        "align": "center"
      },
      {
        "kind": "section",
        "title": "MIR → LLVM",
        "subtitle": "Concrete memory operations without a mandatory runtime engine",
        "styleRef": "section",
        "align": "center"
      }
    ]
  },
  "caption": "Conceptual architecture, not a claim about the current compiler implementation."
}
```

### TOML

```diagram toml
title = "Ownership architecture"
caption = "Conceptual architecture, not a claim about the current compiler implementation."
styleLibrary = "architecture.json"

[body]
kind = "stackFlow"
width = 760
gap = 32
connector = { styleRef = "connector" }

[[body.children]]
kind = "section"
title = "Libraries"
styleRef = "section"
align = "center"
subtitle = "Ordinary user-defined types"

[[body.children.children]]
kind = "cardRow"
styleRef = "card"
items = ["List<T>","Dictionary<K,V>","CustomPool<T>"]

[[body.children]]
kind = "section"
title = "Storage abstractions"
styleRef = "section"
align = "center"
subtitle = "HeapArray, internal storage types, future protocols"

[[body.children]]
kind = "section"
title = "Lifetime primitives"
styleRef = "section"
align = "start"

[[body.children.children]]
kind = "chipGrid"
styleRef = "chip"
columns = 3
items = ["Initialize","Move","Replace","Destroy","Borrow","IsLive"]

[[body.children]]
kind = "section"
title = "Canonical Ownership Analysis"
styleRef = "section"
align = "center"
subtitle = "Places · Storage · Lifetime · Effects · Provenance"

[[body.children]]
kind = "section"
title = "MIR → LLVM"
styleRef = "section"
align = "center"
subtitle = "Concrete memory operations without a mandatory runtime engine"
```

## Pipeline overview

```diagram json
{
  "title": "Compiler pipeline",
  "body": {
    "kind": "stackFlow",
    "width": 600,
    "children": [
      {
        "kind": "section",
        "title": "Parse",
        "subtitle": "Tokens → syntax tree"
      },
      {
        "kind": "section",
        "title": "Analyze",
        "subtitle": "Names · Types · Ownership",
        "tone": "owner"
      },
      {
        "kind": "section",
        "title": "Lower",
        "subtitle": "MIR"
      },
      {
        "kind": "section",
        "title": "Emit",
        "subtitle": "LLVM IR → native code",
        "tone": "success"
      }
    ]
  }
}
```

## Capability grid

```diagram json
{
  "title": "Capability blocks",
  "body": {
    "kind": "section",
    "title": "Compiler subsystems",
    "width": 680,
    "children": [
      {
        "kind": "chipGrid",
        "columns": 3,
        "items": [
          {
            "label": "Lexer",
            "tone": "read"
          },
          {
            "label": "Parser",
            "tone": "read"
          },
          {
            "label": "Types",
            "tone": "owner"
          },
          {
            "label": "Ownership",
            "tone": "owner"
          },
          {
            "label": "MIR",
            "tone": "success"
          },
          {
            "label": "LLVM",
            "tone": "success"
          },
          {
            "label": "Diagnostics",
            "tone": "write"
          }
        ]
      }
    ]
  }
}
```

## Component reference

- `stackFlow`: 1–12 `section` children, optional `width` (minimum 760 by default), `gap` (32 by default, at least 24), `id`, `connector` (`tone`, `style`, `styleRef`). It generates arrows between adjacent sections. Explicit section IDs are recommended for animated diagrams; otherwise IDs are generated deterministically.
- `section`: required `title`, optional `subtitle`, `children`, `id`, `width`, `gap`, `align`, `tone`, `style` and `styleRef`. The subtitle follows the children. Sections stretch to the same width within a flow. A section without children is valid.
- `cardRow`: 1–5 `items`, optional `width`, `gap`, `id`, `style` and `styleRef`. Each item is a string or an object with `label`, optional `id`, `tone`, `style`, `styleRef`, `description`, `link` and `inspector`.
- `chipGrid`: the same item format, 1–24 items and 1–6 `columns` (default 3). The last row is left-aligned. Cells have equal width and share their row height; a long label can grow the layout instead of being clipped.

`style` on a card layout supplies shared card styling, overridden by the item style. The low-level `grid` accepts 1–12 columns with shared cell widths and aligned rows; incomplete rows retain their column positions. Non-node children retain their intrinsic size. The router uses orthogonal paths, searches for multi-bend detours when necessary, and prefers avoiding unrelated connections; crossings may remain when a clear path is unavailable. Explicit edge sides are preserved. Meanwhile, and `stretch` on a column/group distributes its available width. As a shorthand, a root with `layout = "stackFlow"` and `sections` replaces `body`; sections may omit `kind` and use `rows` instead of `children`. Do not combine the two forms. Existing limits on SVG geometry and element count still apply. Mobile uses the existing diagram scaling/scroll policy rather than a different layout engine.
