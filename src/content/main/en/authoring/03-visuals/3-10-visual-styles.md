# 3.10 Visual styles

Named styles remove repeated visual configuration. `styles` defines local entries, `styleRef` selects one entry, and `style` overrides its properties. `styleLibrary` loads one named file in `config/visuals`, with an explicit `.toml` or `.json` extension. An extensionless reference prefers TOML and falls back to JSON. Resolution happens before the document enters the engine; SVG and standalone HTML need no TOML file at viewing time.

```toml
[styles.value]
fillOpacity = 0.12
strokeWidth = 1.5
radius = 5

[styles.padding]
fill = "#71717A20"
stroke = "#71717A"
dashed = true
radius = 3
```

## JSON library

```json
{
  "styles": {
    "value": {
      "fillOpacity": 0.12,
      "strokeWidth": 1.5,
      "radius": 5
    },
    "padding": {
      "fill": "#71717A20",
      "stroke": "#71717A",
      "dashed": true,
      "radius": 3
    }
  }
}
```

## Diagram using shared styles

```diagram
{
  "title": "Reusable styles",
  "styleLibrary": "memory.toml",
  "styles": {
    "value": {
      "radius": 10
    }
  },
  "body": {
    "kind": "column",
    "gap": 14,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "node",
            "title": "Value",
            "tone": "read",
            "styleRef": "value",
            "width": 160
          },
          {
            "kind": "node",
            "title": "Value",
            "tone": "success",
            "styleRef": "value",
            "style": {
              "strokeWidth": 3
            },
            "width": 160
          }
        ]
      },
      {
        "kind": "memory-layout",
        "segments": [
          {
            "name": "Kind",
            "bytes": 1,
            "tone": "read",
            "styleRef": "value"
          },
          {
            "name": "Padding",
            "bytes": 3,
            "styleRef": "padding"
          },
          {
            "name": "Value",
            "bytes": 4,
            "tone": "success",
            "styleRef": "value"
          }
        ]
      }
    ]
  }
}
```

Precedence is engine defaults, the external library, an inline definition with the same name, then element-level overrides. Style references are resolved on the root, elements, memory segments and edges. Tree nodes also support references. This is not CSS: no inheritance, selectors or arbitrary properties. Libraries can use TOML tables or a JSON `styles` object. Both are validated against the same properties. Duplicate TOML definitions are rejected.

For ordinary layout containers, `style.padding` sets inner spacing from 0 to 80. `width`, `height`, `gap` and `align` remain layout properties. Semantic `tone` follows the active theme; explicit HEX colors remain the same in both themes. Opacity and stroke are separate properties.

The JSON Schema is at `packages/visuals/diagram.schema.json`. For a standalone JSON file, use `$schema` with a relative path or configure file associations in your editor. The schema describes the authoring format; dynamic expressions, references, computation bounds and resulting SVG geometry are additionally checked by the runtime. Nested element errors include a path such as `body.children[0]`, while style errors name the property. Book also reports the source file and fence line.

## The same diagram in TOML

Select the format with `diagram toml` or `diagram json` (plain `diagram` means JSON). Below, the entire document is TOML and uses a JSON library. It renders identically to the previous example. Open the source from the diagram menu to see the original format.

```diagram toml
title = "Reusable styles"
styleLibrary = "memory.json"
[styles.value]
radius = 10

[body]
kind = "column"
gap = 14

[[body.children]]
kind = "row"
gap = 12

[[body.children.children]]
kind = "node"
title = "Value"
tone = "read"
styleRef = "value"
width = 160

[[body.children.children]]
kind = "node"
title = "Value"
tone = "success"
styleRef = "value"
width = 160
style = { strokeWidth = 3 }

[[body.children]]
kind = "memory-layout"

[[body.children.segments]]
name = "Kind"
bytes = 1
tone = "read"
styleRef = "value"

[[body.children.segments]]
name = "Padding"
bytes = 3
styleRef = "padding"

[[body.children.segments]]
name = "Value"
bytes = 4
tone = "success"
styleRef = "value"
```
