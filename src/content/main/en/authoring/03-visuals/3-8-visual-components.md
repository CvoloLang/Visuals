# 3.8 Visual components

These components complement the existing primitives rather than replacing them. The queue uses an ordinary list and declarative actions; the tree generates links between nodes automatically.

## Queue

```diagram
{
  "title": "FIFO queue",
  "width": 730,
  "controls": [
    {
      "kind": "list",
      "id": "queue",
      "label": "Queue",
      "itemType": "number",
      "maxLength": 6,
      "default": [
        10,
        20,
        30
      ]
    },
    {
      "kind": "number",
      "id": "value",
      "label": "Value",
      "min": -100,
      "max": 100,
      "default": 40
    }
  ],
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "queue"
        }
      ]
    }
  },
  "actions": [
    {
      "id": "enqueue",
      "label": "Enqueue",
      "enabledWhen": {
        "$op": "lt",
        "args": [
          {
            "$ref": "count"
          },
          6
        ]
      },
      "updates": [
        {
          "target": "queue",
          "op": "append",
          "value": {
            "$var": "value"
          }
        }
      ]
    },
    {
      "id": "dequeue",
      "label": "Dequeue",
      "enabledWhen": {
        "$op": "gt",
        "args": [
          {
            "$ref": "count"
          },
          0
        ]
      },
      "updates": [
        {
          "target": "queue",
          "op": "remove",
          "index": 0
        }
      ]
    },
    {
      "id": "reset",
      "label": "Reset",
      "updates": [
        {
          "target": "queue",
          "op": "reset"
        },
        {
          "target": "value",
          "op": "reset"
        }
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 16,
    "children": [
      {
        "kind": "text",
        "text": "Front → back"
      },
      {
        "kind": "row",
        "gap": 5,
        "children": {
          "$if": {
            "$op": "gt",
            "args": [
              {
                "$ref": "count"
              },
              0
            ]
          },
          "then": {
            "$map": {
              "$var": "queue"
            },
            "as": "entry",
            "index": "index",
            "template": {
              "kind": "node",
              "id": {
                "$concat": [
                  "item-",
                  {
                    "$var": "index"
                  }
                ]
              },
              "title": {
                "$format": "number",
                "value": {
                  "$var": "entry"
                }
              },
              "text": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "index"
                    },
                    0
                  ]
                },
                "then": "Front",
                "else": {
                  "$concat": [
                    "[",
                    {
                      "$var": "index"
                    },
                    "]"
                  ]
                }
              },
              "width": 92,
              "tone": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "index"
                    },
                    0
                  ]
                },
                "then": "owner",
                "else": "read"
              }
            }
          },
          "else": [
            {
              "kind": "node",
              "title": "Empty queue",
              "width": 250
            }
          ]
        }
      },
      {
        "kind": "legend",
        "columns": 2,
        "items": [
          {
            "label": "Front item",
            "tone": "owner"
          },
          {
            "label": "Waiting items",
            "tone": "read"
          }
        ]
      }
    ]
  }
}
```

## Dependent controls and constraints

`visibleWhen` and `enabledWhen` are optional boolean expressions on any control. Hidden or disabled controls retain their values but do not accept user input. Explicit actions may still update them. In shared state the conditions belong to the individual view, not the shared value. The numeric control uses `min`, `max`, `step` and stepper buttons.

```diagram
{
  "title": "Constraint evaluation",
  "width": 700,
  "controls": [
    {
      "kind": "toggle",
      "id": "advanced",
      "label": "Advanced parameters",
      "default": false
    },
    {
      "kind": "toggle",
      "id": "custom",
      "label": "Edit limit",
      "default": true,
      "visibleWhen": {
        "$var": "advanced"
      }
    },
    {
      "kind": "number",
      "id": "size",
      "label": "Size",
      "min": 1,
      "max": 64,
      "default": 16
    },
    {
      "kind": "number",
      "id": "limit",
      "label": "Limit",
      "min": 1,
      "max": 64,
      "default": 32,
      "visibleWhen": {
        "$var": "advanced"
      },
      "enabledWhen": {
        "$var": "custom"
      }
    }
  ],
  "data": {
    "effectiveLimit": {
      "$if": {
        "$var": "advanced"
      },
      "then": {
        "$var": "limit"
      },
      "else": 32
    },
    "valid": {
      "$op": "lte",
      "args": [
        {
          "$var": "size"
        },
        {
          "$ref": "effectiveLimit"
        }
      ]
    }
  },
  "body": {
    "kind": "column",
    "gap": 16,
    "children": [
      {
        "kind": "code",
        "language": "cvolo",
        "code": "// Illustrative size constraint\nsize <= limit",
        "highlightLines": [
          2
        ],
        "width": 420
      },
      {
        "kind": "row",
        "gap": 10,
        "children": [
          {
            "kind": "icon",
            "icon": {
              "$if": {
                "$ref": "valid"
              },
              "then": "check",
              "else": "cross"
            },
            "tone": {
              "$if": {
                "$ref": "valid"
              },
              "then": "success",
              "else": "error"
            },
            "width": 42,
            "height": 42
          },
          {
            "kind": "node",
            "title": {
              "$if": {
                "$ref": "valid"
              },
              "then": "Constraint satisfied",
              "else": "Constraint violated"
            },
            "text": {
              "$concat": [
                {
                  "$var": "size"
                },
                " / ",
                {
                  "$ref": "effectiveLimit"
                }
              ]
            },
            "tone": {
              "$if": {
                "$ref": "valid"
              },
              "then": "success",
              "else": "error"
            },
            "width": 360
          }
        ]
      },
      {
        "kind": "legend",
        "items": [
          {
            "label": "Valid",
            "icon": "check",
            "tone": "success"
          },
          {
            "label": "Invalid",
            "icon": "cross",
            "tone": "error"
          }
        ]
      }
    ]
  }
}
```

`icon` accepts a fixed name: `check`, `cross`, `warning`, `info`, `lock`, `unlock`, `box`, `square`, `circle`, `arrow-right`. Use the ordinary `tone`, `width`, `height`, `style.color` properties. Arbitrary SVG is not accepted. `legend` takes `items` (1–12), each with `label` and optional `tone`, hex `color` and `icon`. `columns` is 1–4, and `gap` separates columns.

## Code and trees

```diagram
{
  "title": "Abstract syntax tree",
  "width": 760,
  "caption": "Author-defined expression tree, not a compiler result.",
  "controls": [
    {
      "kind": "tabs",
      "id": "expression",
      "label": "Expression",
      "options": [
        {
          "label": "a + b * c",
          "value": "multiply"
        },
        {
          "label": "(a + b) * c",
          "value": "group"
        }
      ],
      "default": "multiply"
    }
  ],
  "body": {
    "kind": "column",
    "gap": 16,
    "children": [
      {
        "$switch": "expression",
        "cases": {
          "multiply": {
            "kind": "code",
            "id": "source",
            "language": "cvolo",
            "code": "a + b * c",
            "width": 520
          },
          "group": {
            "kind": "code",
            "id": "source",
            "language": "cvolo",
            "code": "(a + b) * c",
            "width": 520
          }
        }
      },
      {
        "kind": "tree",
        "levelGap": 64,
        "siblingGap": 18,
        "root": {
          "$switch": "expression",
          "cases": {
            "multiply": {
              "node": {
                "kind": "node",
                "id": "add",
                "title": "Add (+)",
                "tone": "owner",
                "width": 125
              },
              "children": [
                {
                  "node": {
                    "kind": "node",
                    "id": "a",
                    "title": "Name: a",
                    "tone": "read",
                    "width": 125
                  }
                },
                {
                  "node": {
                    "kind": "node",
                    "id": "multiply",
                    "title": "Multiply (*)",
                    "tone": "owner",
                    "width": 125
                  },
                  "children": [
                    {
                      "node": {
                        "kind": "node",
                        "id": "b",
                        "title": "Name: b",
                        "tone": "read",
                        "width": 125
                      }
                    },
                    {
                      "node": {
                        "kind": "node",
                        "id": "c",
                        "title": "Name: c",
                        "tone": "read",
                        "width": 125
                      }
                    }
                  ]
                }
              ]
            },
            "group": {
              "node": {
                "kind": "node",
                "id": "multiply",
                "title": "Multiply (*)",
                "tone": "owner",
                "width": 125
              },
              "children": [
                {
                  "node": {
                    "kind": "node",
                    "id": "add",
                    "title": "Add (+)",
                    "tone": "owner",
                    "width": 125
                  },
                  "children": [
                    {
                      "node": {
                        "kind": "node",
                        "id": "a",
                        "title": "Name: a",
                        "tone": "read",
                        "width": 125
                      }
                    },
                    {
                      "node": {
                        "kind": "node",
                        "id": "b",
                        "title": "Name: b",
                        "tone": "read",
                        "width": 125
                      }
                    }
                  ]
                },
                {
                  "node": {
                    "kind": "node",
                    "id": "c",
                    "title": "Name: c",
                    "tone": "read",
                    "width": 125
                  }
                }
              ]
            }
          }
        }
      },
      {
        "kind": "legend",
        "items": [
          {
            "label": "Operator",
            "tone": "owner"
          },
          {
            "label": "Name",
            "tone": "read"
          }
        ]
      }
    ]
  }
}
```

`code` is a visual primitive: `code` holds text, `language` identifies the language, `lineNumbers` defaults to true, and `highlightLines` contains one-based line numbers. Tabs render as four spaces. Book and CLI share the Shiki adapter for literal blocks; dynamically computed code uses plain monospace text. Generated tokens are not included in the authored Markdown.

`tree` accepts a `root` branch containing a `node` (an ordinary node with a required `id`) and optional `children` (nested branches). `levelGap` and `siblingGap` set spacing. Trees are limited to 18 nodes and five levels; the usual SVG limits also apply. Edges are generated automatically and extra `edges` can be declared normally. Nodes retain their IDs between states. This is a tree layout, not a general graph editor.
