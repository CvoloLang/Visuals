# 3.14 Buffers, hash tables and algorithm traces

These examples use ordinary layout primitives, expressions and actions. The ring buffer and hash table execute bounded state operations; the call stack and BFS are explicit educational traces. None claims to implement the Cvolo standard library or compiler.

## Ring buffer

Try Enqueue until the buffer is full, then Dequeue and Enqueue again. Physical positions never move; only Head, Tail and slot contents change. Values are restricted to 0–99 so −1 can represent an empty slot internally.

```diagram
{
  "title": "Ring buffer · fixed capacity",
  "width": 680,
  "controls": [
    {
      "kind": "number",
      "id": "value",
      "label": "Value",
      "min": 0,
      "max": 99,
      "default": 40
    },
    {
      "kind": "list",
      "id": "slots",
      "label": "Slots",
      "itemType": "number",
      "maxLength": 6,
      "default": [
        10,
        20,
        30,
        -1,
        -1,
        -1
      ],
      "visibleWhen": false
    },
    {
      "kind": "number",
      "id": "head",
      "label": "Head",
      "min": 0,
      "max": 5,
      "default": 0,
      "visibleWhen": false
    },
    {
      "kind": "number",
      "id": "count",
      "label": "Count",
      "min": 0,
      "max": 6,
      "default": 3,
      "visibleWhen": false
    }
  ],
  "data": {
    "tail": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$var": "head"
            },
            {
              "$var": "count"
            }
          ]
        },
        6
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
            "$var": "count"
          },
          6
        ]
      },
      "updates": [
        {
          "target": "slots",
          "op": "set",
          "value": {
            "$map": {
              "$var": "slots"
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
                    "$ref": "tail"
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
        },
        {
          "target": "count",
          "op": "increment"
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
            "$var": "count"
          },
          0
        ]
      },
      "updates": [
        {
          "target": "slots",
          "op": "set",
          "value": {
            "$map": {
              "$var": "slots"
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
                    "$var": "head"
                  }
                ]
              },
              "then": -1,
              "else": {
                "$var": "entry"
              }
            }
          }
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
              6
            ]
          }
        },
        {
          "target": "count",
          "op": "increment",
          "value": -1
        }
      ]
    },
    {
      "id": "reset",
      "label": "Reset",
      "updates": [
        {
          "target": "slots",
          "op": "reset"
        },
        {
          "target": "head",
          "op": "reset"
        },
        {
          "target": "count",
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
    "gap": 24,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "head-value",
            "title": "Head",
            "code": {
              "$concat": [
                {
                  "$var": "head"
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "tail-value",
            "title": "Tail",
            "code": {
              "$concat": [
                {
                  "$ref": "tail"
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "count-value",
            "title": "Count",
            "code": {
              "$concat": [
                {
                  "$var": "count"
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "capacity-value",
            "title": "Capacity",
            "code": {
              "$concat": [
                6
              ]
            },
            "width": 128
          }
        ]
      },
      {
        "kind": "group",
        "title": "Physical slots · clockwise",
        "gap": 68,
        "children": [
          {
            "kind": "row",
            "gap": 42,
            "children": [
              {
                "kind": "node",
                "id": "ring-0",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          0
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          0
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    0,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              0
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              0
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            0
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              0
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          0
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        0
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            0
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              },
              {
                "kind": "node",
                "id": "ring-1",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          1
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          1
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    1,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              1
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              1
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            1
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              1
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          1
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        1
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            1
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              },
              {
                "kind": "node",
                "id": "ring-2",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          2
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          2
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    2,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              2
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              2
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            2
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              2
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          2
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        2
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            2
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              }
            ]
          },
          {
            "kind": "row",
            "gap": 42,
            "children": [
              {
                "kind": "node",
                "id": "ring-5",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          5
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          5
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    5,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              5
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              5
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            5
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              5
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          5
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        5
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            5
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              },
              {
                "kind": "node",
                "id": "ring-4",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          4
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          4
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    4,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              4
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              4
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            4
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              4
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          4
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        4
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            4
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              },
              {
                "kind": "node",
                "id": "ring-3",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          3
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          3
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    3,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              3
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              3
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            3
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              3
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          3
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        3
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            3
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              }
            ]
          }
        ]
      }
    ]
  },
  "edges": [
    {
      "from": "ring-0",
      "to": "ring-1",
      "fromSide": "right",
      "toSide": "left",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    },
    {
      "from": "ring-1",
      "to": "ring-2",
      "fromSide": "right",
      "toSide": "left",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    },
    {
      "from": "ring-2",
      "to": "ring-3",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    },
    {
      "from": "ring-3",
      "to": "ring-4",
      "fromSide": "left",
      "toSide": "right",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    },
    {
      "from": "ring-4",
      "to": "ring-5",
      "fromSide": "left",
      "toSide": "right",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    },
    {
      "from": "ring-5",
      "to": "ring-0",
      "fromSide": "top",
      "toSide": "bottom",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    }
  ],
  "caption": "H = next read, T = next write. Equal indices can mean empty or full; Count distinguishes them. An empty slot is shown as —."
}
```

## Hash table

Keys 0 and 5 collide. Inserting 10 probes the first two slots and uses the third. Try a key that is already present, then fill the table. Search stops at the first empty slot or matching key, or after five probes. There are no tombstones because deletion is deliberately omitted.

```diagram
{
  "title": "Hash table · linear probing",
  "width": 750,
  "controls": [
    {
      "kind": "number",
      "id": "key",
      "label": "Key",
      "min": 0,
      "max": 99,
      "default": 10
    },
    {
      "kind": "list",
      "id": "table",
      "label": "Table",
      "itemType": "number",
      "maxLength": 5,
      "default": [
        0,
        5,
        -1,
        -1,
        -1
      ],
      "visibleWhen": false
    }
  ],
  "data": {
    "start": {
      "$op": "mod",
      "args": [
        {
          "$var": "key"
        },
        5
      ]
    },
    "probe0": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$ref": "start"
            },
            0
          ]
        },
        5
      ]
    },
    "probe1": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$ref": "start"
            },
            1
          ]
        },
        5
      ]
    },
    "probe2": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$ref": "start"
            },
            2
          ]
        },
        5
      ]
    },
    "probe3": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$ref": "start"
            },
            3
          ]
        },
        5
      ]
    },
    "probe4": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$ref": "start"
            },
            4
          ]
        },
        5
      ]
    },
    "result": {
      "$if": {
        "$op": "or",
        "args": [
          {
            "$op": "eq",
            "args": [
              {
                "$op": "at",
                "args": [
                  {
                    "$var": "table"
                  },
                  {
                    "$ref": "probe0"
                  }
                ]
              },
              -1
            ]
          },
          {
            "$op": "eq",
            "args": [
              {
                "$op": "at",
                "args": [
                  {
                    "$var": "table"
                  },
                  {
                    "$ref": "probe0"
                  }
                ]
              },
              {
                "$var": "key"
              }
            ]
          }
        ]
      },
      "then": {
        "$ref": "probe0"
      },
      "else": {
        "$if": {
          "$op": "or",
          "args": [
            {
              "$op": "eq",
              "args": [
                {
                  "$op": "at",
                  "args": [
                    {
                      "$var": "table"
                    },
                    {
                      "$ref": "probe1"
                    }
                  ]
                },
                -1
              ]
            },
            {
              "$op": "eq",
              "args": [
                {
                  "$op": "at",
                  "args": [
                    {
                      "$var": "table"
                    },
                    {
                      "$ref": "probe1"
                    }
                  ]
                },
                {
                  "$var": "key"
                }
              ]
            }
          ]
        },
        "then": {
          "$ref": "probe1"
        },
        "else": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      {
                        "$ref": "probe2"
                      }
                    ]
                  },
                  -1
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      {
                        "$ref": "probe2"
                      }
                    ]
                  },
                  {
                    "$var": "key"
                  }
                ]
              }
            ]
          },
          "then": {
            "$ref": "probe2"
          },
          "else": {
            "$if": {
              "$op": "or",
              "args": [
                {
                  "$op": "eq",
                  "args": [
                    {
                      "$op": "at",
                      "args": [
                        {
                          "$var": "table"
                        },
                        {
                          "$ref": "probe3"
                        }
                      ]
                    },
                    -1
                  ]
                },
                {
                  "$op": "eq",
                  "args": [
                    {
                      "$op": "at",
                      "args": [
                        {
                          "$var": "table"
                        },
                        {
                          "$ref": "probe3"
                        }
                      ]
                    },
                    {
                      "$var": "key"
                    }
                  ]
                }
              ]
            },
            "then": {
              "$ref": "probe3"
            },
            "else": {
              "$if": {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "table"
                          },
                          {
                            "$ref": "probe4"
                          }
                        ]
                      },
                      -1
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "table"
                          },
                          {
                            "$ref": "probe4"
                          }
                        ]
                      },
                      {
                        "$var": "key"
                      }
                    ]
                  }
                ]
              },
              "then": {
                "$ref": "probe4"
              },
              "else": -1
            }
          }
        }
      }
    },
    "found": {
      "$if": {
        "$op": "gte",
        "args": [
          {
            "$ref": "result"
          },
          0
        ]
      },
      "then": {
        "$op": "eq",
        "args": [
          {
            "$op": "at",
            "args": [
              {
                "$var": "table"
              },
              {
                "$ref": "result"
              }
            ]
          },
          {
            "$var": "key"
          }
        ]
      },
      "else": false
    },
    "probes": {
      "$if": {
        "$op": "eq",
        "args": [
          {
            "$ref": "result"
          },
          -1
        ]
      },
      "then": 5,
      "else": {
        "$op": "add",
        "args": [
          {
            "$op": "mod",
            "args": [
              {
                "$op": "add",
                "args": [
                  {
                    "$op": "sub",
                    "args": [
                      {
                        "$ref": "result"
                      },
                      {
                        "$ref": "start"
                      }
                    ]
                  },
                  5
                ]
              },
              5
            ]
          },
          1
        ]
      }
    }
  },
  "actions": [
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
                "$ref": "result"
              },
              0
            ]
          },
          {
            "$op": "not",
            "args": [
              {
                "$ref": "found"
              }
            ]
          }
        ]
      },
      "updates": [
        {
          "target": "table",
          "op": "set",
          "value": {
            "$map": {
              "$var": "table"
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
                    "$ref": "result"
                  }
                ]
              },
              "then": {
                "$var": "key"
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
      "id": "reset",
      "label": "Reset",
      "updates": [
        {
          "target": "table",
          "op": "reset"
        },
        {
          "target": "key",
          "op": "reset"
        }
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 20,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "hash-value",
            "title": "h(key)",
            "code": {
              "$concat": [
                {
                  "$ref": "start"
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "probe-count",
            "title": "Probes",
            "code": {
              "$concat": [
                {
                  "$ref": "probes"
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "result-index",
            "title": "Index",
            "code": {
              "$concat": [
                {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$ref": "result"
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$ref": "result"
                  }
                }
              ]
            },
            "width": 128
          }
        ]
      },
      {
        "kind": "node",
        "id": "lookup-status",
        "title": {
          "$if": {
            "$ref": "found"
          },
          "then": "Key found",
          "else": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$ref": "result"
                },
                -1
              ]
            },
            "then": "Table full",
            "else": "Free slot found"
          }
        },
        "tone": {
          "$if": {
            "$ref": "found"
          },
          "then": "success",
          "else": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$ref": "result"
                },
                -1
              ]
            },
            "then": "error",
            "else": "owner"
          }
        },
        "width": 340
      },
      {
        "kind": "row",
        "gap": 10,
        "children": [
          {
            "kind": "node",
            "id": "bucket-0",
            "title": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      0
                    ]
                  },
                  -1
                ]
              },
              "then": "—",
              "else": {
                "$concat": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      0
                    ]
                  }
                ]
              }
            },
            "width": 118,
            "height": 86,
            "text": {
              "$concat": [
                "[",
                0,
                "] ",
                {
                  "$if": {
                    "$op": "lt",
                    "args": [
                      {
                        "$op": "mod",
                        "args": [
                          {
                            "$op": "add",
                            "args": [
                              {
                                "$op": "sub",
                                "args": [
                                  0,
                                  {
                                    "$ref": "start"
                                  }
                                ]
                              },
                              5
                            ]
                          },
                          5
                        ]
                      },
                      {
                        "$ref": "probes"
                      }
                    ]
                  },
                  "then": {
                    "$concat": [
                      "#",
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$op": "mod",
                            "args": [
                              {
                                "$op": "add",
                                "args": [
                                  {
                                    "$op": "sub",
                                    "args": [
                                      0,
                                      {
                                        "$ref": "start"
                                      }
                                    ]
                                  },
                                  5
                                ]
                              },
                              5
                            ]
                          },
                          1
                        ]
                      }
                    ]
                  },
                  "else": " "
                }
              ]
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$ref": "result"
                  },
                  0
                ]
              },
              "then": {
                "$if": {
                  "$ref": "found"
                },
                "then": "success",
                "else": "owner"
              },
              "else": {
                "$if": {
                  "$op": "lt",
                  "args": [
                    {
                      "$op": "mod",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            {
                              "$op": "sub",
                              "args": [
                                0,
                                {
                                  "$ref": "start"
                                }
                              ]
                            },
                            5
                          ]
                        },
                        5
                      ]
                    },
                    {
                      "$ref": "probes"
                    }
                  ]
                },
                "then": "write",
                "else": "neutral"
              }
            }
          },
          {
            "kind": "node",
            "id": "bucket-1",
            "title": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      1
                    ]
                  },
                  -1
                ]
              },
              "then": "—",
              "else": {
                "$concat": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      1
                    ]
                  }
                ]
              }
            },
            "width": 118,
            "height": 86,
            "text": {
              "$concat": [
                "[",
                1,
                "] ",
                {
                  "$if": {
                    "$op": "lt",
                    "args": [
                      {
                        "$op": "mod",
                        "args": [
                          {
                            "$op": "add",
                            "args": [
                              {
                                "$op": "sub",
                                "args": [
                                  1,
                                  {
                                    "$ref": "start"
                                  }
                                ]
                              },
                              5
                            ]
                          },
                          5
                        ]
                      },
                      {
                        "$ref": "probes"
                      }
                    ]
                  },
                  "then": {
                    "$concat": [
                      "#",
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$op": "mod",
                            "args": [
                              {
                                "$op": "add",
                                "args": [
                                  {
                                    "$op": "sub",
                                    "args": [
                                      1,
                                      {
                                        "$ref": "start"
                                      }
                                    ]
                                  },
                                  5
                                ]
                              },
                              5
                            ]
                          },
                          1
                        ]
                      }
                    ]
                  },
                  "else": " "
                }
              ]
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$ref": "result"
                  },
                  1
                ]
              },
              "then": {
                "$if": {
                  "$ref": "found"
                },
                "then": "success",
                "else": "owner"
              },
              "else": {
                "$if": {
                  "$op": "lt",
                  "args": [
                    {
                      "$op": "mod",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            {
                              "$op": "sub",
                              "args": [
                                1,
                                {
                                  "$ref": "start"
                                }
                              ]
                            },
                            5
                          ]
                        },
                        5
                      ]
                    },
                    {
                      "$ref": "probes"
                    }
                  ]
                },
                "then": "write",
                "else": "neutral"
              }
            }
          },
          {
            "kind": "node",
            "id": "bucket-2",
            "title": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      2
                    ]
                  },
                  -1
                ]
              },
              "then": "—",
              "else": {
                "$concat": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      2
                    ]
                  }
                ]
              }
            },
            "width": 118,
            "height": 86,
            "text": {
              "$concat": [
                "[",
                2,
                "] ",
                {
                  "$if": {
                    "$op": "lt",
                    "args": [
                      {
                        "$op": "mod",
                        "args": [
                          {
                            "$op": "add",
                            "args": [
                              {
                                "$op": "sub",
                                "args": [
                                  2,
                                  {
                                    "$ref": "start"
                                  }
                                ]
                              },
                              5
                            ]
                          },
                          5
                        ]
                      },
                      {
                        "$ref": "probes"
                      }
                    ]
                  },
                  "then": {
                    "$concat": [
                      "#",
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$op": "mod",
                            "args": [
                              {
                                "$op": "add",
                                "args": [
                                  {
                                    "$op": "sub",
                                    "args": [
                                      2,
                                      {
                                        "$ref": "start"
                                      }
                                    ]
                                  },
                                  5
                                ]
                              },
                              5
                            ]
                          },
                          1
                        ]
                      }
                    ]
                  },
                  "else": " "
                }
              ]
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$ref": "result"
                  },
                  2
                ]
              },
              "then": {
                "$if": {
                  "$ref": "found"
                },
                "then": "success",
                "else": "owner"
              },
              "else": {
                "$if": {
                  "$op": "lt",
                  "args": [
                    {
                      "$op": "mod",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            {
                              "$op": "sub",
                              "args": [
                                2,
                                {
                                  "$ref": "start"
                                }
                              ]
                            },
                            5
                          ]
                        },
                        5
                      ]
                    },
                    {
                      "$ref": "probes"
                    }
                  ]
                },
                "then": "write",
                "else": "neutral"
              }
            }
          },
          {
            "kind": "node",
            "id": "bucket-3",
            "title": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      3
                    ]
                  },
                  -1
                ]
              },
              "then": "—",
              "else": {
                "$concat": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      3
                    ]
                  }
                ]
              }
            },
            "width": 118,
            "height": 86,
            "text": {
              "$concat": [
                "[",
                3,
                "] ",
                {
                  "$if": {
                    "$op": "lt",
                    "args": [
                      {
                        "$op": "mod",
                        "args": [
                          {
                            "$op": "add",
                            "args": [
                              {
                                "$op": "sub",
                                "args": [
                                  3,
                                  {
                                    "$ref": "start"
                                  }
                                ]
                              },
                              5
                            ]
                          },
                          5
                        ]
                      },
                      {
                        "$ref": "probes"
                      }
                    ]
                  },
                  "then": {
                    "$concat": [
                      "#",
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$op": "mod",
                            "args": [
                              {
                                "$op": "add",
                                "args": [
                                  {
                                    "$op": "sub",
                                    "args": [
                                      3,
                                      {
                                        "$ref": "start"
                                      }
                                    ]
                                  },
                                  5
                                ]
                              },
                              5
                            ]
                          },
                          1
                        ]
                      }
                    ]
                  },
                  "else": " "
                }
              ]
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$ref": "result"
                  },
                  3
                ]
              },
              "then": {
                "$if": {
                  "$ref": "found"
                },
                "then": "success",
                "else": "owner"
              },
              "else": {
                "$if": {
                  "$op": "lt",
                  "args": [
                    {
                      "$op": "mod",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            {
                              "$op": "sub",
                              "args": [
                                3,
                                {
                                  "$ref": "start"
                                }
                              ]
                            },
                            5
                          ]
                        },
                        5
                      ]
                    },
                    {
                      "$ref": "probes"
                    }
                  ]
                },
                "then": "write",
                "else": "neutral"
              }
            }
          },
          {
            "kind": "node",
            "id": "bucket-4",
            "title": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      4
                    ]
                  },
                  -1
                ]
              },
              "then": "—",
              "else": {
                "$concat": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      4
                    ]
                  }
                ]
              }
            },
            "width": 118,
            "height": 86,
            "text": {
              "$concat": [
                "[",
                4,
                "] ",
                {
                  "$if": {
                    "$op": "lt",
                    "args": [
                      {
                        "$op": "mod",
                        "args": [
                          {
                            "$op": "add",
                            "args": [
                              {
                                "$op": "sub",
                                "args": [
                                  4,
                                  {
                                    "$ref": "start"
                                  }
                                ]
                              },
                              5
                            ]
                          },
                          5
                        ]
                      },
                      {
                        "$ref": "probes"
                      }
                    ]
                  },
                  "then": {
                    "$concat": [
                      "#",
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$op": "mod",
                            "args": [
                              {
                                "$op": "add",
                                "args": [
                                  {
                                    "$op": "sub",
                                    "args": [
                                      4,
                                      {
                                        "$ref": "start"
                                      }
                                    ]
                                  },
                                  5
                                ]
                              },
                              5
                            ]
                          },
                          1
                        ]
                      }
                    ]
                  },
                  "else": " "
                }
              ]
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$ref": "result"
                  },
                  4
                ]
              },
              "then": {
                "$if": {
                  "$ref": "found"
                },
                "then": "success",
                "else": "owner"
              },
              "else": {
                "$if": {
                  "$op": "lt",
                  "args": [
                    {
                      "$op": "mod",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            {
                              "$op": "sub",
                              "args": [
                                4,
                                {
                                  "$ref": "start"
                                }
                              ]
                            },
                            5
                          ]
                        },
                        5
                      ]
                    },
                    {
                      "$ref": "probes"
                    }
                  ]
                },
                "then": "write",
                "else": "neutral"
              }
            }
          }
        ]
      }
    ]
  },
  "caption": "h(k) = k mod 5. #1, #2, … mark probes in their actual order, including wraparound. A found key is never inserted twice. No deletion or resizing in this model."
}
```

## Call stack

Step through nested calls and returns. The same frame keeps its ID while suspended; the newest frame is shown at the top.

```diagram
{
  "title": "Call stack · conceptual frames",
  "width": 620,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Step",
      "options": [
        {
          "label": "Enter Main",
          "value": 0
        },
        {
          "label": "Call Process",
          "value": 1
        },
        {
          "label": "Call Read",
          "value": 2
        },
        {
          "label": "Return from Read",
          "value": 3
        },
        {
          "label": "Return from Process",
          "value": 4
        }
      ],
      "default": 0,
      "playback": {
        "interval": 1100
      }
    }
  ],
  "body": {
    "kind": "column",
    "gap": 22,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "depth",
            "title": "Depth",
            "code": {
              "$concat": [
                {
                  "$switch": "step",
                  "cases": {
                    "0": 1,
                    "1": 2,
                    "2": 3,
                    "3": 2,
                    "4": 1
                  }
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "active-frame",
            "title": "Active",
            "code": {
              "$concat": [
                {
                  "$switch": "step",
                  "cases": {
                    "0": "Main",
                    "1": "Process",
                    "2": "Read",
                    "3": "Process",
                    "4": "Main"
                  }
                }
              ]
            },
            "width": 128
          }
        ]
      },
      {
        "kind": "group",
        "id": "call-stack-frame",
        "title": "Top → bottom",
        "gap": 10,
        "children": {
          "$switch": "step",
          "cases": {
            "0": [
              {
                "kind": "node",
                "id": "main",
                "title": "Main()",
                "width": 330,
                "height": 66,
                "text": "entry point",
                "tone": "owner"
              }
            ],
            "1": [
              {
                "kind": "node",
                "id": "process",
                "title": "Process()",
                "width": 330,
                "height": 66,
                "text": "local: count = 3",
                "tone": "owner"
              },
              {
                "kind": "node",
                "id": "main",
                "title": "Main()",
                "width": 330,
                "height": 66,
                "text": "entry point",
                "tone": "neutral"
              }
            ],
            "2": [
              {
                "kind": "node",
                "id": "read",
                "title": "Read()",
                "width": 330,
                "height": 66,
                "text": "local: byte = 42",
                "tone": "owner"
              },
              {
                "kind": "node",
                "id": "process",
                "title": "Process()",
                "width": 330,
                "height": 66,
                "text": "local: count = 3",
                "tone": "neutral"
              },
              {
                "kind": "node",
                "id": "main",
                "title": "Main()",
                "width": 330,
                "height": 66,
                "text": "entry point",
                "tone": "neutral"
              }
            ],
            "3": [
              {
                "kind": "node",
                "id": "process",
                "title": "Process()",
                "width": 330,
                "height": 66,
                "text": "local: count = 3",
                "tone": "owner"
              },
              {
                "kind": "node",
                "id": "main",
                "title": "Main()",
                "width": 330,
                "height": 66,
                "text": "entry point",
                "tone": "neutral"
              }
            ],
            "4": [
              {
                "kind": "node",
                "id": "main",
                "title": "Main()",
                "width": 330,
                "height": 66,
                "text": "entry point",
                "tone": "owner"
              }
            ]
          }
        }
      }
    ]
  },
  "caption": "Calls push frames and returns pop them. Frame contents and depth are conceptual, not a Cvolo ABI or an exact physical stack layout."
}
```

## Breadth-first search

This directed graph has two paths to F. The queue follows FIFO order; discoveries are marked before enqueue, so a second path cannot enqueue F again. Flow markers show newly discovered connections.

```diagram
{
  "title": "Graph traversal · breadth-first search",
  "width": 650,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Step",
      "options": [
        {
          "label": "Start",
          "value": 0
        },
        {
          "label": "Visit A",
          "value": 1
        },
        {
          "label": "Visit B",
          "value": 2
        },
        {
          "label": "Visit C",
          "value": 3
        },
        {
          "label": "Visit D",
          "value": 4
        },
        {
          "label": "Visit E",
          "value": 5
        },
        {
          "label": "Visit F",
          "value": 6
        }
      ],
      "default": 0,
      "playback": {
        "interval": 1100
      }
    }
  ],
  "motion": {
    "$switch": "step",
    "cases": {
      "0": [],
      "1": [
        {
          "kind": "flow",
          "from": "vertex-A",
          "to": "vertex-B"
        },
        {
          "kind": "flow",
          "from": "vertex-A",
          "to": "vertex-C"
        }
      ],
      "2": [
        {
          "kind": "flow",
          "from": "vertex-B",
          "to": "vertex-D"
        }
      ],
      "3": [
        {
          "kind": "flow",
          "from": "vertex-C",
          "to": "vertex-E"
        }
      ],
      "4": [
        {
          "kind": "flow",
          "from": "vertex-D",
          "to": "vertex-F"
        }
      ],
      "5": [],
      "6": []
    }
  },
  "body": {
    "kind": "column",
    "gap": 20,
    "children": [
      {
        "kind": "group",
        "title": "Directed graph",
        "gap": 50,
        "children": [
          {
            "kind": "row",
            "gap": 12,
            "children": [
              {
                "kind": "node",
                "id": "vertex-A",
                "title": "A",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "owner",
                    "1": "success",
                    "2": "success",
                    "3": "success",
                    "4": "success",
                    "5": "success",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              }
            ]
          },
          {
            "kind": "row",
            "gap": 100,
            "children": [
              {
                "kind": "node",
                "id": "vertex-B",
                "title": "B",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "neutral",
                    "1": "owner",
                    "2": "success",
                    "3": "success",
                    "4": "success",
                    "5": "success",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              },
              {
                "kind": "node",
                "id": "vertex-C",
                "title": "C",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "neutral",
                    "1": "owner",
                    "2": "owner",
                    "3": "success",
                    "4": "success",
                    "5": "success",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              }
            ]
          },
          {
            "kind": "row",
            "gap": 100,
            "children": [
              {
                "kind": "node",
                "id": "vertex-D",
                "title": "D",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "neutral",
                    "1": "neutral",
                    "2": "owner",
                    "3": "owner",
                    "4": "success",
                    "5": "success",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              },
              {
                "kind": "node",
                "id": "vertex-E",
                "title": "E",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "neutral",
                    "1": "neutral",
                    "2": "neutral",
                    "3": "owner",
                    "4": "owner",
                    "5": "success",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              }
            ]
          },
          {
            "kind": "row",
            "gap": 12,
            "children": [
              {
                "kind": "node",
                "id": "vertex-F",
                "title": "F",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "neutral",
                    "1": "neutral",
                    "2": "neutral",
                    "3": "neutral",
                    "4": "owner",
                    "5": "owner",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              }
            ]
          }
        ]
      },
      {
        "kind": "row",
        "gap": 16,
        "children": [
          {
            "kind": "node",
            "id": "frontier",
            "title": "Queue",
            "code": {
              "$switch": "step",
              "cases": {
                "0": "A",
                "1": "B C",
                "2": "C D",
                "3": "D E",
                "4": "E F",
                "5": "F",
                "6": "—"
              }
            },
            "width": 230,
            "tone": "owner"
          },
          {
            "kind": "node",
            "id": "visited",
            "title": "Visited",
            "code": {
              "$switch": "step",
              "cases": {
                "0": "—",
                "1": "A",
                "2": "A B",
                "3": "A B C",
                "4": "A B C D",
                "5": "A B C D E",
                "6": "A B C D E F"
              }
            },
            "width": 280,
            "tone": "success"
          }
        ]
      }
    ]
  },
  "edges": [
    {
      "from": "vertex-A",
      "to": "vertex-B",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    },
    {
      "from": "vertex-A",
      "to": "vertex-C",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    },
    {
      "from": "vertex-B",
      "to": "vertex-D",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    },
    {
      "from": "vertex-C",
      "to": "vertex-E",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    },
    {
      "from": "vertex-D",
      "to": "vertex-F",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    },
    {
      "from": "vertex-E",
      "to": "vertex-F",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    }
  ],
  "caption": "A vertex is queued only once, when discovered. Blue: queued; green: processed. F has two incoming edges but is processed once. Each step is an explicit BFS snapshot."
}
```
