# 3.20 Visual gallery

This chapter combines the library's capabilities into complete examples. All are declarative: UML-like diagrams, sequences, state machines and dashboards need no separate rendering engines. Open View source in each figure's menu to obtain its JSON, and export the current state as SVG.

## State machine

Activate the next enabled state: idle → running → done → idle. A hidden `tabs` control stores state; three actions enforce valid transitions, while `pressed` indicates the current state. This is a finite state machine composed from ordinary nodes and edges, not a built-in state-machine processor.

```diagram
{
  "title": "Task state machine",
  "controls": [
    {
      "kind": "tabs",
      "id": "state",
      "label": "State",
      "default": "idle",
      "visibleWhen": false,
      "options": [
        {
          "value": "idle",
          "label": "Idle"
        },
        {
          "value": "running",
          "label": "Running"
        },
        {
          "value": "done",
          "label": "Done"
        }
      ]
    }
  ],
  "actions": [
    {
      "id": "go-idle",
      "label": "Idle",
      "toolbar": false,
      "enabledWhen": {
        "$op": "eq",
        "args": [
          {
            "$var": "state"
          },
          "done"
        ]
      },
      "updates": [
        {
          "target": "state",
          "op": "set",
          "value": "idle"
        }
      ]
    },
    {
      "id": "go-running",
      "label": "Running",
      "toolbar": false,
      "enabledWhen": {
        "$op": "eq",
        "args": [
          {
            "$var": "state"
          },
          "idle"
        ]
      },
      "updates": [
        {
          "target": "state",
          "op": "set",
          "value": "running"
        }
      ]
    },
    {
      "id": "go-done",
      "label": "Done",
      "toolbar": false,
      "enabledWhen": {
        "$op": "eq",
        "args": [
          {
            "$var": "state"
          },
          "running"
        ]
      },
      "updates": [
        {
          "target": "state",
          "op": "set",
          "value": "done"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 510,
    "height": 235,
    "children": [
      {
        "kind": "node",
        "id": "idle",
        "title": "Idle",
        "x": 12,
        "y": 20,
        "width": 130,
        "height": 56,
        "tone": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "idle"
            ]
          },
          "then": "owner",
          "else": "neutral"
        },
        "style": {
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "state"
                },
                "idle"
              ]
            },
            "then": 0.28,
            "else": 0.06
          }
        },
        "action": "go-idle",
        "pressed": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "idle"
          ]
        }
      },
      {
        "kind": "node",
        "id": "running",
        "title": "Running",
        "x": 190,
        "y": 145,
        "width": 130,
        "height": 56,
        "tone": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "running"
            ]
          },
          "then": "owner",
          "else": "neutral"
        },
        "style": {
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "state"
                },
                "running"
              ]
            },
            "then": 0.28,
            "else": 0.06
          }
        },
        "action": "go-running",
        "pressed": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "running"
          ]
        }
      },
      {
        "kind": "node",
        "id": "done",
        "title": "Done",
        "x": 368,
        "y": 20,
        "width": 130,
        "height": 56,
        "tone": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "done"
            ]
          },
          "then": "owner",
          "else": "neutral"
        },
        "style": {
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "state"
                },
                "done"
              ]
            },
            "then": 0.28,
            "else": 0.06
          }
        },
        "action": "go-done",
        "pressed": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "done"
          ]
        }
      }
    ]
  },
  "edges": [
    {
      "from": "idle",
      "to": "running",
      "mode": "bezier",
      "fromSide": "bottom",
      "toSide": "left",
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "idle"
          ]
        },
        "then": "owner",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "idle"
            ]
          },
          "then": 1,
          "else": 0.35
        }
      }
    },
    {
      "from": "running",
      "to": "done",
      "mode": "bezier",
      "fromSide": "right",
      "toSide": "bottom",
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "running"
          ]
        },
        "then": "owner",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "running"
            ]
          },
          "then": 1,
          "else": 0.35
        }
      }
    },
    {
      "from": "done",
      "to": "idle",
      "mode": "straight",
      "fromSide": "left",
      "toSide": "right",
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "done"
          ]
        },
        "then": "owner",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "done"
            ]
          },
          "then": 1,
          "else": 0.35
        }
      }
    }
  ]
}
```

## Sequence diagram

Three lifelines represent participants and four directed messages represent exchange order. Select a step or start playback. Transparent rectangles define message ports; explicit coordinate layout keeps connections horizontal. Steps illustrate an authored sequence rather than executing requests. A pulse follows the currently selected directed message on each step change; it starts immediately because the ports do not move.

```diagram
{
  "title": "Request sequence",
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Message",
      "default": 0,
      "options": [
        {
          "value": 0,
          "label": "Request"
        },
        {
          "value": 1,
          "label": "Read"
        },
        {
          "value": 2,
          "label": "Result"
        },
        {
          "value": 3,
          "label": "Response"
        }
      ],
      "playback": {
        "interval": 1000
      }
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 540,
    "height": 320,
    "children": [
      {
        "kind": "node",
        "title": "Client",
        "x": 14,
        "y": 8,
        "width": 120,
        "height": 44
      },
      {
        "kind": "line",
        "x": 74,
        "y": 52,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 256
          }
        ],
        "style": {
          "dashed": true,
          "strokeOpacity": 0.4
        }
      },
      {
        "kind": "node",
        "title": "Service",
        "x": 210,
        "y": 8,
        "width": 120,
        "height": 44
      },
      {
        "kind": "line",
        "x": 270,
        "y": 52,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 256
          }
        ],
        "style": {
          "dashed": true,
          "strokeOpacity": 0.4
        }
      },
      {
        "kind": "node",
        "title": "Storage",
        "x": 406,
        "y": 8,
        "width": 120,
        "height": 44
      },
      {
        "kind": "line",
        "x": 466,
        "y": 52,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 256
          }
        ],
        "style": {
          "dashed": true,
          "strokeOpacity": 0.4
        }
      },
      {
        "kind": "rect",
        "id": "msg-0-a",
        "x": 70,
        "y": 86,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "msg-0-b",
        "x": 266,
        "y": 86,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "x": 107,
        "y": 64,
        "width": 130,
        "text": "Get()",
        "style": {
          "fontSize": 12
        }
      },
      {
        "kind": "rect",
        "id": "msg-1-a",
        "x": 266,
        "y": 148,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "msg-1-b",
        "x": 462,
        "y": 148,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "x": 303,
        "y": 126,
        "width": 130,
        "text": "Read()",
        "style": {
          "fontSize": 12
        }
      },
      {
        "kind": "rect",
        "id": "msg-2-a",
        "x": 462,
        "y": 210,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "msg-2-b",
        "x": 266,
        "y": 210,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "x": 303,
        "y": 188,
        "width": 130,
        "text": "Data",
        "style": {
          "fontSize": 12
        }
      },
      {
        "kind": "rect",
        "id": "msg-3-a",
        "x": 266,
        "y": 272,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "msg-3-b",
        "x": 70,
        "y": 272,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "x": 107,
        "y": 250,
        "width": 130,
        "text": "OK",
        "style": {
          "fontSize": 12
        }
      }
    ]
  },
  "edges": [
    {
      "from": "msg-0-a",
      "to": "msg-0-b",
      "mode": "straight",
      "fromSide": "right",
      "toSide": "left",
      "gap": 0,
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "step"
            },
            0
          ]
        },
        "then": "read",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              0
            ]
          },
          "then": 1,
          "else": 0.32
        },
        "strokeWidth": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              0
            ]
          },
          "then": 2.5,
          "else": 1.2
        },
        "dashed": false
      }
    },
    {
      "from": "msg-1-a",
      "to": "msg-1-b",
      "mode": "straight",
      "fromSide": "right",
      "toSide": "left",
      "gap": 0,
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "step"
            },
            1
          ]
        },
        "then": "read",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              1
            ]
          },
          "then": 1,
          "else": 0.32
        },
        "strokeWidth": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              1
            ]
          },
          "then": 2.5,
          "else": 1.2
        },
        "dashed": false
      }
    },
    {
      "from": "msg-2-a",
      "to": "msg-2-b",
      "mode": "straight",
      "fromSide": "left",
      "toSide": "right",
      "gap": 0,
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "step"
            },
            2
          ]
        },
        "then": "read",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              2
            ]
          },
          "then": 1,
          "else": 0.32
        },
        "strokeWidth": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              2
            ]
          },
          "then": 2.5,
          "else": 1.2
        },
        "dashed": true
      }
    },
    {
      "from": "msg-3-a",
      "to": "msg-3-b",
      "mode": "straight",
      "fromSide": "left",
      "toSide": "right",
      "gap": 0,
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "step"
            },
            3
          ]
        },
        "then": "read",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              3
            ]
          },
          "then": 1,
          "else": 0.32
        },
        "strokeWidth": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              3
            ]
          },
          "then": 2.5,
          "else": 1.2
        },
        "dashed": true
      }
    }
  ],
  "motion": [
    {
      "kind": "flow",
      "from": {
        "$concat": [
          "msg-",
          {
            "$var": "step"
          },
          "-a"
        ]
      },
      "to": {
        "$concat": [
          "msg-",
          {
            "$var": "step"
          },
          "-b"
        ]
      },
      "delay": 0
    }
  ]
}
```

## Synchronized dashboard

Change buffer occupancy. The two charts use the same `used` definition and `shared.scope`; the second synchronizes even though its own slider is hidden. Each export contains the current state of its figure.

```diagram
{
  "title": "Buffer usage, KiB",
  "shared": {
    "scope": "gallery-buffer",
    "controls": [
      "used"
    ]
  },
  "controls": [
    {
      "kind": "slider",
      "id": "used",
      "label": "Used, KiB",
      "min": 0,
      "max": 100,
      "default": 40
    }
  ],
  "body": {
    "kind": "chart",
    "id": "gallery-buffer",
    "chartType": "donut",
    "slices": [
      {
        "id": "used",
        "label": "Used",
        "value": {
          "$var": "used"
        },
        "style": {
          "fill": "#2563EB"
        }
      },
      {
        "id": "free",
        "label": "Free",
        "value": {
          "$op": "sub",
          "args": [
            100,
            {
              "$var": "used"
            }
          ]
        },
        "style": {
          "fill": "#64748B"
        }
      }
    ]
  }
}
```

```diagram
{
  "title": "Buffer capacity, KiB",
  "shared": {
    "scope": "gallery-buffer",
    "controls": [
      "used"
    ]
  },
  "controls": [
    {
      "kind": "slider",
      "id": "used",
      "label": "Used, KiB",
      "min": 0,
      "max": 100,
      "default": 40,
      "visibleWhen": false
    }
  ],
  "body": {
    "kind": "chart",
    "id": "gallery-capacity",
    "chartType": "bar",
    "xValues": [
      "Used",
      "Free"
    ],
    "yDomain": [
      0,
      100
    ],
    "series": [
      {
        "id": "capacity",
        "label": "Capacity",
        "values": [
          {
            "$var": "used"
          },
          {
            "$op": "sub",
            "args": [
              100,
              {
                "$var": "used"
              }
            ]
          }
        ],
        "style": {
          "fill": "#2563EB"
        }
      }
    ]
  }
}
```

## Illustrated palette

An image, color swatches, labels and inspection are composed from ordinary containers. Colors are author-selected for the example; there is no automatic palette extraction.

```diagram
{
  "title": "Illustrated color palette",
  "body": {
    "kind": "group",
    "width": 540,
    "title": "Forest palette",
    "children": [
      {
        "kind": "image",
        "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAABEElEQVR42u3XvQ6CMBAA4PbiW7j5MgbewrAaV2Pi7m5cjW+hz8FsdHPxIYwDCalwvV6P/g12Agq9L9crBX1/f1RJDVRh7Q9ytVmySPPnqj9+LS4BMrQ+7oJoxqcSUKeRmdDwNpN3DfmaiGSgXRB7ssKvsrEmqg9kuYlnkr+HmCZihaNdMCUkx1Q1NRrYBoWohVw1NWoi0qbR3d5Lc9ocCE3fbudror0M1Q806BUuSDBZg0dssTkmCF46dFSn6aeGJmoebcu8k6inYN9DfA2dJwiSHi8NbYIsGkdR59KgSYJkdcM06eV+m32mzEWnZT+KzNeuwAQlaMwxoQSNObLHlMWjSFZZGg0XlEzDAqXUKKW+tC11xIRjtkYAAAAASUVORK5CYII=",
        "alt": "Forest landscape",
        "width": 420,
        "height": 150,
        "fit": "cover"
      },
      {
        "kind": "row",
        "gap": 8,
        "children": [
          {
            "kind": "column",
            "gap": 6,
            "children": [
              {
                "kind": "rect",
                "id": "swatch-0",
                "width": 100,
                "height": 42,
                "style": {
                  "fill": "#DCE8E5",
                  "fillOpacity": 1,
                  "strokeWidth": 0
                },
                "description": "#DCE8E5"
              },
              {
                "kind": "text",
                "text": "#DCE8E5",
                "width": 100,
                "style": {
                  "fontSize": 12
                }
              }
            ]
          },
          {
            "kind": "column",
            "gap": 6,
            "children": [
              {
                "kind": "rect",
                "id": "swatch-1",
                "width": 100,
                "height": 42,
                "style": {
                  "fill": "#91B5A0",
                  "fillOpacity": 1,
                  "strokeWidth": 0
                },
                "description": "#91B5A0"
              },
              {
                "kind": "text",
                "text": "#91B5A0",
                "width": 100,
                "style": {
                  "fontSize": 12
                }
              }
            ]
          },
          {
            "kind": "column",
            "gap": 6,
            "children": [
              {
                "kind": "rect",
                "id": "swatch-2",
                "width": 100,
                "height": 42,
                "style": {
                  "fill": "#477C77",
                  "fillOpacity": 1,
                  "strokeWidth": 0
                },
                "description": "#477C77"
              },
              {
                "kind": "text",
                "text": "#477C77",
                "width": 100,
                "style": {
                  "fontSize": 12
                }
              }
            ]
          },
          {
            "kind": "column",
            "gap": 6,
            "children": [
              {
                "kind": "rect",
                "id": "swatch-3",
                "width": 100,
                "height": 42,
                "style": {
                  "fill": "#244D48",
                  "fillOpacity": 1,
                  "strokeWidth": 0
                },
                "description": "#244D48"
              },
              {
                "kind": "text",
                "text": "#244D48",
                "width": 100,
                "style": {
                  "fontSize": 12
                }
              }
            ]
          }
        ]
      }
    ]
  }
}
```

## UML-like relationship diagram

Contracts and dependencies can be expressed with nodes, code labels and directed links. This is a conceptual example, not a description of existing Cvolo types or a UML parser.

```diagram
{
  "title": "Type relationship (conceptual)",
  "body": {
    "kind": "canvas",
    "width": 530,
    "height": 240,
    "children": [
      {
        "kind": "node",
        "id": "repository",
        "title": "Repository",
        "code": "Load(id)",
        "width": 180,
        "height": 90,
        "x": 12,
        "y": 12
      },
      {
        "kind": "node",
        "id": "storage",
        "title": "Storage",
        "code": "Read(key)",
        "width": 180,
        "height": 90,
        "x": 330,
        "y": 12
      },
      {
        "kind": "node",
        "id": "cache",
        "title": "Cache",
        "code": "TryGet(key)",
        "width": 180,
        "height": 90,
        "x": 330,
        "y": 138
      }
    ]
  },
  "edges": [
    {
      "from": "repository",
      "to": "storage",
      "mode": "straight",
      "fromSide": "right",
      "toSide": "left",
      "label": "uses"
    },
    {
      "from": "repository",
      "to": "cache",
      "mode": "bezier",
      "fromSide": "bottom",
      "toSide": "left",
      "tone": "read"
    }
  ]
}
```

## More examples

Sections 3.4–3.6 cover editors, memory and motion. 3.7–3.9 cover state, components and inspection. 3.12–3.14 cover collections, architecture, algorithms and trees. 3.15–3.16 cover free placement, Git-like history and connections. 3.17–3.19 cover eight chart types and embedded images. For integration outside Book, use the `@cvolo/visuals` package README and JSON Schema.
