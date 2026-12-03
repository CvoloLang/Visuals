# 3.4 Interactive editors

Change field types and names, add, remove, and reorder fields. Size, alignment, padding and the declaration update automatically. Move `Value` to the top: the size in this model changes from 12 to 8 bytes.

## Structure editor

```diagram
{
  "title": "Structure layout editor",
  "width": 730,
  "caption": "Natural alignment model. Actual ABI and compiler rules may differ.",
  "controls": [
    {
      "kind": "fields",
      "id": "fields",
      "label": "Structure fields",
      "maxFields": 24,
      "types": [
        {
          "name": "byte",
          "size": 1,
          "alignment": 1,
          "color": "#3478cf"
        },
        {
          "name": "short",
          "size": 2,
          "alignment": 2,
          "color": "#0891b2"
        },
        {
          "name": "int",
          "size": 4,
          "alignment": 4,
          "color": "#188b40"
        },
        {
          "name": "long",
          "size": 8,
          "alignment": 8,
          "color": "#9333ea"
        },
        {
          "name": "Point",
          "size": 8,
          "alignment": 4,
          "color": "#0d9488"
        }
      ],
      "default": [
        {
          "name": "Kind",
          "type": "byte"
        },
        {
          "name": "Value",
          "type": "int"
        },
        {
          "name": "Flags",
          "type": "byte"
        }
      ]
    }
  ],
  "data": {
    "layoutFields": {
      "$fields": "fields"
    }
  },
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "size"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Alignment",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "alignment"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Padding",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "padding"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          }
        ]
      },
      {
        "kind": "divider",
        "width": 640
      },
      {
        "kind": "memory-layout",
        "id": "memory",
        "title": "Physical layout",
        "width": 640,
        "segments": {
          "$layout": {
            "$ref": "layoutFields"
          },
          "pick": "segments"
        }
      },
      {
        "kind": "divider",
        "width": 640
      },
      {
        "kind": "node",
        "title": "Structure declaration",
        "width": 640,
        "code": {
          "$concat": [
            "struct Entry\n{\n",
            {
              "$fieldCode": "fields"
            },
            "\n}"
          ]
        },
        "style": {
          "textAlign": "start",
          "fillOpacity": 0.03,
          "fontSize": 15
        }
      }
    ]
  }
}
```

## Format

The `fields` control declares `id`, `label`, `types`, `default` and optional `maxFields` (1–24, default 24). Each type declares `name`, `size`, `alignment` and optional HEX `color`. Initial rows contain `name` and `type`. Type sizes are author-defined, not compiler-derived.

- `$fields` resolves the current rows into sized, aligned fields for `$layout`.
- `$fieldCode` generates field declaration lines.
- Ordering by alignment is an illustrative heuristic, not a compiler optimization pass.

SVG downloads reflect the current state. The Markdown source retains author defaults. CLI `all` uses the initial list; explicit JSON state can export a modified list.

Drag fields by the handle at the left. Keyboard users can focus the handle and press Up or Down. `Point` is a custom type with author-defined size 8 and alignment 4; these values are not inferred from a compiler declaration.

## Array editor

Edit the length and values. The size assumes a 4-byte `int`; the sum updates on input.

```diagram
{
  "title": "Array editor",
  "width": 740,
  "caption": "Growing the array initializes new elements to zero. Values are integers from −9999 to 9999.",
  "controls": [
    {
      "kind": "array",
      "id": "a",
      "label": "Array elements",
      "maxColumns": 1024,
      "default": [
        [
          15,
          20,
          10,
          5
        ]
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "row",
        "gap": 10,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Length",
            "code": {
              "$format": "number",
              "value": {
                "$numbers": "a",
                "pick": "length"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Sum",
            "code": {
              "$format": "number",
              "value": {
                "$numbers": "a",
                "pick": "sum"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": {
                "$op": "mul",
                "args": [
                  {
                    "$numbers": "a",
                    "pick": "length"
                  },
                  4
                ]
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          }
        ]
      },
      {
        "$numbers": "a",
        "pick": "grid"
      }
    ]
  }
}
```

## Matrix editor

Change rows, columns and values. The transposed matrix is shown below.

```diagram
{
  "title": "Matrix editor",
  "width": 750,
  "caption": "Transposition exchanges rows and columns. This is an illustrative numeric model.",
  "controls": [
    {
      "kind": "matrix",
      "id": "m",
      "label": "Dimensions and elements",
      "maxRows": 32,
      "maxColumns": 32,
      "default": [
        [
          1,
          2,
          3
        ],
        [
          4,
          5,
          6
        ]
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "metric",
        "id": "metric-1",
        "title": "Shape",
        "code": {
          "$concat": [
            {
              "$numbers": "m",
              "pick": "rows"
            },
            " × ",
            {
              "$numbers": "m",
              "pick": "columns"
            }
          ]
        },
        "width": 280,
        "style": {
          "valueSize": 23
        }
      },
      {
        "kind": "text",
        "title": "A"
      },
      {
        "$numbers": "m",
        "pick": "grid"
      },
      {
        "kind": "divider",
        "width": 500
      },
      {
        "kind": "text",
        "title": "Aᵀ"
      },
      {
        "$numbers": "m",
        "pick": "transpose"
      }
    ]
  }
}
```

## Generic type editor

Bind generic arguments to the numeric model with existing `tabs` and `$switch` expressions.

```diagram
{
  "title": "Generic type editor",
  "width": 730,
  "caption": "Illustrative inline buffer without a header or additional fields; not a compiler result.",
  "controls": [
    {
      "kind": "tabs",
      "id": "type",
      "label": "T",
      "options": [
        {
          "label": "byte",
          "value": "byte"
        },
        {
          "label": "short",
          "value": "short"
        },
        {
          "label": "int",
          "value": "int"
        },
        {
          "label": "long",
          "value": "long"
        },
        {
          "label": "Point",
          "value": "Point"
        }
      ],
      "default": "int"
    },
    {
      "kind": "tabs",
      "id": "capacity",
      "label": "Capacity",
      "options": [
        {
          "label": "4",
          "value": 4
        },
        {
          "label": "8",
          "value": 8
        },
        {
          "label": "16",
          "value": 16
        }
      ],
      "default": 8
    }
  ],
  "data": {
    "elementSize": {
      "$switch": "type",
      "cases": {
        "byte": 1,
        "short": 2,
        "int": 4,
        "long": 8,
        "Point": 8
      }
    },
    "elementAlignment": {
      "$switch": "type",
      "cases": {
        "byte": 1,
        "short": 2,
        "int": 4,
        "long": 8,
        "Point": 4
      }
    }
  },
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "node",
        "code": {
          "$concat": [
            "Buffer<",
            {
              "$var": "type"
            },
            ", ",
            {
              "$var": "capacity"
            },
            ">"
          ]
        },
        "tone": "owner",
        "width": 560
      },
      {
        "kind": "row",
        "gap": 10,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Element",
            "code": {
              "$format": "bytes",
              "value": {
                "$ref": "elementSize"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Alignment",
            "code": {
              "$format": "bytes",
              "value": {
                "$ref": "elementAlignment"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": {
                "$op": "mul",
                "args": [
                  {
                    "$ref": "elementSize"
                  },
                  {
                    "$var": "capacity"
                  }
                ]
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          }
        ]
      },
      {
        "kind": "node",
        "code": {
          "$concat": [
            {
              "$var": "type"
            },
            "[",
            {
              "$var": "capacity"
            },
            "] Data;"
          ]
        },
        "width": 560
      }
    ]
  }
}
```

## Memory playground

Combine the structure editor with an element-count slider. The model accounts for inline storage only, excluding external allocations.

```diagram
{
  "title": "Memory playground",
  "width": 730,
  "caption": "Natural alignment model. Actual ABI and compiler rules may differ.",
  "controls": [
    {
      "kind": "fields",
      "id": "fields",
      "label": "Structure fields",
      "maxFields": 24,
      "types": [
        {
          "name": "byte",
          "size": 1,
          "alignment": 1,
          "color": "#3478cf"
        },
        {
          "name": "short",
          "size": 2,
          "alignment": 2,
          "color": "#0891b2"
        },
        {
          "name": "int",
          "size": 4,
          "alignment": 4,
          "color": "#188b40"
        },
        {
          "name": "long",
          "size": 8,
          "alignment": 8,
          "color": "#9333ea"
        },
        {
          "name": "Point",
          "size": 8,
          "alignment": 4,
          "color": "#0d9488"
        }
      ],
      "default": [
        {
          "name": "Kind",
          "type": "byte"
        },
        {
          "name": "Value",
          "type": "int"
        },
        {
          "name": "Flags",
          "type": "byte"
        }
      ]
    },
    {
      "kind": "slider",
      "id": "count",
      "label": "Element count",
      "min": 100,
      "max": 1000000,
      "step": 100,
      "default": 100000
    }
  ],
  "data": {
    "layoutFields": {
      "$fields": "fields"
    }
  },
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "row",
        "gap": 10,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "size"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Padding",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "padding"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Total",
            "code": {
              "$format": "mib",
              "value": {
                "$op": "mul",
                "args": [
                  {
                    "$layout": {
                      "$ref": "layoutFields"
                    },
                    "pick": "size"
                  },
                  {
                    "$var": "count"
                  }
                ]
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          }
        ]
      },
      {
        "kind": "memory-layout",
        "id": "memory",
        "title": "One element",
        "width": 640,
        "segments": {
          "$layout": {
            "$ref": "layoutFields"
          },
          "pick": "segments"
        }
      },
      {
        "kind": "node",
        "title": "Padding across the array",
        "code": {
          "$format": "mib",
          "value": {
            "$op": "mul",
            "args": [
              {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "padding"
              },
              {
                "$var": "count"
              }
            ]
          }
        },
        "width": 640
      }
    ]
  }
}
```

## Code playground

Edit field declarations and click Apply. For example, `Point Position;` and `byte Flags;`. Invalid input preserves the last valid layout.

```diagram
{
  "title": "Code playground",
  "width": 730,
  "caption": "Only Type Name; declarations from the type catalog are supported. No code is executed.",
  "controls": [
    {
      "kind": "fields",
      "id": "fields",
      "label": "Fields (Type Name;)",
      "maxFields": 24,
      "types": [
        {
          "name": "byte",
          "size": 1,
          "alignment": 1,
          "color": "#3478cf"
        },
        {
          "name": "short",
          "size": 2,
          "alignment": 2,
          "color": "#0891b2"
        },
        {
          "name": "int",
          "size": 4,
          "alignment": 4,
          "color": "#188b40"
        },
        {
          "name": "long",
          "size": 8,
          "alignment": 8,
          "color": "#9333ea"
        },
        {
          "name": "Point",
          "size": 8,
          "alignment": 4,
          "color": "#0d9488"
        }
      ],
      "default": [
        {
          "name": "Kind",
          "type": "byte"
        },
        {
          "name": "Value",
          "type": "int"
        },
        {
          "name": "Flags",
          "type": "byte"
        }
      ],
      "editor": "code"
    }
  ],
  "data": {
    "layoutFields": {
      "$fields": "fields"
    }
  },
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "size"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Alignment",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "alignment"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Padding",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "padding"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          }
        ]
      },
      {
        "kind": "divider",
        "width": 640
      },
      {
        "kind": "memory-layout",
        "id": "memory",
        "title": "Physical layout",
        "width": 640,
        "segments": {
          "$layout": {
            "$ref": "layoutFields"
          },
          "pick": "segments"
        }
      },
      {
        "kind": "divider",
        "width": 640
      },
      {
        "kind": "node",
        "title": "Structure declaration",
        "width": 640,
        "code": {
          "$concat": [
            "struct Entry\n{\n",
            {
              "$fieldCode": "fields"
            },
            "\n}"
          ]
        },
        "style": {
          "textAlign": "start",
          "fillOpacity": 0.03,
          "fontSize": 15
        }
      }
    ]
  }
}
```

## Numeric editor format

The `array` and `matrix` controls accept a rectangular numeric `default`, `maxRows` and `maxColumns`. An array has one row. `$numbers` supports `grid`, `transpose`, `rows`, `columns`, `length` and `sum` projections. For `fields`, `"editor": "code"` replaces field rows with a declaration editor. SVG exports reflect each editor's applied state.

## Large arrays and matrices

Arrays support up to 1024 elements; matrices up to 32 × 32. The input editor is paginated without discarding hidden values. Sum, length and size refer to the full data set. SVG previews show the first 12 array elements or a 4 × 4 matrix window by default. Set `columnOffset` and `rowOffset` in `$numbers` to select a different window. Paging the input editor updates the SVG window and export. Explicit `rowOffset` and `columnOffset` expressions take precedence. Shrinking a dimension discards out-of-range values.
