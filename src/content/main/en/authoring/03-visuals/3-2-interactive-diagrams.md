# 3.2 Interactive visualizations

Parameters and calculations update diagrams without reloading the page. The selected state exports to SVG. These are educational models, not compiler measurements.

## Gallery

### Type specialization

```diagram
{
  "title": {
    "$concat": [
      "Entity<Player, ",
      { "$var": "history" },
      ">"
    ]
  },
  "caption": "Illustrative model: Player is 8 B, long is 8 B, uint is 4 B. Actual ABI depends on the target.",
  "width": 730,
  "controls": [
    {
      "kind": "tabs",
      "id": "history",
      "label": "History",
      "options": [
        { "label": "true", "value": "true" },
        { "label": "false", "value": "false" }
      ],
      "default": "true"
    },
    {
      "kind": "tabs",
      "id": "view",
      "label": "View",
      "options": [
        { "label": "Memory layout", "value": "layout" },
        { "label": "Fields", "value": "fields" },
        { "label": "Code", "value": "code" }
      ],
      "default": "layout"
    }
  ],
  "data": {
    "fields": {
      "$switch": "history",
      "cases": {
        "true": [
          { "name": "LastModified", "id": "field-lastmodified", "size": 8, "alignment": 8, "tone": "success" },
          { "name": "Health", "id": "field-health", "size": 4, "alignment": 4, "tone": "read" },
          { "name": "Damage", "id": "field-damage", "size": 4, "alignment": 4, "tone": "read" },
          { "name": "Version", "id": "field-version", "size": 4, "alignment": 4, "tone": "write" }
        ],
        "false": [
          { "name": "Health", "id": "field-health", "size": 4, "alignment": 4, "tone": "read" },
          { "name": "Damage", "id": "field-damage", "size": 4, "alignment": 4, "tone": "read" }
        ]
      }
    },
    "size": {
      "$layout": { "$ref": "fields" },
      "pick": "size"
    },
    "alignment": {
      "$layout": { "$ref": "fields" },
      "pick": "alignment"
    },
    "padding": {
      "$layout": { "$ref": "fields" },
      "pick": "padding"
    }
  },
  "body": {
    "kind": "column",
    "children": [
      {
        "kind": "row",
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": { "$ref": "size" }
            },
            "tone": "neutral",
            "width": 180,
            "style": { "valueSize": 25 }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Alignment",
            "code": {
              "$format": "bytes",
              "value": { "$ref": "alignment" }
            },
            "tone": "neutral",
            "width": 180,
            "style": { "valueSize": 25 }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Padding",
            "code": {
              "$format": "bytes",
              "value": { "$ref": "padding" }
            },
            "tone": "neutral",
            "width": 180,
            "style": { "valueSize": 25 }
          }
        ],
        "gap": 20
      },
      { "kind": "divider", "width": 640, "height": 12 },
      {
        "$switch": "view",
        "cases": {
          "layout": {
            "kind": "memory-layout",
            "id": "physical",
            "title": "PHYSICAL LAYOUT",
            "width": 640,
            "scale": 25,
            "segments": {
              "$layout": { "$ref": "fields" },
              "pick": "segments"
            }
          },
          "fields": {
            "kind": "table",
            "widths": [
              110,
              340,
              150
            ],
            "rows": {
              "$switch": "history",
              "cases": {
                "true": [
                  [
                    "Offset",
                    "Field",
                    "Size"
                  ],
                  [
                    0,
                    "LastModified",
                    "8 B"
                  ],
                  [
                    8,
                    "Health",
                    "4 B"
                  ],
                  [
                    12,
                    "Damage",
                    "4 B"
                  ],
                  [
                    16,
                    "Version",
                    "4 B"
                  ],
                  [
                    20,
                    "Padding",
                    "4 B"
                  ]
                ],
                "false": [
                  [
                    "Offset",
                    "Field",
                    "Size"
                  ],
                  [
                    0,
                    "Health",
                    "4 B"
                  ],
                  [
                    4,
                    "Damage",
                    "4 B"
                  ]
                ]
              }
            }
          },
          "code": {
            "kind": "node",
            "id": "expansion",
            "title": "Illustrative expansion",
            "width": 640,
            "code": {
              "$switch": "history",
              "cases": { "true": "long LastModified;\nPlayer Data;\nuint Version;", "false": "Player Data;" }
            },
            "style": { "fontSize": 15, "fillOpacity": 0.03 }
          }
        }
      },
      { "kind": "divider", "width": 640, "height": 12 },
      { "kind": "text", "text": "CONDITIONAL COMPOSITION" },
      {
        "kind": "row",
        "children": [
          {
            "kind": "node",
            "id": "version",
            "title": "Version",
            "width": 300,
            "text": {
              "$switch": "history",
              "cases": { "true": "✓ History = true", "false": "Excluded" }
            },
            "tone": {
              "$switch": "history",
              "cases": { "true": "success", "false": "neutral" }
            },
            "style": { "fillOpacity": 0.05 }
          },
          {
            "kind": "node",
            "id": "last-modified",
            "title": "LastModified",
            "width": 300,
            "text": {
              "$switch": "history",
              "cases": { "true": "✓ History = true", "false": "Excluded" }
            },
            "tone": {
              "$switch": "history",
              "cases": { "true": "success", "false": "neutral" }
            },
            "style": { "fillOpacity": 0.05 }
          }
        ],
        "gap": 12
      }
    ],
    "gap": 13
  }
}
```

### Size, alignment and padding

```diagram
{
  "title": "Structure layout optimization",
  "width": 730,
  "caption": {
    "$concat": [
      "Assuming the size and alignment of ",
      { "$var": "type" },
      " are ",
      { "$ref": "typeSize" },
      " B. ",
      "Natural-alignment model."
    ]
  },
  "controls": [
    {
      "kind": "tabs",
      "id": "type",
      "label": "Value field type",
      "options": [
        { "label": "byte", "value": "byte" },
        { "label": "short", "value": "short" },
        { "label": "int", "value": "int" },
        { "label": "long", "value": "long" }
      ],
      "default": "int"
    },
    { "kind": "slider", "id": "count", "label": "Element count", "min": 1000, "max": 1000000, "step": 1000, "default": 1000000 }
  ],
  "data": {
    "typeSize": {
      "$switch": "type",
      "cases": { "byte": 1, "short": 2, "int": 4, "long": 8 }
    },
    "before": [
      {
        "name": "K",
        "id": "field-k",
        "size": 1,
        "alignment": 1,
        "tone": "read",
        "style": { "fill": "#3478cf", "fillOpacity": 0.95, "textColor": "#ffffff", "radius": 4 }
      },
      {
        "name": "Value",
        "id": "field-value",
        "size": { "$ref": "typeSize" },
        "alignment": { "$ref": "typeSize" },
        "tone": "success",
        "style": { "fill": "#188b40", "fillOpacity": 0.95, "textColor": "#ffffff", "radius": 4 }
      },
      {
        "name": "F",
        "id": "field-f",
        "size": 1,
        "alignment": 1,
        "tone": "write",
        "style": { "fill": "#bf740c", "fillOpacity": 0.95, "textColor": "#ffffff", "radius": 4 }
      }
    ],
    "after": [
      {
        "name": "Value",
        "id": "field-value",
        "size": { "$ref": "typeSize" },
        "alignment": { "$ref": "typeSize" },
        "tone": "success",
        "style": { "fill": "#188b40", "fillOpacity": 0.95, "textColor": "#ffffff", "radius": 4 }
      },
      {
        "name": "K",
        "id": "field-k",
        "size": 1,
        "alignment": 1,
        "tone": "read",
        "style": { "fill": "#3478cf", "fillOpacity": 0.95, "textColor": "#ffffff", "radius": 4 }
      },
      {
        "name": "F",
        "id": "field-f",
        "size": 1,
        "alignment": 1,
        "tone": "write",
        "style": { "fill": "#bf740c", "fillOpacity": 0.95, "textColor": "#ffffff", "radius": 4 }
      }
    ],
    "beforeSize": {
      "$layout": { "$ref": "before" },
      "pick": "size"
    },
    "afterSize": {
      "$layout": { "$ref": "after" },
      "pick": "size"
    },
    "beforeBytes": {
      "$op": "mul",
      "args": [
        { "$ref": "beforeSize" },
        { "$var": "count" }
      ]
    },
    "afterBytes": {
      "$op": "mul",
      "args": [
        { "$ref": "afterSize" },
        { "$var": "count" }
      ]
    },
    "saved": {
      "$op": "sub",
      "args": [
        { "$ref": "beforeBytes" },
        { "$ref": "afterBytes" }
      ]
    },
    "ratio": {
      "$op": "div",
      "args": [
        { "$ref": "saved" },
        { "$ref": "beforeBytes" }
      ]
    },
    "scale": {
      "$switch": "type",
      "cases": { "byte": 100, "short": 88, "int": 48, "long": 24 }
    }
  },
  "body": {
    "kind": "column",
    "children": [
      {
        "kind": "memory-layout",
        "id": "before-layout",
        "title": {
          "$concat": [
            "Original layout · ",
            {
              "$format": "bytes",
              "value": { "$ref": "beforeSize" }
            }
          ]
        },
        "width": 640,
        "scale": { "$ref": "scale" },
        "segments": {
          "$layout": { "$ref": "before" },
          "pick": "segments"
        }
      },
      {
        "kind": "memory-layout",
        "id": "after-layout",
        "title": {
          "$concat": [
            "Optimized layout · ",
            {
              "$format": "bytes",
              "value": { "$ref": "afterSize" }
            }
          ]
        },
        "width": 640,
        "scale": { "$ref": "scale" },
        "segments": {
          "$layout": { "$ref": "after" },
          "pick": "segments"
        }
      },
      {
        "kind": "row",
        "children": [
          {
            "kind": "node",
            "title": "Kind",
            "width": 140,
            "height": 42,
            "style": { "color": "#3478cf", "fillOpacity": 0.16, "fontSize": 14 }
          },
          {
            "kind": "node",
            "title": "Value",
            "width": 140,
            "height": 42,
            "style": { "color": "#188b40", "fillOpacity": 0.16, "fontSize": 14 }
          },
          {
            "kind": "node",
            "title": "Flags",
            "width": 140,
            "height": 42,
            "style": { "color": "#bf740c", "fillOpacity": 0.16, "fontSize": 14 }
          },
          {
            "kind": "node",
            "title": "Padding",
            "width": 140,
            "height": 42,
            "style": { "color": "#71717a", "fillOpacity": 0.16, "fontSize": 14 }
          }
        ],
        "gap": 8
      },
      { "kind": "divider", "width": 640, "height": 12 },
      {
        "kind": "bar",
        "id": "before-bar",
        "title": {
          "$concat": [
            "Before: ",
            {
              "$format": "mib",
              "value": { "$ref": "beforeBytes" }
            }
          ]
        },
        "value": { "$ref": "beforeBytes" },
        "max": { "$ref": "beforeBytes" },
        "width": 640,
        "style": { "fill": "#3478cf" }
      },
      {
        "kind": "bar",
        "id": "after-bar",
        "title": {
          "$concat": [
            "After: ",
            {
              "$format": "mib",
              "value": { "$ref": "afterBytes" }
            }
          ]
        },
        "value": { "$ref": "afterBytes" },
        "max": { "$ref": "beforeBytes" },
        "width": 640,
        "style": { "fill": "#188b40" }
      },
      { "kind": "divider", "width": 640, "height": 12 },
      {
        "kind": "row",
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Memory savings",
            "code": {
              "$format": "percent",
              "value": { "$ref": "ratio" }
            },
            "tone": "success",
            "width": 180,
            "style": { "valueSize": 25, "textColor": "#16a34a" }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Array savings",
            "code": {
              "$format": "mb",
              "value": { "$ref": "saved" }
            },
            "tone": "neutral",
            "width": 180,
            "style": { "valueSize": 25 }
          }
        ],
        "gap": 52
      }
    ],
    "align": "start",
    "gap": 12
  }
}
```

### AoS / SoA

```diagram
{
  "title": "Particle data organization",
  "width": 730,
  "caption": "Illustrative equal-sized fields. Highlighting indicates the processed field, not guaranteed speedup.",
  "controls": [
    {
      "kind": "tabs",
      "id": "storage",
      "label": "View",
      "options": [
        { "label": "AoS", "value": "aos" },
        { "label": "SoA", "value": "soa" }
      ],
      "default": "aos"
    },
    {
      "kind": "tabs",
      "id": "field",
      "label": "Processed field",
      "options": [
        { "label": "X", "value": "X" },
        { "label": "Y", "value": "Y" },
        { "label": "Z", "value": "Z" },
        { "label": "Velocity", "value": "Velocity" }
      ],
      "default": "X"
    }
  ],
  "body": {
    "kind": "column",
    "children": [
      {
        "kind": "text",
        "text": {
          "$switch": "storage",
          "cases": { "aos": "Array of Structures (AoS)", "soa": "Structure of Arrays (SoA)" }
        },
        "style": { "fontSize": 17 }
      },
      {
        "kind": "grid",
        "columns": 4,
        "gap": 6,
        "children": {
          "$switch": "storage",
          "cases": {
            "aos": [
              {
                "kind": "node",
                "id": "particle-x-0",
                "title": "X[0]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-y-0",
                "title": "Y[0]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-z-0",
                "title": "Z[0]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-velocity-0",
                "title": "Velocity[0]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-x-1",
                "title": "X[1]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-y-1",
                "title": "Y[1]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-z-1",
                "title": "Z[1]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-velocity-1",
                "title": "Velocity[1]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-x-2",
                "title": "X[2]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-y-2",
                "title": "Y[2]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-z-2",
                "title": "Z[2]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-velocity-2",
                "title": "Velocity[2]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-x-3",
                "title": "X[3]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-y-3",
                "title": "Y[3]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-z-3",
                "title": "Z[3]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-velocity-3",
                "title": "Velocity[3]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              }
            ],
            "soa": [
              {
                "kind": "node",
                "id": "particle-x-0",
                "title": "X[0]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-x-1",
                "title": "X[1]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-x-2",
                "title": "X[2]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-x-3",
                "title": "X[3]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-y-0",
                "title": "Y[0]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-y-1",
                "title": "Y[1]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-y-2",
                "title": "Y[2]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-y-3",
                "title": "Y[3]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-z-0",
                "title": "Z[0]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-z-1",
                "title": "Z[1]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-z-2",
                "title": "Z[2]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-z-3",
                "title": "Z[3]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-velocity-0",
                "title": "Velocity[0]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-velocity-1",
                "title": "Velocity[1]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-velocity-2",
                "title": "Velocity[2]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "kind": "node",
                "id": "particle-velocity-3",
                "title": "Velocity[3]",
                "width": 142,
                "height": 42,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              }
            ]
          }
        }
      },
      { "kind": "divider", "width": 640, "height": 12 },
      { "kind": "text", "text": "Physical order" },
      {
        "kind": "memory-layout",
        "id": "particle-memory",
        "scale": 36,
        "width": 640,
        "segments": {
          "$switch": "storage",
          "cases": {
            "aos": [
              {
                "name": "X",
                "id": "particle-x-0",
                "bytes": 1,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Y",
                "id": "particle-y-0",
                "bytes": 1,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Z",
                "id": "particle-z-0",
                "bytes": 1,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Velocity",
                "id": "particle-velocity-0",
                "bytes": 1,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "X",
                "id": "particle-x-1",
                "bytes": 1,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Y",
                "id": "particle-y-1",
                "bytes": 1,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Z",
                "id": "particle-z-1",
                "bytes": 1,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Velocity",
                "id": "particle-velocity-1",
                "bytes": 1,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "X",
                "id": "particle-x-2",
                "bytes": 1,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Y",
                "id": "particle-y-2",
                "bytes": 1,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Z",
                "id": "particle-z-2",
                "bytes": 1,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Velocity",
                "id": "particle-velocity-2",
                "bytes": 1,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "X",
                "id": "particle-x-3",
                "bytes": 1,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Y",
                "id": "particle-y-3",
                "bytes": 1,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Z",
                "id": "particle-z-3",
                "bytes": 1,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Velocity",
                "id": "particle-velocity-3",
                "bytes": 1,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              }
            ],
            "soa": [
              {
                "name": "X",
                "id": "particle-x-0",
                "bytes": 1,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "X",
                "id": "particle-x-1",
                "bytes": 1,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "X",
                "id": "particle-x-2",
                "bytes": 1,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "X",
                "id": "particle-x-3",
                "bytes": 1,
                "style": {
                  "color": "#2563eb",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.75, "Y": 0.12, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Y",
                "id": "particle-y-0",
                "bytes": 1,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Y",
                "id": "particle-y-1",
                "bytes": 1,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Y",
                "id": "particle-y-2",
                "bytes": 1,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Y",
                "id": "particle-y-3",
                "bytes": 1,
                "style": {
                  "color": "#0891b2",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.75, "Z": 0.12, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Z",
                "id": "particle-z-0",
                "bytes": 1,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Z",
                "id": "particle-z-1",
                "bytes": 1,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Z",
                "id": "particle-z-2",
                "bytes": 1,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Z",
                "id": "particle-z-3",
                "bytes": 1,
                "style": {
                  "color": "#0d9488",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.75, "Velocity": 0.12 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Velocity",
                "id": "particle-velocity-0",
                "bytes": 1,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Velocity",
                "id": "particle-velocity-1",
                "bytes": 1,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Velocity",
                "id": "particle-velocity-2",
                "bytes": 1,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              },
              {
                "name": "Velocity",
                "id": "particle-velocity-3",
                "bytes": 1,
                "style": {
                  "color": "#9333ea",
                  "fillOpacity": {
                    "$switch": "field",
                    "cases": { "X": 0.12, "Y": 0.12, "Z": 0.12, "Velocity": 0.75 }
                  },
                  "fontSize": 14,
                  "radius": 5
                }
              }
            ]
          }
        }
      },
      {
        "kind": "text",
        "text": {
          "$switch": "storage",
          "cases": { "aos": "Selected fields are separated by other structure fields.", "soa": "Selected fields are contiguous in a separate array." }
        },
        "width": 640
      }
    ],
    "gap": 14
  }
}
```

### Matrices

```diagram
{
  "title": "Matrix multiplication",
  "width": 730,
  "caption": "Inner dimensions must match: 3 × 4 times 4 × 2 gives 3 × 2.",
  "body": {
    "kind": "row",
    "children": [
      {
        "kind": "column",
        "children": [
          {
            "kind": "grid",
            "columns": 4,
            "gap": 5,
            "children": [
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#2563eb", "fillOpacity": 0.2, "radius": 6 }
              }
            ]
          },
          {
            "kind": "text",
            "title": "3 × 4",
            "style": { "fontSize": 21 }
          }
        ],
        "gap": 14
      },
      {
        "kind": "text",
        "title": "×",
        "style": { "fontSize": 28 }
      },
      {
        "kind": "column",
        "children": [
          {
            "kind": "grid",
            "columns": 2,
            "gap": 5,
            "children": [
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#d97706", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#d97706", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#d97706", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#d97706", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#d97706", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#d97706", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#d97706", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#d97706", "fillOpacity": 0.2, "radius": 6 }
              }
            ]
          },
          {
            "kind": "text",
            "title": "4 × 2",
            "style": { "fontSize": 21 }
          }
        ],
        "gap": 14
      },
      {
        "kind": "text",
        "title": "=",
        "style": { "fontSize": 28 }
      },
      {
        "kind": "column",
        "children": [
          {
            "kind": "grid",
            "columns": 2,
            "gap": 5,
            "children": [
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#16a34a", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#16a34a", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#16a34a", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#16a34a", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#16a34a", "fillOpacity": 0.2, "radius": 6 }
              },
              {
                "kind": "node",
                "title": "",
                "width": 45,
                "height": 45,
                "style": { "color": "#16a34a", "fillOpacity": 0.2, "radius": 6 }
              }
            ]
          },
          {
            "kind": "text",
            "title": "3 × 2",
            "style": { "fontSize": 21 }
          }
        ],
        "gap": 14
      }
    ],
    "gap": 24
  }
}
```

### Architecture

```diagram
{
  "title": "Application architecture",
  "width": 730,
  "body": {
    "kind": "column",
    "children": [
      {
        "kind": "node",
        "title": "Svelte 5 UI",
        "id": "ui",
        "text": "Shared pages and components",
        "width": 390,
        "style": { "color": "#a855f7", "fillOpacity": 0.12, "fontSize": 17 }
      },
      {
        "kind": "node",
        "title": "Repositories / API Client",
        "id": "api",
        "text": "Unified API contract",
        "width": 430,
        "style": { "color": "#64748b", "fillOpacity": 0.12, "fontSize": 17 }
      },
      {
        "kind": "row",
        "children": [
          {
            "kind": "column",
            "children": [
              {
                "kind": "node",
                "title": "Local Dev API",
                "id": "local",
                "text": "npm run dev",
                "width": 275,
                "style": { "color": "#0ea5e9", "fillOpacity": 0.12 }
              },
              { "kind": "node", "title": "Fixtures", "id": "fixtures", "text": "Test fixtures\nPlaywright / VRT", "width": 275 }
            ],
            "gap": 32
          },
          {
            "kind": "column",
            "children": [
              {
                "kind": "node",
                "title": "ASP.NET Core",
                "id": "prod",
                "text": "npm run dev:api",
                "width": 275,
                "style": { "color": "#16a34a", "fillOpacity": 0.12 }
              },
              { "kind": "node", "title": "PostgreSQL / Redis", "id": "db", "text": "MQTT / BenchAgent\nReal hardware", "width": 275 }
            ],
            "gap": 32
          }
        ],
        "gap": 28,
        "align": "start"
      }
    ],
    "gap": 40
  },
  "edges": [
    {
      "from": "ui",
      "to": "api",
      "tone": "neutral",
      "arrow": false,
      "fromSide": "bottom",
      "toSide": "top",
      "style": { "strokeWidth": 2 }
    },
    {
      "from": "api",
      "to": "local",
      "tone": "neutral",
      "arrow": false,
      "fromSide": "bottom",
      "toSide": "top",
      "style": { "strokeWidth": 2 }
    },
    {
      "from": "api",
      "to": "prod",
      "tone": "neutral",
      "arrow": false,
      "fromSide": "bottom",
      "toSide": "top",
      "style": { "strokeWidth": 2 }
    },
    {
      "from": "local",
      "to": "fixtures",
      "tone": "neutral",
      "arrow": false,
      "fromSide": "bottom",
      "toSide": "top",
      "style": { "strokeWidth": 2 }
    },
    {
      "from": "prod",
      "to": "db",
      "tone": "neutral",
      "arrow": false,
      "fromSide": "bottom",
      "toSide": "top",
      "style": { "strokeWidth": 2 }
    }
  ]
}
```

### Branching

```diagram
{
  "title": "Constraint Evaluator",
  "caption": "Three possible constraint evaluation results.",
  "width": 730,
  "body": {
    "kind": "column",
    "children": [
      { "kind": "node", "title": "Constraint Evaluator", "id": "eval", "text": "Evaluate where expression", "width": 380 },
      {
        "kind": "row",
        "children": [
          { "kind": "node", "title": "✓ Satisfied", "id": "yes", "text": "Constraint satisfied", "tone": "success", "width": 200 },
          { "kind": "node", "title": "✕ Unsatisfied", "id": "no", "text": "Constraint is false", "tone": "error", "width": 200 },
          { "kind": "node", "title": "! Invalid", "id": "invalid", "text": "Evaluation error", "tone": "write", "width": 200 }
        ],
        "gap": 15
      }
    ],
    "gap": 58
  },
  "edges": [
    { "from": "eval", "to": "yes", "tone": "neutral", "arrow": false, "fromSide": "bottom", "toSide": "top" },
    { "from": "eval", "to": "no", "tone": "neutral", "arrow": false, "fromSide": "bottom", "toSide": "top" },
    { "from": "eval", "to": "invalid", "tone": "neutral", "arrow": false, "fromSide": "bottom", "toSide": "top" }
  ]
}
```

### Type sets

```diagram
{
  "title": "Type set",
  "caption": "Illustrative type contract, not a compiler conformance check.",
  "width": 730,
  "body": {
    "kind": "group",
    "title": "All Cvolo types",
    "width": 660,
    "children": [
      {
        "kind": "row",
        "children": [
          {
            "kind": "ellipse",
            "title": "NetworkData",
            "tone": "success",
            "style": { "fillOpacity": 0.07 },
            "children": [
              {
                "kind": "grid",
                "columns": 2,
                "gap": 10,
                "children": [
                  {
                    "kind": "node",
                    "title": "int",
                    "tone": "success",
                    "width": 110,
                    "style": { "fillOpacity": 0.14 }
                  },
                  {
                    "kind": "node",
                    "title": "Position",
                    "tone": "success",
                    "width": 110,
                    "style": { "fillOpacity": 0.14 }
                  },
                  {
                    "kind": "node",
                    "title": "Header",
                    "tone": "success",
                    "width": 110,
                    "style": { "fillOpacity": 0.14 }
                  },
                  {
                    "kind": "node",
                    "title": "PlayerDto",
                    "tone": "success",
                    "width": 110,
                    "style": { "fillOpacity": 0.14 }
                  }
                ]
              }
            ]
          },
          {
            "kind": "column",
            "children": [
              { "kind": "node", "title": "Texture", "text": "Resource", "tone": "error", "width": 140 },
              { "kind": "node", "title": "LargeData", "text": "Too large", "tone": "error", "width": 140 }
            ],
            "gap": 35
          }
        ],
        "gap": 22
      }
    ]
  }
}
```

### Ownership between threads

```diagram
{
  "title": "Ownership transfer across threads",
  "caption": "A resource transfer model, not shared access.",
  "width": 730,
  "body": {
    "kind": "row",
    "children": [
      {
        "kind": "group",
        "title": "Thread A",
        "tone": "read",
        "width": 270,
        "children": [
          {
            "kind": "node",
            "title": "Moved",
            "id": "moved",
            "width": 205,
            "style": { "dashed": true, "fillOpacity": 0.035 }
          },
          { "kind": "space", "height": 32 }
        ]
      },
      {
        "kind": "group",
        "title": "Thread B",
        "tone": "success",
        "width": 270,
        "children": [
          { "kind": "node", "title": "Texture", "id": "texture", "tone": "success", "width": 205 },
          { "kind": "text", "text": "New owner" }
        ]
      }
    ],
    "gap": 104
  },
  "edges": [
    {
      "from": "moved",
      "to": "texture",
      "fromSide": "right",
      "toSide": "left",
      "label": "Move",
      "tone": "success",
      "style": { "strokeWidth": 2.5 }
    }
  ]
}
```

### Diagnostic card

```diagram
{
  "title": "Future diagnostic example",
  "width": 730,
  "caption": "Diagnostic concept, not actual Cvolo output.",
  "body": {
    "kind": "group",
    "tone": "neutral",
    "width": 650,
    "style": { "fillOpacity": 0.08 },
    "children": [
      {
        "kind": "text",
        "title": "Packet payload must not exceed 1024 bytes",
        "style": { "textColor": "#ef4444", "fontSize": 17 }
      },
      {
        "kind": "node",
        "code": "main.cvl:42:9\nvar Packet<LargeData> packet;\n^^^^^^^^^^^^^^^^^^^^^",
        "width": 600,
        "style": { "fontSize": 14, "strokeOpacity": 0, "fillOpacity": 0.05 }
      },
      { "kind": "divider", "width": 600, "height": 12 },
      { "kind": "text", "text": "Actual payload size: 2048 bytes\nRequired maximum: 1024 bytes\nConstraint declared in Packet.cvl:6", "width": 600 }
    ]
  }
}
```

## Interactive format

`controls` declares up to six parameters: `tabs` shows clearly selected options, `select` is a drop-down list, and `slider` declares `min`, `max`, `step`, and `default`. Options have a `label` and a string or numeric `value`. `data` stores named values and calculations. Authors provide data rather than executable JavaScript.

| Expression | Purpose |
| --- | --- |
| `{"$var":"count"}` | Parameter value |
| `{"$ref":"bytes"}` | Named data value |
| `{"$switch":"type","cases":{...}}` | Select a value by parameter |
| `{"$op":"mul","args":[a,b]}` | add, sub, mul, div, min, max |
| `{"$format":"bytes","value":n}` | bytes, kib, mib, mb, percent, number |
| `{"$concat":[a,b]}` | Join strings |
| `{"$layout":[...],"pick":"segments"}` | Natural alignment; pick: segments, size, alignment, padding |

Each layout field has `name`, `size`, `alignment`, optional `tone` and `style`. Field order is preserved; internal and trailing padding are calculated automatically. Compare layouts with the same SVG units per byte (`scale`). This model does not run Cvolo or model special ABI, packing, or compiler optimization rules.

### Source example

````markdown
```diagram
{
  "title": "Array memory",
  "controls": [
    { "kind": "slider", "id": "count", "label": "Count",
      "min": 1, "max": 100, "step": 1, "default": 10 }
  ],
  "data": {
    "bytes": { "$op": "mul", "args": [{ "$var": "count" }, 4] }
  },
  "body": {
    "kind": "bar",
    "id": "array-usage",
    "title": { "$format": "bytes", "value": { "$ref": "bytes" } },
    "value": { "$var": "count" },
    "max": 100,
    "width": 360,
    "style": { "fill": "#3478CF", "fillOpacity": 0.9 }
  }
}
```
````

## New primitives

- `memory-layout`: segments with `name`, `bytes`, `tone`, `style`, and `padding`; segment width is proportional to byte count. `scale` sets SVG units per byte.
- `grid`: `columns` and `children` arranged in rows.
- `table`: `rows` (strings and numbers) and minimum column `widths`.
- `metric`: large `code` value and `title`.
- `bar`: numeric `value` and `max`, labelled by `title`.
- `divider`: horizontal line.
- `ellipse`: set container with children.

## Export

SVG downloads in the top-right “⋯” menu follow the selected parameters. Command-line usage:

```bash
npm run diagrams:export -- article.md ./images both all
npm run diagrams:export -- diagram.json ./images dark '{"count":10000}'
npm run diagrams:html -- article.md ./visuals.html en
```

`all` enumerates finite choices (up to 48 combinations) with default slider values. Parameter JSON is for a single diagram with matching controls. SVG captures one state; HTML embeds diagrams, styles, and interactive code for local use without Book or network requests.

## Limits

Text measurement is approximate; long labels may require extra width. Crossings between individual edges and labels are not fully optimized. Tables and grids share the general layout engine. Sliders do not execute code. A future field editor can reuse `computeMemoryLayout` in `model.ts`; editing fields is not part of the current format.

The title and “⋯” menu remain in the card header outside the scrolling graphic. On mobile viewports (up to 767 CSS pixels), diagrams retain their original size and scroll horizontally if needed; larger viewports fit the available width. The menu lets readers override the mode for each diagram. Standalone SVG exports retain their title.

Choose View source in the “⋯” menu to inspect the complete Markdown fence. Closing the viewer preserves the selected parameters. The independent engine lives in `packages/visuals`.
