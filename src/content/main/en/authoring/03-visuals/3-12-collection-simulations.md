# 3.12 Collection simulations

These live models use the same bounded `list` state and declarative actions. They demonstrate logical collection behavior, not a particular runtime implementation or allocation strategy. All four models are independent. The six-item limit is chosen to keep the examples readable; the engine supports up to 128 scalar items per list.

## List

Add appends; Insert inserts at an index (including Count); Set at index replaces an existing value; RemoveAt deletes an existing item. Invalid indices disable the relevant action.

Click a cell to select it and load its current value into Value. Edit the value and press Set at index. Click the selected cell again to deselect it (index −1); indexed actions are disabled until a new selection. Enter and Space also work.

```diagram
{
  "title": "List",
  "width": 740,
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
      "min": -999,
      "max": 999,
      "default": 40
    },
    {
      "kind": "number",
      "id": "index",
      "label": "Index",
      "min": -1,
      "max": 5,
      "default": 1
    }
  ],
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
      ]
    }
  },
  "actions": [
    {
      "id": "add",
      "label": "Add",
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
      "id": "insert",
      "label": "Insert",
      "enabledWhen": {
        "$op": "and",
        "args": [
          {
            "$op": "gte",
            "args": [
              {
                "$var": "index"
              },
              0
            ]
          },
          {
            "$op": "and",
            "args": [
              {
                "$op": "lt",
                "args": [
                  {
                    "$ref": "count"
                  },
                  6
                ]
              },
              {
                "$op": "lte",
                "args": [
                  {
                    "$var": "index"
                  },
                  {
                    "$ref": "count"
                  }
                ]
              }
            ]
          }
        ]
      },
      "updates": [
        {
          "target": "items",
          "op": "append",
          "value": {
            "$var": "value"
          }
        },
        {
          "target": "items",
          "op": "set",
          "value": {
            "$map": {
              "$var": "items"
            },
            "as": "entry",
            "index": "position",
            "template": {
              "$if": {
                "$op": "lt",
                "args": [
                  {
                    "$var": "position"
                  },
                  {
                    "$var": "index"
                  }
                ]
              },
              "then": {
                "$var": "entry"
              },
              "else": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    {
                      "$var": "index"
                    }
                  ]
                },
                "then": {
                  "$var": "value"
                },
                "else": {
                  "$op": "at",
                  "args": [
                    {
                      "$var": "items"
                    },
                    {
                      "$op": "sub",
                      "args": [
                        {
                          "$var": "position"
                        },
                        1
                      ]
                    }
                  ]
                }
              }
            }
          }
        }
      ]
    },
    {
      "id": "replace",
      "label": "Set at index",
      "enabledWhen": {
        "$op": "and",
        "args": [
          {
            "$op": "gte",
            "args": [
              {
                "$var": "index"
              },
              0
            ]
          },
          {
            "$op": "lt",
            "args": [
              {
                "$var": "index"
              },
              {
                "$ref": "count"
              }
            ]
          }
        ]
      },
      "updates": [
        {
          "target": "items",
          "op": "set",
          "value": {
            "$map": {
              "$var": "items"
            },
            "as": "entry",
            "index": "position",
            "template": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$var": "position"
                  },
                  {
                    "$var": "index"
                  }
                ]
              },
              "then": {
                "$var": "value"
              },
              "else": {
                "$var": "entry"
              }
            }
          }
        }
      ]
    },
    {
      "id": "remove",
      "label": "RemoveAt",
      "enabledWhen": {
        "$op": "and",
        "args": [
          {
            "$op": "gte",
            "args": [
              {
                "$var": "index"
              },
              0
            ]
          },
          {
            "$op": "lt",
            "args": [
              {
                "$var": "index"
              },
              {
                "$ref": "count"
              }
            ]
          }
        ]
      },
      "updates": [
        {
          "target": "items",
          "op": "remove",
          "index": {
            "$var": "index"
          }
        }
      ]
    },
    {
      "id": "clear",
      "label": "Clear",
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
          "op": "set",
          "value": []
        },
        {
          "target": "index",
          "op": "set",
          "value": -1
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
        },
        {
          "target": "index",
          "op": "reset"
        }
      ]
    },
    {
      "id": "select-0",
      "label": "Select cell 0",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          0,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                0
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                0
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                0
              ]
            },
            "then": -1,
            "else": 0
          }
        }
      ]
    },
    {
      "id": "select-1",
      "label": "Select cell 1",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          1,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                1
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                1
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                1
              ]
            },
            "then": -1,
            "else": 1
          }
        }
      ]
    },
    {
      "id": "select-2",
      "label": "Select cell 2",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          2,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                2
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                2
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                2
              ]
            },
            "then": -1,
            "else": 2
          }
        }
      ]
    },
    {
      "id": "select-3",
      "label": "Select cell 3",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          3,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                3
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                3
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                3
              ]
            },
            "then": -1,
            "else": 3
          }
        }
      ]
    },
    {
      "id": "select-4",
      "label": "Select cell 4",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          4,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                4
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                4
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                4
              ]
            },
            "then": -1,
            "else": 4
          }
        }
      ]
    },
    {
      "id": "select-5",
      "label": "Select cell 5",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          5,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                5
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                5
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                5
              ]
            },
            "then": -1,
            "else": 5
          }
        }
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 14,
    "children": [
      {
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
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Limit",
            "code": "6",
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "At index",
            "code": {
              "$if": {
                "$op": "and",
                "args": [
                  {
                    "$op": "gte",
                    "args": [
                      {
                        "$var": "index"
                      },
                      0
                    ]
                  },
                  {
                    "$op": "lt",
                    "args": [
                      {
                        "$var": "index"
                      },
                      {
                        "$ref": "count"
                      }
                    ]
                  }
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
                      "$var": "index"
                    }
                  ]
                }
              },
              "else": "—"
            },
            "width": 145
          }
        ]
      },
      {
        "kind": "text",
        "text": "Indexed elements"
      },
      {
        "kind": "row",
        "gap": 6,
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
                  "slot-",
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
                "$concat": [
                  "[",
                  {
                    "$var": "position"
                  },
                  "]"
                ]
              },
              "width": 88,
              "tone": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    {
                      "$var": "index"
                    }
                  ]
                },
                "then": "owner",
                "else": "read"
              },
              "action": {
                "$concat": [
                  "select-",
                  {
                    "$var": "position"
                  }
                ]
              },
              "pressed": {
                "$op": "eq",
                "args": [
                  {
                    "$var": "position"
                  },
                  {
                    "$var": "index"
                  }
                ]
              }
            }
          },
          "else": [
            {
              "kind": "node",
              "title": "Empty collection",
              "width": 250
            }
          ]
        }
      }
    ]
  },
  "caption": "Integer values; six slots for this example. The limit is not an implementation capacity."
}
```

## Stack (LIFO)

Push appends; Pop removes the last item. The Top metric is a non-destructive peek.

```diagram
{
  "title": "Stack (LIFO)",
  "width": 740,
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
      "min": -999,
      "max": 999,
      "default": 40
    }
  ],
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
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
      "id": "clear",
      "label": "Clear",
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
          "op": "set",
          "value": []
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
    "gap": 14,
    "children": [
      {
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
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Limit",
            "code": "6",
            "width": 145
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
                      "$op": "sub",
                      "args": [
                        {
                          "$ref": "count"
                        },
                        1
                      ]
                    }
                  ]
                }
              },
              "else": "—"
            },
            "width": 145
          }
        ]
      },
      {
        "kind": "text",
        "text": "Bottom → top"
      },
      {
        "kind": "row",
        "gap": 6,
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
                  "slot-",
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
                "$concat": [
                  "[",
                  {
                    "$var": "position"
                  },
                  "]"
                ]
              },
              "width": 88,
              "tone": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    {
                      "$op": "sub",
                      "args": [
                        {
                          "$ref": "count"
                        },
                        1
                      ]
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
              "title": "Empty collection",
              "width": 250
            }
          ]
        }
      }
    ]
  },
  "caption": "Integer values; six slots for this example. The limit is not an implementation capacity."
}
```

## Queue (FIFO)

Enqueue appends; Dequeue removes the first item. Front shows the next item to remove.

```diagram
{
  "title": "Queue (FIFO)",
  "width": 740,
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
      "min": -999,
      "max": 999,
      "default": 40
    },
    {
      "kind": "number",
      "id": "head",
      "label": "Head identity",
      "min": 0,
      "max": 999999,
      "default": 0,
      "visibleWhen": false
    }
  ],
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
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
          "target": "items",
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
          "target": "items",
          "op": "remove",
          "index": 0
        },
        {
          "target": "head",
          "op": "set",
          "value": {
            "$op": "mod",
            "args": [
              {
                "$op": "add",
                "args": [
                  {
                    "$var": "head"
                  },
                  1
                ]
              },
              1000000
            ]
          }
        }
      ]
    },
    {
      "id": "clear",
      "label": "Clear",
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
          "target": "head",
          "op": "set",
          "value": {
            "$op": "mod",
            "args": [
              {
                "$op": "add",
                "args": [
                  {
                    "$var": "head"
                  },
                  {
                    "$ref": "count"
                  }
                ]
              },
              1000000
            ]
          }
        },
        {
          "target": "items",
          "op": "set",
          "value": []
        }
      ]
    },
    {
      "id": "reset",
      "label": "Reset",
      "updates": [
        {
          "target": "head",
          "op": "set",
          "value": {
            "$op": "mod",
            "args": [
              {
                "$op": "add",
                "args": [
                  {
                    "$var": "head"
                  },
                  {
                    "$ref": "count"
                  }
                ]
              },
              1000000
            ]
          }
        },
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
    "gap": 14,
    "children": [
      {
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
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Limit",
            "code": "6",
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Front",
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
                    0
                  ]
                }
              },
              "else": "—"
            },
            "width": 145
          }
        ]
      },
      {
        "kind": "text",
        "text": "Front → back"
      },
      {
        "kind": "row",
        "gap": 6,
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
                  "queue-",
                  {
                    "$op": "mod",
                    "args": [
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$var": "head"
                          },
                          {
                            "$var": "position"
                          }
                        ]
                      },
                      1000000
                    ]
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
                "$concat": [
                  "[",
                  {
                    "$var": "position"
                  },
                  "]"
                ]
              },
              "width": 88,
              "tone": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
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
              "title": "Empty collection",
              "width": 250
            }
          ]
        }
      }
    ]
  },
  "caption": "Integer values; six slots for this example. The limit is not an implementation capacity."
}
```

## Deque

Both ends accept insertion and removal. Front and Back show their current values.

```diagram
{
  "title": "Deque",
  "width": 740,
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
      "min": -999,
      "max": 999,
      "default": 40
    }
  ],
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
      ]
    }
  },
  "actions": [
    {
      "id": "pushFront",
      "label": "PushFront",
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
        },
        {
          "target": "items",
          "op": "set",
          "value": {
            "$map": {
              "$var": "items"
            },
            "as": "entry",
            "index": "position",
            "template": {
              "$if": {
                "$op": "lt",
                "args": [
                  {
                    "$var": "position"
                  },
                  0
                ]
              },
              "then": {
                "$var": "entry"
              },
              "else": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    0
                  ]
                },
                "then": {
                  "$var": "value"
                },
                "else": {
                  "$op": "at",
                  "args": [
                    {
                      "$var": "items"
                    },
                    {
                      "$op": "sub",
                      "args": [
                        {
                          "$var": "position"
                        },
                        1
                      ]
                    }
                  ]
                }
              }
            }
          }
        }
      ]
    },
    {
      "id": "pushBack",
      "label": "PushBack",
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
      "id": "popFront",
      "label": "PopFront",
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
          "op": "remove",
          "index": 0
        }
      ]
    },
    {
      "id": "popBack",
      "label": "PopBack",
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
      "id": "clear",
      "label": "Clear",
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
          "op": "set",
          "value": []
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
    "gap": 14,
    "children": [
      {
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
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Limit",
            "code": "6",
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Front",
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
                    0
                  ]
                }
              },
              "else": "—"
            },
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-4",
            "title": "Back",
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
                      "$op": "sub",
                      "args": [
                        {
                          "$ref": "count"
                        },
                        1
                      ]
                    }
                  ]
                }
              },
              "else": "—"
            },
            "width": 145
          }
        ]
      },
      {
        "kind": "text",
        "text": "Front → back"
      },
      {
        "kind": "row",
        "gap": 6,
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
                  "slot-",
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
                "$concat": [
                  "[",
                  {
                    "$var": "position"
                  },
                  "]"
                ]
              },
              "width": 88,
              "tone": {
                "$if": {
                  "$op": "or",
                  "args": [
                    {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "position"
                        },
                        0
                      ]
                    },
                    {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "position"
                        },
                        {
                          "$op": "sub",
                          "args": [
                            {
                              "$ref": "count"
                            },
                            1
                          ]
                        }
                      ]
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
              "title": "Empty collection",
              "width": 250
            }
          ]
        }
      }
    ]
  },
  "caption": "Integer values; six slots for this example. The limit is not an implementation capacity."
}
```

## Object identity

The FIFO example above preserves item identity via a head counter; the following explicit states illustrate transfers between separate regions. To demonstrate actual movement, author states with stable request identifiers even when their values are equal.

```diagram
{
  "title": "FIFO: request identity",
  "width": 680,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Step",
      "options": [
        {
          "label": "Queued",
          "value": 0
        },
        {
          "label": "First request processed",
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
          "from": "processed-a",
          "to": "request-a"
        }
      ],
      "1": [
        {
          "kind": "move",
          "from": "request-a",
          "to": "processed-a"
        }
      ]
    }
  },
  "body": {
    "kind": "column",
    "gap": 34,
    "children": [
      {
        "kind": "group",
        "title": "Queue · front on the left",
        "width": 580,
        "children": [
          {
            "kind": "row",
            "gap": 10,
            "children": {
              "$switch": "step",
              "cases": {
                "0": [
                  {
                    "kind": "node",
                    "id": "request-a",
                    "title": "A: 7",
                    "width": 114,
                    "height": 52,
                    "tone": "read"
                  },
                  {
                    "kind": "node",
                    "id": "request-b",
                    "title": "B: 7",
                    "width": 114,
                    "height": 52,
                    "tone": "read"
                  },
                  {
                    "kind": "node",
                    "id": "request-c",
                    "title": "C: 9",
                    "width": 114,
                    "height": 52,
                    "tone": "read"
                  }
                ],
                "1": [
                  {
                    "kind": "node",
                    "id": "request-b",
                    "title": "B: 7",
                    "width": 114,
                    "height": 52,
                    "tone": "read"
                  },
                  {
                    "kind": "node",
                    "id": "request-c",
                    "title": "C: 9",
                    "width": 114,
                    "height": 52,
                    "tone": "read"
                  },
                  {
                    "kind": "space",
                    "width": 114,
                    "height": 52
                  }
                ]
              }
            }
          }
        ]
      },
      {
        "kind": "group",
        "title": "Processed",
        "width": 580,
        "children": [
          {
            "$switch": "step",
            "cases": {
              "0": {
                "kind": "node",
                "title": "No requests",
                "width": 114,
                "height": 52
              },
              "1": {
                "kind": "node",
                "id": "processed-a",
                "title": "A: 7",
                "width": 114,
                "height": 52,
                "tone": "success"
              }
            }
          }
        ]
      }
    ]
  },
  "caption": "A and B carry the same value 7 but have different identities. A leaves; B and C retain their IDs."
}
```

## How it works

All actions are composed from `append`, `remove`, `set` and `reset`. Indexed replacement uses `$map` and `$if`. Insertion appends once, then maps the resulting list into the new order; the two operations are atomic. The list and deque index-based IDs describe slots. FIFO uses a hidden head counter so retained items keep their identities even when values are equal. These models do not claim to implement Cvolo standard library types, complexity guarantees, capacity growth, or a physical ring buffer.
