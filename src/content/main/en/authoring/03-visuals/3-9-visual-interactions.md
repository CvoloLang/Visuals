# 3.9 Visual interactions

## Link to source code


```cvolo visual-id=entry lines
struct Entry
{
    byte Kind;
    int Value;
}
```

```diagram
{
  "title": "Inspect structure",
  "width": 640,
  "body": {
    "kind": "column",
    "gap": 18,
    "children": [
      {
        "kind": "memory-layout",
        "id": "memory",
        "segments": [
          {
            "id": "kind",
            "name": "Kind",
            "bytes": 1,
            "tone": "read",
            "link": "kind",
            "description": "Structure field",
            "inspector": {
              "source": {
                "block": "entry",
                "from": 3
              },
              "properties": [
                {
                  "label": "Type",
                  "value": "byte"
                },
                {
                  "label": "Offset",
                  "value": "0 B"
                },
                {
                  "label": "Size",
                  "value": "1 B"
                },
                {
                  "label": "Type and alignment",
                  "children": [
                    {
                      "label": "Alignment",
                      "value": "1 B"
                    }
                  ]
                }
              ]
            }
          },
          {
            "name": "Padding",
            "bytes": 3,
            "padding": true,
            "inspector": {
              "properties": [
                {
                  "label": "Offset",
                  "value": "1 B"
                },
                {
                  "label": "Size",
                  "value": "3 B"
                }
              ]
            }
          },
          {
            "id": "value",
            "name": "Value",
            "bytes": 4,
            "tone": "success",
            "link": "value",
            "description": "Structure field",
            "inspector": {
              "source": {
                "block": "entry",
                "from": 4
              },
              "properties": [
                {
                  "label": "Type",
                  "value": "int"
                },
                {
                  "label": "Offset",
                  "value": "4 B"
                },
                {
                  "label": "Size",
                  "value": "4 B"
                },
                {
                  "label": "Type and alignment",
                  "children": [
                    {
                      "label": "Alignment",
                      "value": "4 B"
                    }
                  ]
                }
              ]
            }
          }
        ]
      },
      {
        "kind": "legend",
        "items": [
          {
            "label": "Fields",
            "tone": "read"
          },
          {
            "label": "Padding",
            "tone": "neutral"
          }
        ]
      }
    ]
  }
}
```

The `inspector` property supports `properties`, `links` and `source`. Properties contain a `label`, scalar `value` and optional nested `children`. Links contain `label` and `href` (HTTP(S) or a local anchor). `source` identifies `block`, `from` and optional `to` (one-based line numbers after normalization). The Markdown fence declares `visual-id=entry`, unique within the article. Selecting a line selects the related element; selecting an element highlights the source lines. Hover and focus highlight temporarily. SVG contains no interaction handlers. In a standalone document without the corresponding Markdown block, source linking is unavailable, but inspection still works.

## Step playback

```diagram
{
  "title": "Step-by-step sorting",
  "width": 660,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Step",
      "playback": {
        "interval": 950
      },
      "options": [
        {
          "label": "State 1",
          "value": 0
        },
        {
          "label": "State 2",
          "value": 1
        },
        {
          "label": "State 3",
          "value": 2
        },
        {
          "label": "State 4",
          "value": 3
        },
        {
          "label": "State 5",
          "value": 4
        },
        {
          "label": "State 6",
          "value": 5
        }
      ],
      "default": 0
    }
  ],
  "motion": {
    "$switch": "step",
    "cases": {
      "0": [],
      "1": [
        {
          "kind": "swap",
          "from": "item-4",
          "to": "item-2"
        }
      ],
      "2": [
        {
          "kind": "swap",
          "from": "item-4",
          "to": "item-3"
        }
      ],
      "3": [
        {
          "kind": "swap",
          "from": "item-4",
          "to": "item-1"
        }
      ],
      "4": [
        {
          "kind": "swap",
          "from": "item-3",
          "to": "item-1"
        }
      ],
      "5": [
        {
          "kind": "swap",
          "from": "item-2",
          "to": "item-1"
        }
      ]
    }
  },
  "body": {
    "$switch": "step",
    "cases": {
      "0": {
        "kind": "row",
        "gap": 12,
        "align": "end",
        "style": { "padding": 80 },
        "children": [
          {
            "kind": "node",
            "id": "item-4",
            "title": "4",
            "width": 100,
            "height": 148,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-2",
            "title": "2",
            "width": 100,
            "height": 98,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-3",
            "title": "3",
            "width": 100,
            "height": 123,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-1",
            "title": "1",
            "width": 100,
            "height": 73,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          }
        ]
      },
      "1": {
        "kind": "row",
        "gap": 12,
        "align": "end",
        "style": { "padding": 80 },
        "children": [
          {
            "kind": "node",
            "id": "item-2",
            "title": "2",
            "width": 100,
            "height": 98,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-4",
            "title": "4",
            "width": 100,
            "height": 148,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-3",
            "title": "3",
            "width": 100,
            "height": 123,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-1",
            "title": "1",
            "width": 100,
            "height": 73,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          }
        ]
      },
      "2": {
        "kind": "row",
        "gap": 12,
        "align": "end",
        "style": { "padding": 80 },
        "children": [
          {
            "kind": "node",
            "id": "item-2",
            "title": "2",
            "width": 100,
            "height": 98,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-3",
            "title": "3",
            "width": 100,
            "height": 123,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-4",
            "title": "4",
            "width": 100,
            "height": 148,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-1",
            "title": "1",
            "width": 100,
            "height": 73,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          }
        ]
      },
      "3": {
        "kind": "row",
        "gap": 12,
        "align": "end",
        "style": { "padding": 80 },
        "children": [
          {
            "kind": "node",
            "id": "item-2",
            "title": "2",
            "width": 100,
            "height": 98,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-3",
            "title": "3",
            "width": 100,
            "height": 123,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-1",
            "title": "1",
            "width": 100,
            "height": 73,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-4",
            "title": "4",
            "width": 100,
            "height": 148,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          }
        ]
      },
      "4": {
        "kind": "row",
        "gap": 12,
        "align": "end",
        "style": { "padding": 80 },
        "children": [
          {
            "kind": "node",
            "id": "item-2",
            "title": "2",
            "width": 100,
            "height": 98,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-1",
            "title": "1",
            "width": 100,
            "height": 73,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-3",
            "title": "3",
            "width": 100,
            "height": 123,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-4",
            "title": "4",
            "width": 100,
            "height": 148,
            "tone": "owner",
            "style": {
              "fillOpacity": 0.15
            }
          }
        ]
      },
      "5": {
        "kind": "row",
        "gap": 12,
        "align": "end",
        "style": { "padding": 80 },
        "children": [
          {
            "kind": "node",
            "id": "item-1",
            "title": "1",
            "width": 100,
            "height": 73,
            "tone": "success",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-2",
            "title": "2",
            "width": 100,
            "height": 98,
            "tone": "success",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-3",
            "title": "3",
            "width": 100,
            "height": 123,
            "tone": "success",
            "style": {
              "fillOpacity": 0.15
            }
          },
          {
            "kind": "node",
            "id": "item-4",
            "title": "4",
            "width": 100,
            "height": 148,
            "tone": "success",
            "style": {
              "fillOpacity": 0.15
            }
          }
        ]
      }
    }
  },
  "caption": "An authored sequence of adjacent swaps, not program execution."
}
```

`steps.playback` accepts `true` (1000 ms) or an object with `interval` between 400 and 10000 ms. Playback never starts automatically, ends at the final step, and stops on manual navigation or when the control or page is hidden. Speed 0.5×, 1× or 2× is view-only; export retains the selected step. Compatible edge routes interpolate, while incompatible ones cross-fade. Motion respects the reduced-motion preference.

## Expand nested elements

```diagram
{
  "title": "Expand a tree",
  "width": 620,
  "controls": [
    {
      "kind": "toggle",
      "id": "expanded",
      "label": "Show nested expression",
      "default": true
    }
  ],
  "motion": {
    "$if": {
      "$var": "expanded"
    },
    "then": [
      {
        "kind": "reveal",
        "from": "multiply",
        "to": "b"
      },
      {
        "kind": "reveal",
        "from": "multiply",
        "to": "c"
      }
    ],
    "else": []
  },
  "body": {
    "kind": "tree",
    "levelGap": 64,
    "root": {
      "node": {
        "kind": "node",
        "id": "root",
        "title": "Add (+)",
        "width": 130,
        "tone": "owner"
      },
      "children": [
        {
          "node": {
            "kind": "node",
            "id": "a",
            "title": "Name: a",
            "width": 130,
            "tone": "read"
          }
        },
        {
          "$if": {
            "$var": "expanded"
          },
          "then": {
            "node": {
              "kind": "node",
              "id": "multiply",
              "title": "Multiply (*)",
              "width": 130,
              "tone": "owner"
            },
            "children": [
              {
                "node": {
                  "kind": "node",
                  "id": "b",
                  "title": "Name: b",
                  "width": 130,
                  "tone": "read"
                }
              },
              {
                "node": {
                  "kind": "node",
                  "id": "c",
                  "title": "Name: c",
                  "width": 130,
                  "tone": "read"
                }
              }
            ]
          },
          "else": {
            "node": {
              "kind": "node",
              "id": "multiply",
              "title": "Multiply (…)",
              "width": 130,
              "tone": "read"
            }
          }
        }
      ]
    }
  }
}
```

Nested visual elements expand through an ordinary `toggle` and `$if`. The state affects layout and export, while stable IDs preserve node identity. Nested inspector properties expand independently of the diagram.

## Semantic transitions

Ordinary movement by stable `id` does not explain the arrival of a new object with a different identifier. The optional `motion` array declares additional effects when entering a selected state. Use `$switch` and `$if` to select effects.

| Effect | `from` | `to` |
| --- | --- | --- |
| `move` | Node in the preceding state, absent in the new state | New node |
| `copy` | Node retained in both states | New node |
| `swap` | First exchanged node | Second exchanged node |
| `reveal` | Retained parent | New child node |
| `flow` | Start of an existing directed edge | End of that edge |

Both identifiers refer to elements, not arbitrary coordinates. Up to eight effects are allowed per state. An effect runs when its entry appears in `motion`, not on every redraw, and never on initial load. If the preceding nodes are missing (for example after skipping a step), the ordinary transition is used. `swap` uses separate lanes for unchanged-size nodes when room is available; add padding for tall blocks. `flow` travels along the routed edge after geometry settles by default (400 ms). Its optional `delay` is an integer between 0 and 400 milliseconds; use 0 for stationary message routes. To replay an effect, pass through a state without its entry.

Transfer, copy and reveal are visual explanations, not state operations. Define the actual states separately. SVG export contains only the final diagram; reduced motion disables effects.

### Ownership transfer

```diagram
{
  "title": "Ownership transfer",
  "width": 620,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Step",
      "options": [
        {
          "label": "Before move",
          "value": 0
        },
        {
          "label": "After move",
          "value": 1
        }
      ],
      "default": 0
    }
  ],
  "motion": {
    "$switch": "step",
    "cases": {
      "0": [
        {
          "kind": "move",
          "from": "destination",
          "to": "source"
        }
      ],
      "1": [
        {
          "kind": "move",
          "from": "source",
          "to": "destination"
        }
      ]
    }
  },
  "body": {
    "kind": "row",
    "gap": 64,
    "children": [
      {
        "kind": "group",
        "title": "Owner A",
        "width": 208,
        "children": [
          {
            "$switch": "step",
            "cases": {
              "0": {
                "kind": "node",
                "id": "source",
                "title": "Buffer",
                "width": 164,
                "height": 56,
                "tone": "owner"
              },
              "1": {
                "kind": "node",
                "title": "Moved",
                "width": 164,
                "height": 56,
                "moved": true
              }
            }
          }
        ]
      },
      {
        "kind": "group",
        "title": "Owner B",
        "width": 208,
        "children": [
          {
            "$switch": "step",
            "cases": {
              "0": {
                "kind": "node",
                "title": "Empty",
                "width": 164,
                "height": 56
              },
              "1": {
                "kind": "node",
                "id": "destination",
                "title": "Buffer",
                "width": 164,
                "height": 56,
                "tone": "success"
              }
            }
          }
        ]
      }
    ]
  },
  "caption": "Conceptual model: the object leaves its original owner. The final state is authored explicitly."
}
```

### Copy
```diagram
{
  "title": "Copy a value",
  "width": 620,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Step",
      "options": [
        {
          "label": "Before copy",
          "value": 0
        },
        {
          "label": "After copy",
          "value": 1
        }
      ],
      "default": 0
    }
  ],
  "motion": {
    "$switch": "step",
    "cases": {
      "0": [],
      "1": [
        {
          "kind": "copy",
          "from": "original",
          "to": "copy"
        }
      ]
    }
  },
  "body": {
    "kind": "row",
    "gap": 64,
    "children": [
      {
        "kind": "group",
        "title": "Source",
        "width": 208,
        "children": [
          {
            "kind": "node",
            "id": "original",
            "title": "42",
            "width": 164,
            "height": 56,
            "tone": "read"
          }
        ]
      },
      {
        "kind": "group",
        "title": "Destination",
        "width": 208,
        "children": [
          {
            "$switch": "step",
            "cases": {
              "0": {
                "kind": "node",
                "title": "Empty",
                "width": 164,
                "height": 56
              },
              "1": {
                "kind": "node",
                "id": "copy",
                "title": "42",
                "width": 164,
                "height": 56,
                "tone": "success"
              }
            }
          }
        ]
      }
    ]
  },
  "caption": "The original remains in place; the destination receives a separate value."
}
```

### Flow along connections
```diagram
{
  "title": "Data flow",
  "width": 620,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Step",
      "options": [
        {
          "label": "Ready",
          "value": 0
        },
        {
          "label": "Parse",
          "value": 1
        },
        {
          "label": "Analyze",
          "value": 2
        }
      ],
      "default": 0
    }
  ],
  "motion": {
    "$switch": "step",
    "cases": {
      "0": [],
      "1": [
        {
          "kind": "flow",
          "from": "source",
          "to": "parser"
        }
      ],
      "2": [
        {
          "kind": "flow",
          "from": "parser",
          "to": "analysis"
        }
      ]
    }
  },
  "body": {
    "kind": "column",
    "gap": 48,
    "children": [
      {
        "kind": "node",
        "id": "source",
        "title": "Source text",
        "width": 240,
        "height": 56,
        "tone": "read"
      },
      {
        "kind": "node",
        "id": "parser",
        "title": "Parser",
        "width": 240,
        "height": 56,
        "tone": "owner"
      },
      {
        "kind": "node",
        "id": "analysis",
        "title": "Analysis",
        "width": 240,
        "height": 56,
        "tone": "success"
      }
    ]
  },
  "edges": [
    {
      "from": "source",
      "to": "parser",
      "tone": "read",
      "fromSide": "bottom",
      "toSide": "top"
    },
    {
      "from": "parser",
      "to": "analysis",
      "tone": "success",
      "fromSide": "bottom",
      "toSide": "top"
    }
  ],
  "caption": "A pulse indicates the direction of an existing connection, not program execution."
}
```
