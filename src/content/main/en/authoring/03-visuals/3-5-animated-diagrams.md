# 3.5 Animation and inspection

Stable element `id` values preserve identity across states. Nodes move and resize, with labels moving independently rather than stretching. Changing labels settle with a short opacity transition; fill colors and opacity interpolate, as does the filled width of a keyed `bar`. New elements fade in and removed elements fade out. Compatible edge paths interpolate; other routes cross-fade. Transitions take 400 ms and respect reduced motion. Unkeyed elements update immediately.

## Source and memory


```diagram
{
  "title": "Field layout",
  "width": 720,
  "caption": "Natural alignment model. Select a declaration or a memory segment.",
  "controls": [
    {
      "kind": "tabs",
      "id": "layout",
      "label": "Field order",
      "options": [
        {
          "label": "Original",
          "value": "original"
        },
        {
          "label": "Optimized",
          "value": "optimized"
        }
      ],
      "default": "original"
    }
  ],
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "text",
        "code": "struct Entry"
      },
      {
        "kind": "node",
        "id": "code-kind",
        "link": "kind",
        "code": "byte Kind;",
        "description": "One-byte identifier.",
        "width": 590,
        "style": {
          "textAlign": "start",
          "fillOpacity": 0.03
        }
      },
      {
        "kind": "node",
        "id": "code-value",
        "link": "value",
        "code": "int Value;",
        "description": "Integer with alignment 4.",
        "width": 590,
        "style": {
          "textAlign": "start",
          "fillOpacity": 0.03
        }
      },
      {
        "kind": "node",
        "id": "code-flags",
        "link": "flags",
        "code": "byte Flags;",
        "description": "One-byte flags.",
        "width": 590,
        "style": {
          "textAlign": "start",
          "fillOpacity": 0.03
        }
      },
      {
        "kind": "divider",
        "width": 640
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Size",
            "code": {
              "$switch": "layout",
              "cases": {
                "original": "12 B",
                "optimized": "8 B"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Padding",
            "code": {
              "$switch": "layout",
              "cases": {
                "original": "6 B",
                "optimized": "2 B"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Alignment",
            "code": "4 B",
            "width": 180,
            "style": {
              "valueSize": 24
            }
          }
        ]
      },
      {
        "kind": "memory-layout",
        "id": "layout",
        "title": "Physical layout",
        "width": 640,
        "scale": 48,
        "segments": {
          "$switch": "layout",
          "cases": {
            "original": [
              {
                "id": "kind",
                "name": "Kind",
                "bytes": 1,
                "tone": "read",
                "description": "One-byte identifier.",
                "link": "kind"
              },
              {
                "id": "internal",
                "name": "Padding",
                "bytes": 3,
                "tone": "neutral",
                "description": "Aligns Value.",
                "padding": true
              },
              {
                "id": "value",
                "name": "Value",
                "bytes": 4,
                "tone": "success",
                "description": "Integer with alignment 4.",
                "link": "value"
              },
              {
                "id": "flags",
                "name": "Flags",
                "bytes": 1,
                "tone": "write",
                "description": "One-byte flags.",
                "link": "flags"
              },
              {
                "id": "tail",
                "name": "Padding",
                "bytes": 3,
                "tone": "neutral",
                "description": "Rounds the structure size.",
                "padding": true
              }
            ],
            "optimized": [
              {
                "id": "value",
                "name": "Value",
                "bytes": 4,
                "tone": "success",
                "description": "Integer with alignment 4.",
                "link": "value"
              },
              {
                "id": "kind",
                "name": "Kind",
                "bytes": 1,
                "tone": "read",
                "description": "One-byte identifier.",
                "link": "kind"
              },
              {
                "id": "flags",
                "name": "Flags",
                "bytes": 1,
                "tone": "write",
                "description": "One-byte flags.",
                "link": "flags"
              },
              {
                "id": "tail",
                "name": "Padding",
                "bytes": 2,
                "tone": "neutral",
                "description": "Rounds the structure size.",
                "padding": true
              }
            ]
          }
        }
      }
    ]
  }
}
```

Nodes and segments can share a `link` group and a `description`. Matching links highlight associated parts in the same figure. Click or use Enter/Space to inspect. The example uses declarations inside the figure, not a separate Markdown code block. A segment's stable key combines the memory strip ID and its own ID. SVG exports contain the final state and text tooltips, not animation.

## Enter and leave

```diagram
{
  "title": "Enter and leave",
  "width": 650,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Step",
      "options": [
        {
          "label": "Before",
          "value": 0
        },
        {
          "label": "After",
          "value": 1
        }
      ],
      "default": 0
    }
  ],
  "body": {
    "$switch": "step",
    "cases": {
      "0": {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "node",
            "id": "kept",
            "title": "A",
            "width": 140,
            "tone": "owner"
          },
          {
            "kind": "node",
            "id": "removed",
            "title": "B",
            "width": 180
          }
        ]
      },
      "1": {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "node",
            "id": "new",
            "title": "C",
            "width": 140,
            "tone": "success"
          },
          {
            "kind": "node",
            "id": "kept",
            "title": "A",
            "width": 240,
            "tone": "owner"
          }
        ]
      }
    }
  }
}
```


## Continuous time

For a physical model or computed motion, use a numeric `slider` with `playbackRate`. The rate is measured in control units per second (0.001–1000). The browser derives elapsed time from `requestAnimationFrame`, not from the count of rendered frames. A figure with such a control displays its computed state directly, without an additional transition.

```toml
[[controls]]
kind = "slider"
id = "time"
label = "Time, s"
min = 0
max = 60
step = 0.001
default = 0
playbackRate = 1
```

This is a control declaration fragment, not a standalone diagram. Playback starts only on user action and stops at the maximum; manual seeking or an action stops it. SVG contains a snapshot of the current state. The complete two-pendulum model and reusable TOML templates are in the gallery (3.20). Authors supply the equation of motion: the engine does not solve differential equations or simulate collisions.
