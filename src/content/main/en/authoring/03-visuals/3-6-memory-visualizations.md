# 3.6 Bits and memory management

## Byte representation


```diagram
{
  "title": "Byte representation",
  "width": 760,
  "caption": "Signed interpretation uses two's complement. Toggle the bits.",
  "controls": [
    {
      "kind": "bits",
      "id": "byte",
      "label": "Bits",
      "count": 8,
      "default": 45
    }
  ],
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "$mask": "byte",
        "pick": "layout"
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "title": "Unsigned",
            "code": {
              "$format": "number",
              "value": {
                "$mask": "byte",
                "pick": "unsigned"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "title": "Signed",
            "code": {
              "$format": "number",
              "value": {
                "$mask": "byte",
                "pick": "signed"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "title": "Hex",
            "code": {
              "$mask": "byte",
              "pick": "hex"
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          }
        ]
      },
      {
        "kind": "node",
        "code": {
          "$mask": "byte",
          "pick": "binary"
        },
        "width": 600
      }
    ]
  }
}
```

The `bits` control supports 1–16 bits. `$mask` provides `unsigned`, `signed`, `hex`, `binary` and `layout` projections. Numeric state is retained in exports.

## Allocator

```diagram
{
  "title": "Fixed-block allocator",
  "width": 740,
  "caption": "Illustrative model. Allocate the first free block or release a particular occupied block.",
  "controls": [
    {
      "kind": "blocks",
      "id": "heap",
      "label": "16-byte blocks",
      "count": 8,
      "blockBytes": 16,
      "default": 37
    }
  ],
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "$mask": "heap",
        "pick": "layout"
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "title": "Capacity",
            "code": {
              "$format": "bytes",
              "value": {
                "$mask": "heap",
                "pick": "capacity"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "title": "Used",
            "code": {
              "$format": "bytes",
              "value": {
                "$mask": "heap",
                "pick": "used"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "title": "Free",
            "code": {
              "$format": "bytes",
              "value": {
                "$mask": "heap",
                "pick": "free"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          }
        ]
      }
    ]
  }
}
```

The `blocks` control supports 1–24 blocks of `blockBytes` bytes. Click an occupied block to release it. The `used`, `free`, `capacity` projections return byte counts. This is a fixed-size block-pool model, not the Cvolo system allocator.

## Vertical memory

`orientation: "vertical"` lays out segments from top to bottom, preserving byte proportions. Horizontal is the default. A vertical `bar` fills from bottom to top.

```diagram
{
  "title": "Field memory layout",
  "width": 660,
  "controls": [
    {
      "kind": "tabs",
      "id": "orientation",
      "label": "Orientation",
      "options": [
        {
          "label": "Horizontal",
          "value": "horizontal"
        },
        {
          "label": "Vertical",
          "value": "vertical"
        }
      ],
      "default": "vertical"
    }
  ],
  "body": {
    "kind": "memory-layout",
    "id": "layout",
    "orientation": {
      "$var": "orientation"
    },
    "scale": 24,
    "segments": [
      {
        "id": "tag",
        "name": "Tag",
        "bytes": 1,
        "tone": "owner"
      },
      {
        "id": "padding",
        "name": "Padding",
        "bytes": 3,
        "padding": true
      },
      {
        "id": "value",
        "name": "Value",
        "bytes": 4,
        "tone": "read"
      },
      {
        "id": "next",
        "name": "Next",
        "bytes": 8,
        "tone": "success"
      }
    ]
  },
  "caption": "Offsets are in bytes. Orientation does not change field order or sizes."
}
```
