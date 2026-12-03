# 3.7 State and actions

Controls, editors and buttons use the same state model. Author data is never executed as JavaScript. Expressions are deterministic and every update is validated against its control declaration.

## Stack and shared state


```diagram
{
  "title": "Stack operations",
  "caption": "Elements run from the bottom to the top of the stack. This example has a capacity of six.",
  "width": 700,
  "controls": [
    {
      "kind": "list",
      "id": "items",
      "label": "Items",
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
      "min": -9999,
      "max": 9999,
      "step": 1,
      "default": 40
    }
  ],
  "shared": {
    "scope": "stack-example",
    "controls": [
      "items"
    ]
  },
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
      ]
    },
    "topIndex": {
      "$op": "sub",
      "args": [
        {
          "$ref": "count"
        },
        1
      ]
    }
  },
  "actions": [
    {
      "id": "push",
      "label": "Push",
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
          "target": "items",
          "op": "append",
          "value": {
            "$var": "value"
          }
        }
      ]
    },
    {
      "id": "pop",
      "label": "Pop",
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
          "target": "items",
          "op": "remove"
        }
      ]
    },
    {
      "id": "reset",
      "label": "Reset",
      "updates": [
        {
          "target": "items",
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
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Bottom → top"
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
              "$var": "items"
            },
            "as": "entry",
            "index": "position",
            "template": {
              "kind": "node",
              "id": {
                "$concat": [
                  "stack-",
                  {
                    "$var": "position"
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
                      "$var": "position"
                    },
                    {
                      "$ref": "topIndex"
                    }
                  ]
                },
                "then": "Top",
                "else": {
                  "$concat": [
                    "[",
                    {
                      "$var": "position"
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
                      "$var": "position"
                    },
                    {
                      "$ref": "topIndex"
                    }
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
              "title": "Empty stack",
              "width": 240
            }
          ]
        }
      }
    ]
  }
}
```

The next figure uses the same stack state. Changes in the first figure update both views; the `value` input remains local.

```diagram
{
  "title": "Stack summary",
  "width": 700,
  "controls": [
    {
      "kind": "list",
      "id": "items",
      "label": "Items",
      "itemType": "number",
      "maxLength": 6,
      "default": [
        10,
        20,
        30
      ]
    }
  ],
  "shared": {
    "scope": "stack-example",
    "controls": [
      "items"
    ]
  },
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
      ]
    },
    "topIndex": {
      "$op": "sub",
      "args": [
        {
          "$ref": "count"
        },
        1
      ]
    }
  },
  "body": {
    "kind": "row",
    "gap": 12,
    "children": [
      {
        "kind": "metric",
        "id": "metric-1",
        "title": "Count",
        "code": {
          "$format": "number",
          "value": {
            "$ref": "count"
          }
        },
        "width": 170,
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
            "$op": "sum",
            "args": [
              {
                "$var": "items"
              }
            ]
          }
        },
        "width": 170,
        "style": {
          "valueSize": 23
        }
      },
      {
        "kind": "metric",
        "id": "metric-3",
        "title": "Top",
        "code": {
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
            "$format": "number",
            "value": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                {
                  "$ref": "topIndex"
                }
              ]
            }
          },
          "else": "—"
        },
        "width": 170,
        "style": {
          "valueSize": 23
        }
      }
    ]
  }
}
```

`list` is a hidden variable holding homogeneous scalar items (`number`, `string` or `boolean`). `maxLength` specifies a capacity between 1 and 128; empty lists are valid. The `number`, `text` and `toggle` controls edit numeric, string and boolean values. Numeric input is committed when editing is finished.

Declare buttons in `actions`. Each button has an `id`, `label`, optional boolean `enabledWhen` expression and `updates` (1–8 operations). Updates run in order: `set`, `increment` (defaults to +1), `toggle`, `append`, `remove` (last item by default, or an explicit `index`), `reset`. An invalid update rejects the entire action. Actions support scalar controls and `list`; specialized editors manage their own state for now.

`shared.scope` names a scope within an article or standalone HTML page. `shared.controls` lists shared IDs. Matching shared controls must have identical types, defaults and constraints; labels may differ. Other values remain local. Shared state does not persist when navigating to another article. A standalone SVG exports only its own current view.

## Expressions and bitwise operations

```diagram
{
  "title": "Bitwise operations",
  "caption": "Operands and result are unsigned 8-bit values.",
  "width": 740,
  "controls": [
    {
      "kind": "bits",
      "id": "a",
      "label": "A",
      "count": 8,
      "default": 182
    },
    {
      "kind": "bits",
      "id": "b",
      "label": "B",
      "count": 8,
      "default": 108
    },
    {
      "kind": "tabs",
      "id": "operation",
      "label": "Operation",
      "options": [
        {
          "label": "AND",
          "value": "AND"
        },
        {
          "label": "OR",
          "value": "OR"
        },
        {
          "label": "XOR",
          "value": "XOR"
        }
      ],
      "default": "AND"
    }
  ],
  "data": {
    "result": {
      "$switch": "operation",
      "cases": {
        "AND": {
          "$op": "bitAnd",
          "args": [
            {
              "$var": "a"
            },
            {
              "$var": "b"
            },
            8
          ]
        },
        "OR": {
          "$op": "bitOr",
          "args": [
            {
              "$var": "a"
            },
            {
              "$var": "b"
            },
            8
          ]
        },
        "XOR": {
          "$op": "bitXor",
          "args": [
            {
              "$var": "a"
            },
            {
              "$var": "b"
            },
            8
          ]
        }
      }
    }
  },
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "A",
            "code": {
              "$format": "number",
              "value": {
                "$var": "a"
              }
            },
            "width": 170,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "B",
            "code": {
              "$format": "number",
              "value": {
                "$var": "b"
              }
            },
            "width": 170,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Result",
            "code": {
              "$format": "number",
              "value": {
                "$ref": "result"
              }
            },
            "width": 170,
            "style": {
              "valueSize": 23
            }
          }
        ]
      },
      {
        "kind": "row",
        "gap": 4,
        "children": {
          "$map": [
            7,
            6,
            5,
            4,
            3,
            2,
            1,
            0
          ],
          "as": "bit",
          "template": {
            "kind": "node",
            "id": {
              "$concat": [
                "result-",
                {
                  "$var": "bit"
                }
              ]
            },
            "width": 68,
            "title": {
              "$format": "number",
              "value": {
                "$op": "bitAnd",
                "args": [
                  {
                    "$op": "shiftRight",
                    "args": [
                      {
                        "$ref": "result"
                      },
                      {
                        "$var": "bit"
                      },
                      8
                    ]
                  },
                  1,
                  8
                ]
              }
            },
            "text": {
              "$format": "number",
              "value": {
                "$var": "bit"
              }
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "bitAnd",
                    "args": [
                      {
                        "$op": "shiftRight",
                        "args": [
                          {
                            "$ref": "result"
                          },
                          {
                            "$var": "bit"
                          },
                          8
                        ]
                      },
                      1,
                      8
                    ]
                  },
                  1
                ]
              },
              "then": "success",
              "else": "neutral"
            }
          }
        }
      }
    ]
  }
}
```

`$op` supports `add`, `sub`, `mul`, `div`, `mod`, `min`, `max`, comparisons `eq`, `ne`, `lt`, `lte`, `gt`, `gte`, boolean operations `and`, `or`, `not`, and `length`, `at`, `slice`, `sum`. Comparisons do not coerce types. `at` and `slice` validate bounds; the end of a slice is exclusive.

Bit operations `bitAnd`, `bitOr`, `bitXor`, `bitNot`, `shiftLeft`, `shiftRight` have an explicit width of 1–32 bits as the final argument. Operands are unsigned and shifts are logical. Boolean `and` and `or` validate both operands; use `$if` for lazy branching.

`$map` takes an array of at most 128 items, an `as` name, an optional `index` name, and a `template`. Local variables are available through `$var`; shadowing is rejected. This is bounded element generation, not a scripting language.

## Conditional view

```diagram
{
  "title": "Conditional view",
  "controls": [
    {
      "kind": "text",
      "id": "name",
      "label": "Name",
      "maxLength": 24,
      "default": "Entry"
    },
    {
      "kind": "toggle",
      "id": "details",
      "label": "Show details",
      "default": true
    }
  ],
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "node",
        "title": {
          "$concat": [
            "Type: ",
            {
              "$var": "name"
            }
          ]
        },
        "tone": "owner"
      },
      {
        "$if": {
          "$var": "details"
        },
        "then": {
          "kind": "node",
          "id": "details",
          "text": "Additional details",
          "tone": "read"
        },
        "else": {
          "kind": "space",
          "height": 8
        }
      }
    ]
  }
}
```

`$if` takes a boolean expression and `then` / `else` branches; only the selected branch is evaluated. The `all` export enumerates finite `tabs`, `select`, `steps`, `toggle` choices, not button histories or arbitrary lists. Use JSON state overrides or the Book SVG menu for a specific state.
