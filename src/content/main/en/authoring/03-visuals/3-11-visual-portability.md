# 3.11 Visual portability

Portability means using a diagram outside Book as a standalone SVG or interactive HTML file, without the documentation server. JSON and TOML are equivalent authoring formats for one model. TOML uses tables, arrays of tables and inline tables; expression keys containing `$` must be quoted. Dates, infinities and other values that cannot be represented faithfully in the JSON model are unsupported.

## JSON and TOML

Both examples below use identical controls and actions.

```diagram json
{
  "title": "Counter",
  "controls": [
    {
      "kind": "number",
      "id": "count",
      "label": "Value",
      "min": 0,
      "max": 5,
      "default": 1
    }
  ],
  "actions": [
    {
      "id": "next",
      "label": "+1",
      "enabledWhen": {
        "$op": "lt",
        "args": [
          {
            "$var": "count"
          },
          5
        ]
      },
      "updates": [
        {
          "target": "count",
          "op": "increment",
          "value": 1
        }
      ]
    }
  ],
  "body": {
    "kind": "metric",
    "title": "Count",
    "code": {
      "$format": "number",
      "value": {
        "$var": "count"
      }
    }
  }
}
```

```diagram toml
title = "Counter"
[[controls]]
kind = "number"
id = "count"
label = "Value"
min = 0
max = 5
default = 1

[[actions]]
id = "next"
label = "+1"
enabledWhen = { "$op" = "lt", args = [{ "$var" = "count" }, 5] }

[[actions.updates]]
target = "count"
op = "increment"
value = 1

[body]
kind = "metric"
title = "Count"
code = { "$format" = "number", value = { "$var" = "count" } }
```

## Export

The CLI accepts Markdown, `.json` and `.toml`. Run it from the Book root, which contains `config/visuals`. SVG captures a selected state and theme. The `all` argument enumerates finite control variants, not every possible action or editor value.

```bash
npm run diagrams:export -- diagram.toml out both all
npm run diagrams:export -- diagram.json out dark
npm run diagrams:html -- article.md out/visuals.html en
```

HTML combines prepared diagrams, the shared client runtime and CSS in one file. Explicitly linked Markdown blocks with `visual-id` are also included in source order, preserving inspector-to-code links. Other article content is not exported. The original authoring format is retained for source viewing and copying, while style libraries and highlighting tokens are embedded at generation time. Book uses Bits UI and standalone HTML uses accessible native controls; this is a UI difference, not a different state model.
