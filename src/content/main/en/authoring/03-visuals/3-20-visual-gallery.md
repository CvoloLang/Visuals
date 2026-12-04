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

## Network of overlapping interests

Free placement of cards retains the reference topology. Select a participant to emphasize their connections, or click a card to inspect its neighbors. Coordinates, ports and directions are explicit.

```diagram
{
  "title": "Network of overlapping interests",
  "caption": "Arrow directions are illustrative; they demonstrate connection geometry rather than asserting causality.",
  "controls": [
    {
      "kind": "select",
      "id": "focus",
      "label": "Highlight connections",
      "default": "all",
      "options": [
        {
          "value": "all",
          "label": "All participants"
        },
        {
          "value": "victor",
          "label": "Victor"
        },
        {
          "value": "dorian",
          "label": "Dorian"
        },
        {
          "value": "miriam",
          "label": "Miriam"
        },
        {
          "value": "clara",
          "label": "Clara"
        },
        {
          "value": "elias",
          "label": "Elias"
        },
        {
          "value": "leoni",
          "label": "Leoni"
        },
        {
          "value": "camille",
          "label": "Camille"
        },
        {
          "value": "noa",
          "label": "Noa"
        },
        {
          "value": "celine",
          "label": "Celine"
        },
        {
          "value": "roman",
          "label": "Roman"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 552,
    "height": 424,
    "children": [
      {
        "kind": "node",
        "id": "victor",
        "title": "Victor",
        "description": "Connected to: Dorian, Miriam, Clara",
        "x": 82,
        "y": 12,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#5893B0",
          "fill": "#5893B0",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "victor"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "victor"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "dorian",
        "title": "Dorian",
        "description": "Connected to: Victor, Elias",
        "x": 342,
        "y": 12,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#BA945B",
          "fill": "#BA945B",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "dorian"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "dorian"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "miriam",
        "title": "Miriam",
        "description": "Connected to: Victor, Leoni",
        "x": 8,
        "y": 98,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#6A9D89",
          "fill": "#6A9D89",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "miriam"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "miriam"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "clara",
        "title": "Clara",
        "description": "Connected to: Victor",
        "x": 180,
        "y": 98,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#6A9D89",
          "fill": "#6A9D89",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "clara"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "clara"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "elias",
        "title": "Elias",
        "description": "Connected to: Dorian, Camille",
        "x": 424,
        "y": 98,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#6A9D89",
          "fill": "#6A9D89",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "elias"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "elias"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "leoni",
        "title": "Leoni",
        "description": "Connected to: Miriam, Noa, Celine",
        "x": 8,
        "y": 188,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#5893B0",
          "fill": "#5893B0",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "leoni"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "leoni"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "camille",
        "title": "Camille",
        "description": "Connected to: Elias, Celine",
        "x": 424,
        "y": 188,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#6A9D89",
          "fill": "#6A9D89",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "camille"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "camille"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "noa",
        "title": "Noa",
        "description": "Connected to: Leoni, Roman",
        "x": 8,
        "y": 278,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#9587B7",
          "fill": "#9587B7",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "noa"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "noa"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "celine",
        "title": "Celine",
        "description": "Connected to: Leoni, Camille",
        "x": 216,
        "y": 278,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#9587B7",
          "fill": "#9587B7",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "celine"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "celine"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "roman",
        "title": "Roman",
        "description": "Connected to: Noa",
        "x": 8,
        "y": 368,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#9587B7",
          "fill": "#9587B7",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "roman"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "roman"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      }
    ]
  },
  "edges": [
    {
      "from": "victor",
      "to": "dorian",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "victor"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "dorian"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "victor"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "dorian"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "victor",
      "to": "miriam",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "victor"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "miriam"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "victor"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "miriam"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "victor",
      "to": "clara",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "victor"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "clara"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "victor"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "clara"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "dorian",
      "to": "elias",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "dorian"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "elias"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "dorian"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "elias"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "miriam",
      "to": "leoni",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "miriam"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "leoni"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "miriam"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "leoni"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "elias",
      "to": "camille",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "elias"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "camille"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "elias"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "camille"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "leoni",
      "to": "noa",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "leoni"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "noa"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "leoni"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "noa"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "noa",
      "to": "roman",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "noa"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "roman"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "noa"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "roman"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "leoni",
      "to": "celine",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "leoni"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "celine"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "leoni"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "celine"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "camille",
      "to": "celine",
      "fromSide": "bottom",
      "toSide": "right",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "camille"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "celine"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "camille"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "celine"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    }
  ]
}
```

## Scientific and cultural community

Circles and separate text labels share a coordinate canvas. Color denotes category and the outer curved connection uses `bezier`. Select a circle to inspect its neighbors.

```diagram
{
  "title": "Scientific and cultural community",
  "caption": "Manual node placement, color categories and a curved outer connection.",
  "body": {
    "kind": "canvas",
    "width": 560,
    "height": 510,
    "children": [
      {
        "kind": "circle",
        "id": "victor",
        "title": "Victor",
        "description": "Connected to: Dorian, Clara, Miriam",
        "x": 156,
        "y": 18,
        "width": 20,
        "style": {
          "fill": "#9587B7",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Victor",
        "x": 110,
        "y": 0,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "dorian",
        "title": "Dorian",
        "description": "Connected to: Victor, Elias",
        "x": 380,
        "y": 18,
        "width": 20,
        "style": {
          "fill": "#9587B7",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Dorian",
        "x": 334,
        "y": 0,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "clara",
        "title": "Clara",
        "description": "Connected to: Victor, Adelaide",
        "x": 44,
        "y": 95,
        "width": 20,
        "style": {
          "fill": "#9587B7",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Clara",
        "x": 70,
        "y": 91,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "miriam",
        "title": "Miriam",
        "description": "Connected to: Victor, Leoni",
        "x": 268,
        "y": 95,
        "width": 20,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Miriam",
        "x": 294,
        "y": 91,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "elias",
        "title": "Elias",
        "description": "Connected to: Dorian, Celine, Camille",
        "x": 490,
        "y": 95,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Elias",
        "x": 448,
        "y": 73,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "noa",
        "title": "Noa",
        "description": "Connected to: Leoni, Roman",
        "x": 104,
        "y": 222,
        "width": 20,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Noa",
        "x": 56,
        "y": 204,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "leoni",
        "title": "Leoni",
        "description": "Connected to: Miriam, Noa, Celine",
        "x": 276,
        "y": 222,
        "width": 20,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Leoni",
        "x": 230,
        "y": 204,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "celine",
        "title": "Celine",
        "description": "Connected to: Leoni, Elias, Camille",
        "x": 460,
        "y": 235,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Celine",
        "x": 350,
        "y": 255,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "roman",
        "title": "Roman",
        "description": "Connected to: Noa",
        "x": 96,
        "y": 344,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Roman",
        "x": 50,
        "y": 370,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "camille",
        "title": "Camille",
        "description": "Connected to: Celine, Elias",
        "x": 480,
        "y": 344,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Camille",
        "x": 434,
        "y": 370,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "adelaide",
        "title": "Adelaide",
        "description": "Connected to: Clara",
        "x": 44,
        "y": 420,
        "width": 20,
        "style": {
          "fill": "#9587B7",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Adelaide",
        "x": 0,
        "y": 446,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "x": 12,
        "y": 485,
        "width": 10,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Science",
        "x": 26,
        "y": 480,
        "width": 108,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        }
      },
      {
        "kind": "circle",
        "x": 148,
        "y": 485,
        "width": 10,
        "style": {
          "fill": "#9587B7",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Management",
        "x": 162,
        "y": 480,
        "width": 108,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        }
      },
      {
        "kind": "circle",
        "x": 284,
        "y": 485,
        "width": 10,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Heritage",
        "x": 298,
        "y": 480,
        "width": 108,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        }
      },
      {
        "kind": "circle",
        "x": 420,
        "y": 485,
        "width": 10,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Creative",
        "x": 434,
        "y": 480,
        "width": 108,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        }
      }
    ]
  },
  "edges": [
    {
      "from": "victor",
      "to": "dorian",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "victor",
      "to": "clara",
      "fromSide": "left",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "victor",
      "to": "miriam",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "clara",
      "to": "adelaide",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "miriam",
      "to": "leoni",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "leoni",
      "to": "noa",
      "fromSide": "left",
      "toSide": "right",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "noa",
      "to": "roman",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "leoni",
      "to": "celine",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "dorian",
      "to": "elias",
      "fromSide": "right",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "elias",
      "to": "celine",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "celine",
      "to": "camille",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "elias",
      "to": "camille",
      "fromSide": "right",
      "toSide": "right",
      "mode": "bezier",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    }
  ]
}
```

## Independent social circles

Independent subgraphs share a canvas without artificial intergroup edges. The separator and headings are ordinary vector and text elements.

```diagram
{
  "title": "Independent social circles",
  "caption": "Three groups visible in the reference; no links are added between them.",
  "body": {
    "kind": "canvas",
    "width": 560,
    "height": 468,
    "children": [
      {
        "kind": "text",
        "text": "Arts and crafts",
        "x": 8,
        "y": 4,
        "width": 270,
        "style": {
          "fontSize": 15,
          "padding": 0,
          "textAlign": "start"
        }
      },
      {
        "kind": "circle",
        "id": "esme",
        "title": "Esme",
        "description": "Connected to: Owen, Isabel",
        "x": 66,
        "y": 60,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Esme",
        "x": 20,
        "y": 40,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "owen",
        "title": "Owen",
        "description": "Connected to: Esme",
        "x": 66,
        "y": 190,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Owen",
        "x": 20,
        "y": 216,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "isabel",
        "title": "Isabel",
        "description": "Connected to: Esme, Julia, Martin",
        "x": 230,
        "y": 120,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Isabel",
        "x": 122,
        "y": 151,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "julia",
        "title": "Julia",
        "description": "Connected to: Isabel",
        "x": 238,
        "y": 222,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Julia",
        "x": 192,
        "y": 248,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "martin",
        "title": "Martin",
        "description": "Connected to: Isabel, Margaret",
        "x": 398,
        "y": 60,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Martin",
        "x": 352,
        "y": 40,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "margaret",
        "title": "Margaret",
        "description": "Connected to: Martin, Jasper",
        "x": 480,
        "y": 135,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Margaret",
        "x": 364,
        "y": 149,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "jasper",
        "title": "Jasper",
        "description": "Connected to: Margaret",
        "x": 480,
        "y": 222,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Jasper",
        "x": 434,
        "y": 248,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "anton",
        "title": "Anton",
        "description": "Connected to: Irina, Dmitry",
        "x": 130,
        "y": 330,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Anton",
        "x": 84,
        "y": 310,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "irina",
        "title": "Irina",
        "description": "Connected to: Anton",
        "x": 34,
        "y": 410,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Irina",
        "x": 0,
        "y": 436,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "dmitry",
        "title": "Dmitry",
        "description": "Connected to: Anton",
        "x": 226,
        "y": 410,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Dmitry",
        "x": 180,
        "y": 436,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "kira",
        "title": "Kira",
        "description": "Connected to: Nina",
        "x": 354,
        "y": 370,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Kira",
        "x": 308,
        "y": 396,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "nina",
        "title": "Nina",
        "description": "Connected to: Kira",
        "x": 486,
        "y": 370,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Nina",
        "x": 440,
        "y": 396,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "line",
        "x": 8,
        "y": 282,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 544,
            "y": 0
          }
        ],
        "style": {
          "strokeOpacity": 0.35,
          "strokeWidth": 1
        }
      },
      {
        "kind": "text",
        "text": "Yekaterinburg",
        "x": 8,
        "y": 286,
        "width": 245,
        "style": {
          "fontSize": 14,
          "padding": 0,
          "textAlign": "start"
        }
      },
      {
        "kind": "text",
        "text": "Riga",
        "x": 308,
        "y": 286,
        "width": 244,
        "style": {
          "fontSize": 14,
          "padding": 0,
          "textAlign": "start"
        }
      }
    ]
  },
  "edges": [
    {
      "from": "esme",
      "to": "owen",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "esme",
      "to": "isabel",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "isabel",
      "to": "julia",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "isabel",
      "to": "martin",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "martin",
      "to": "margaret",
      "fromSide": "right",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "margaret",
      "to": "jasper",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "anton",
      "to": "irina",
      "fromSide": "left",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "anton",
      "to": "dmitry",
      "fromSide": "right",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "kira",
      "to": "nina",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    }
  ]
}
```

## Frost family

A family tree with shared junctions uses a `canvas`, cards and structured `path` elements. Lines run between frames instead of crossing names. Individual cards support inspection.

```diagram
{
  "title": "Frost family",
  "caption": "Illustrative family tree from the reference. T0 is the notional present; lines represent family relationships, not direction of influence.",
  "body": {
    "kind": "canvas",
    "width": 620,
    "height": 344,
    "children": [
      {
        "kind": "path",
        "id": "founders-branch",
        "x": 0,
        "y": 0,
        "commands": [
          {
            "op": "M",
            "x": 236,
            "y": 40
          },
          {
            "op": "L",
            "x": 380,
            "y": 40
          },
          {
            "op": "M",
            "x": 308,
            "y": 40
          },
          {
            "op": "L",
            "x": 308,
            "y": 102
          },
          {
            "op": "M",
            "x": 118,
            "y": 132
          },
          {
            "op": "L",
            "x": 118,
            "y": 102
          },
          {
            "op": "L",
            "x": 502,
            "y": 102
          },
          {
            "op": "L",
            "x": 502,
            "y": 132
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1.8,
          "strokeOpacity": 0.85
        }
      },
      {
        "kind": "path",
        "id": "henry-branch",
        "x": 0,
        "y": 0,
        "commands": [
          {
            "op": "M",
            "x": 186,
            "y": 164
          },
          {
            "op": "L",
            "x": 242,
            "y": 164
          },
          {
            "op": "M",
            "x": 214,
            "y": 164
          },
          {
            "op": "L",
            "x": 214,
            "y": 232
          },
          {
            "op": "M",
            "x": 128,
            "y": 264
          },
          {
            "op": "L",
            "x": 128,
            "y": 232
          },
          {
            "op": "L",
            "x": 372,
            "y": 232
          },
          {
            "op": "L",
            "x": 372,
            "y": 264
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1.8,
          "strokeOpacity": 0.85
        }
      },
      {
        "kind": "node",
        "id": "edmund",
        "title": "Edmund",
        "text": "T−99",
        "description": "First generation",
        "x": 100,
        "y": 8,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "beatrice",
        "title": "Beatrice",
        "text": "T−96",
        "description": "First generation",
        "x": 380,
        "y": 8,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "henry",
        "title": "Henry",
        "text": "64 years",
        "description": "Second generation",
        "x": 50,
        "y": 132,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "eleanor",
        "title": "Eleanor",
        "text": "62 years",
        "description": "Second generation",
        "x": 242,
        "y": 132,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "julian",
        "title": "Julian",
        "text": "60 years",
        "description": "Second generation",
        "x": 434,
        "y": 132,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "nicholas",
        "title": "Nicholas",
        "text": "35 years",
        "description": "Third generation",
        "x": 60,
        "y": 264,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "adelaide",
        "title": "Adelaide",
        "text": "31 years",
        "description": "Third generation",
        "x": 304,
        "y": 264,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#BA945B",
          "fill": "#BA945B",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      }
    ]
  }
}
```

## Mutual dependency

Opposing arrows follow separate vertical routes using transparent ports (`rect`). Their label remains between the arrows, and the third connection leaves the laboratory at the bottom.

```diagram
{
  "title": "Mutual dependency",
  "caption": "Illustrative conditions from the reference: mutual requirements of the fund and laboratory, with a separate lease constraint.",
  "body": {
    "kind": "canvas",
    "width": 580,
    "height": 378,
    "children": [
      {
        "kind": "node",
        "id": "fund",
        "title": "Funding organization",
        "text": "Requires a laboratory agreement",
        "x": 90,
        "y": 10,
        "width": 400,
        "height": 76,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "laboratory",
        "title": "Laboratory",
        "text": "Requires funding",
        "x": 90,
        "y": 158,
        "width": 400,
        "height": 76,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "landlord",
        "title": "Property owner",
        "text": "Will not extend the lease for the required term",
        "x": 34,
        "y": 300,
        "width": 512,
        "height": 68,
        "style": {
          "stroke": "#BA945B",
          "fill": "#BA945B",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "rect",
        "id": "fund-out",
        "x": 138,
        "y": 78,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "lab-in",
        "x": 138,
        "y": 158,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "lab-out",
        "x": 434,
        "y": 158,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "fund-in",
        "x": 434,
        "y": 78,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Mutual dependency",
        "x": 180,
        "y": 108,
        "width": 220,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      }
    ]
  },
  "edges": [
    {
      "from": "fund-out",
      "to": "lab-in",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    },
    {
      "from": "lab-out",
      "to": "fund-in",
      "fromSide": "top",
      "toSide": "bottom",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    },
    {
      "from": "laboratory",
      "to": "landlord",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    }
  ]
}
```

## Visual identity across a series

Independent cards connect to a wide central panel through fixed ports. Dashed lines distinguish stages from changeable characteristics; no automatic routing is required.

```diagram
{
  "title": "Visual identity across a series",
  "caption": "Conceptual model of continuity, not a confirmed sequence of future events.",
  "body": {
    "kind": "canvas",
    "width": 654,
    "height": 354,
    "children": [
      {
        "kind": "node",
        "id": "phase-0",
        "title": "Stability",
        "text": "Familiar setting",
        "x": 12,
        "y": 10,
        "width": 150,
        "height": 72,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "phase-1",
        "title": "Transition",
        "text": "New places",
        "x": 172,
        "y": 10,
        "width": 150,
        "height": 72,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "phase-2",
        "title": "Constraints",
        "text": "Different resources",
        "x": 332,
        "y": 10,
        "width": 150,
        "height": 72,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "phase-3",
        "title": "New life",
        "text": "New conditions",
        "x": 492,
        "y": 10,
        "width": 150,
        "height": 72,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "continuity",
        "title": "Personal continuity",
        "text": "Taste · knowledge · interests · relationships",
        "x": 12,
        "y": 142,
        "width": 630,
        "height": 72,
        "style": {
          "stroke": "#409D8F",
          "fill": "#409D8F",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "change-0",
        "title": "Property",
        "x": 12,
        "y": 270,
        "width": 150,
        "height": 52,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "change-1",
        "title": "Habits",
        "x": 172,
        "y": 270,
        "width": 150,
        "height": 52,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "change-2",
        "title": "Environment",
        "x": 332,
        "y": 270,
        "width": 150,
        "height": 52,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "change-3",
        "title": "Appearance",
        "x": 492,
        "y": 270,
        "width": 150,
        "height": 52,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "rect",
        "id": "continuity-in-0",
        "x": 83,
        "y": 142,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-out-0",
        "x": 83,
        "y": 206,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-in-1",
        "x": 243,
        "y": 142,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-out-1",
        "x": 243,
        "y": 206,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-in-2",
        "x": 403,
        "y": 142,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-out-2",
        "x": 403,
        "y": 206,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-in-3",
        "x": 563,
        "y": 142,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-out-3",
        "x": 563,
        "y": 206,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Changeable characteristics",
        "x": 12,
        "y": 330,
        "width": 630,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      }
    ]
  },
  "edges": [
    {
      "from": "phase-0",
      "to": "continuity-in-0",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#409D8F",
        "strokeWidth": 1.6,
        "strokeOpacity": 0.9,
        "dashed": true
      }
    },
    {
      "from": "continuity-out-0",
      "to": "change-0",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    },
    {
      "from": "phase-1",
      "to": "continuity-in-1",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#409D8F",
        "strokeWidth": 1.6,
        "strokeOpacity": 0.9,
        "dashed": true
      }
    },
    {
      "from": "continuity-out-1",
      "to": "change-1",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    },
    {
      "from": "phase-2",
      "to": "continuity-in-2",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#409D8F",
        "strokeWidth": 1.6,
        "strokeOpacity": 0.9,
        "dashed": true
      }
    },
    {
      "from": "continuity-out-2",
      "to": "change-2",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    },
    {
      "from": "phase-3",
      "to": "continuity-in-3",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#409D8F",
        "strokeWidth": 1.6,
        "strokeOpacity": 0.9,
        "dashed": true
      }
    },
    {
      "from": "continuity-out-3",
      "to": "change-3",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    }
  ]
}
```

## Adelaide's assets and available funds

Five numeric controls, computed metrics and a proportional stacked strip. Free funds cannot be negative; inconsistent cash is capped at asset value, and zero assets never cause division by zero.

```diagram
{
  "title": "Adelaide's assets and available funds",
  "caption": "Illustrative monetary model. Asset value is not the same as freely available cash.",
  "controls": [
    {
      "kind": "number",
      "id": "assets",
      "label": "Asset value",
      "min": 0,
      "max": 2000000,
      "step": 1000,
      "default": 1000000
    },
    {
      "kind": "number",
      "id": "cash",
      "label": "Available cash",
      "min": 0,
      "max": 2000000,
      "step": 1000,
      "default": 120000
    },
    {
      "kind": "number",
      "id": "obligations",
      "label": "Obligations",
      "min": 0,
      "max": 2000000,
      "step": 1000,
      "default": 35000
    },
    {
      "kind": "number",
      "id": "reserve",
      "label": "Personal reserve",
      "min": 0,
      "max": 2000000,
      "step": 1000,
      "default": 45000
    },
    {
      "kind": "number",
      "id": "project",
      "label": "Project cost",
      "min": 0,
      "max": 2000000,
      "step": 1000,
      "default": 65000
    }
  ],
  "actions": [
    {
      "id": "reset",
      "label": "Reset values",
      "updates": [
        {
          "target": "assets",
          "op": "reset"
        },
        {
          "target": "cash",
          "op": "reset"
        },
        {
          "target": "obligations",
          "op": "reset"
        },
        {
          "target": "reserve",
          "op": "reset"
        },
        {
          "target": "project",
          "op": "reset"
        }
      ]
    }
  ],
  "data": {
    "available": {
      "$op": "min",
      "args": [
        {
          "$var": "assets"
        },
        {
          "$var": "cash"
        }
      ]
    },
    "committed": {
      "$op": "add",
      "args": [
        {
          "$var": "obligations"
        },
        {
          "$var": "reserve"
        }
      ]
    },
    "reserved": {
      "$op": "min",
      "args": [
        {
          "$ref": "available"
        },
        {
          "$ref": "committed"
        }
      ]
    },
    "free": {
      "$op": "max",
      "args": [
        0,
        {
          "$op": "sub",
          "args": [
            {
              "$ref": "available"
            },
            {
              "$ref": "committed"
            }
          ]
        }
      ]
    },
    "shortfall": {
      "$op": "max",
      "args": [
        0,
        {
          "$op": "sub",
          "args": [
            {
              "$var": "project"
            },
            {
              "$ref": "free"
            }
          ]
        }
      ]
    },
    "other": {
      "$op": "sub",
      "args": [
        {
          "$var": "assets"
        },
        {
          "$ref": "available"
        }
      ]
    },
    "freeWidth": {
      "$if": {
        "$op": "gt",
        "args": [
          {
            "$var": "assets"
          },
          0
        ]
      },
      "then": {
        "$op": "mul",
        "args": [
          520,
          {
            "$op": "div",
            "args": [
              {
                "$ref": "free"
              },
              {
                "$var": "assets"
              }
            ]
          }
        ]
      },
      "else": 0
    },
    "reservedWidth": {
      "$if": {
        "$op": "gt",
        "args": [
          {
            "$var": "assets"
          },
          0
        ]
      },
      "then": {
        "$op": "mul",
        "args": [
          520,
          {
            "$op": "div",
            "args": [
              {
                "$ref": "reserved"
              },
              {
                "$var": "assets"
              }
            ]
          }
        ]
      },
      "else": 0
    },
    "otherWidth": {
      "$if": {
        "$op": "gt",
        "args": [
          {
            "$var": "assets"
          },
          0
        ]
      },
      "then": {
        "$op": "max",
        "args": [
          0,
          {
            "$op": "sub",
            "args": [
              520,
              {
                "$op": "add",
                "args": [
                  {
                    "$ref": "freeWidth"
                  },
                  {
                    "$ref": "reservedWidth"
                  }
                ]
              }
            ]
          }
        ]
      },
      "else": 0
    }
  },
  "body": {
    "kind": "column",
    "gap": 8,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "free",
            "title": "Free funds",
            "code": {
              "$format": "number",
              "value": {
                "$ref": "free"
              },
              "digits": 0
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          },
          {
            "kind": "metric",
            "id": "shortfall",
            "title": "Funding shortfall",
            "code": {
              "$format": "number",
              "value": {
                "$ref": "shortfall"
              },
              "digits": 0
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8,
              "textColor": {
                "$if": {
                  "$op": "gt",
                  "args": [
                    {
                      "$ref": "shortfall"
                    },
                    0
                  ]
                },
                "then": "#D85858",
                "else": "#459879"
              }
            }
          }
        ]
      },
      {
        "kind": "canvas",
        "width": 520,
        "height": 48,
        "children": [
          {
            "kind": "polygon",
            "id": "free-share",
            "x": 0,
            "y": 6,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": {
                  "$ref": "freeWidth"
                },
                "y": 0
              },
              {
                "x": {
                  "$ref": "freeWidth"
                },
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#6A9D89",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Free: ",
                {
                  "$format": "number",
                  "value": {
                    "$ref": "free"
                  },
                  "digits": 0
                }
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "reserved-share",
            "x": {
              "$ref": "freeWidth"
            },
            "y": 6,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": {
                  "$ref": "reservedWidth"
                },
                "y": 0
              },
              {
                "x": {
                  "$ref": "reservedWidth"
                },
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#B2945E",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Reserved: ",
                {
                  "$format": "number",
                  "value": {
                    "$ref": "reserved"
                  },
                  "digits": 0
                }
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "other-share",
            "x": {
              "$op": "add",
              "args": [
                {
                  "$ref": "freeWidth"
                },
                {
                  "$ref": "reservedWidth"
                }
              ]
            },
            "y": 6,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": {
                  "$ref": "otherWidth"
                },
                "y": 0
              },
              {
                "x": {
                  "$ref": "otherWidth"
                },
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#959BA5",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Other assets: ",
                {
                  "$format": "number",
                  "value": {
                    "$ref": "other"
                  },
                  "digits": 0
                }
              ]
            }
          },
          {
            "kind": "rect",
            "x": 0,
            "y": 29,
            "width": 10,
            "height": 10,
            "style": {
              "fill": "#6A9D89",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Free",
            "width": 150,
            "style": {
              "fontSize": 12,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 16,
            "y": 25
          },
          {
            "kind": "rect",
            "x": 156,
            "y": 29,
            "width": 10,
            "height": 10,
            "style": {
              "fill": "#B2945E",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Reserved",
            "width": 178,
            "style": {
              "fontSize": 12,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 172,
            "y": 25
          },
          {
            "kind": "rect",
            "x": 348,
            "y": 29,
            "width": 10,
            "height": 10,
            "style": {
              "fill": "#959BA5",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Other assets",
            "width": 150,
            "style": {
              "fontSize": 12,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 364,
            "y": 25
          }
        ]
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$op": "gt",
            "args": [
              {
                "$var": "cash"
              },
              {
                "$var": "assets"
              }
            ]
          },
          "then": "Cash exceeds assets: the model uses only the asset value.",
          "else": {
            "$if": {
              "$op": "gt",
              "args": [
                {
                  "$ref": "committed"
                },
                {
                  "$ref": "available"
                }
              ]
            },
            "then": "Obligations and reserve exceed available cash.",
            "else": {
              "$if": {
                "$op": "gt",
                "args": [
                  {
                    "$ref": "shortfall"
                  },
                  0
                ]
              },
              "then": "The project requires additional funds.",
              "else": "Free funds cover the project."
            }
          }
        },
        "width": 520,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        }
      }
    ]
  }
}
```

## Esme Clark's week

Six segments total exactly 168 hours. The slider divides creative time while preserving its 18-hour total.

```diagram
{
  "title": "Esme Clark's week",
  "caption": "168 hours in a week. The slider divides the remaining 18 hours without changing the total time budget.",
  "controls": [
    {
      "kind": "slider",
      "id": "bookHours",
      "label": "Hours for own book",
      "min": 0,
      "max": 18,
      "step": 1,
      "default": 10
    }
  ],
  "body": {
    "kind": "column",
    "gap": 8,
    "children": [
      {
        "kind": "canvas",
        "width": 520,
        "height": 208,
        "children": [
          {
            "kind": "polygon",
            "id": "hours-0",
            "x": 0,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 173.33333333333334,
                "y": 0
              },
              {
                "x": 173.33333333333334,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#8595AE",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Sleep",
                ": ",
                56,
                " h"
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "hours-1",
            "x": 173.33333333333334,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 117.61904761904762,
                "y": 0
              },
              {
                "x": 117.61904761904762,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#B2945E",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Paid work",
                ": ",
                38,
                " h"
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "hours-2",
            "x": 290.95238095238096,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 21.666666666666668,
                "y": 0
              },
              {
                "x": 21.666666666666668,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#959BA5",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Travel",
                ": ",
                7,
                " h"
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "hours-3",
            "x": 312.6190476190476,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 77.38095238095238,
                "y": 0
              },
              {
                "x": 77.38095238095238,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#A58CB6",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Household and duties",
                ": ",
                25,
                " h"
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "hours-4",
            "x": 390,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 74.28571428571429,
                "y": 0
              },
              {
                "x": 74.28571428571429,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#6A9D89",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Leisure and meetings",
                ": ",
                24,
                " h"
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "hours-5",
            "x": 464.2857142857143,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 55.714285714285715,
                "y": 0
              },
              {
                "x": 55.714285714285715,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#5893B0",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Creative work and commissions",
                ": ",
                18,
                " h"
              ]
            }
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 25,
            "width": 10,
            "style": {
              "fill": "#8595AE",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Sleep",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 20
          },
          {
            "kind": "text",
            "text": "56 h",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 20
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 55,
            "width": 10,
            "style": {
              "fill": "#B2945E",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Paid work",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 50
          },
          {
            "kind": "text",
            "text": "38 h",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 50
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 85,
            "width": 10,
            "style": {
              "fill": "#959BA5",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Travel",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 80
          },
          {
            "kind": "text",
            "text": "7 h",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 80
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 115,
            "width": 10,
            "style": {
              "fill": "#A58CB6",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Household and duties",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 110
          },
          {
            "kind": "text",
            "text": "25 h",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 110
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 145,
            "width": 10,
            "style": {
              "fill": "#6A9D89",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Leisure and meetings",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 140
          },
          {
            "kind": "text",
            "text": "24 h",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 140
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 175,
            "width": 10,
            "style": {
              "fill": "#5893B0",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Creative work and commissions",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 170
          },
          {
            "kind": "text",
            "text": "18 h",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 170
          }
        ]
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "own-book",
            "title": "Own book",
            "code": {
              "$concat": [
                {
                  "$format": "number",
                  "value": {
                    "$var": "bookHours"
                  },
                  "digits": 0
                },
                " h"
              ]
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          },
          {
            "kind": "metric",
            "id": "commissions",
            "title": "Commissions",
            "code": {
              "$concat": [
                {
                  "$format": "number",
                  "value": {
                    "$op": "sub",
                    "args": [
                      18,
                      {
                        "$var": "bookHours"
                      }
                    ]
                  },
                  "digits": 0
                },
                " h"
              ]
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          }
        ]
      }
    ]
  }
}
```

## Interactive chronology

A single slider recomputes nine relative dates as T0 minus an offset. Three historical events remain fixed.

```diagram
{
  "title": "Interactive chronology",
  "caption": "The notional T0 changes relative dates only. Historical dates remain fixed.",
  "controls": [
    {
      "kind": "slider",
      "id": "year",
      "label": "Notional present year T0",
      "min": 2020,
      "max": 2040,
      "step": 1,
      "default": 2034
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 590,
    "height": 555,
    "children": [
      {
        "kind": "text",
        "text": "Birth of George Bell",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 4
      },
      {
        "kind": "text",
        "text": "T−116",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 23
      },
      {
        "kind": "text",
        "id": "date-george",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              116
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 4,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Predecessor school of Aster University",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 49
      },
      {
        "kind": "text",
        "text": "T−96",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 68
      },
      {
        "kind": "text",
        "id": "date-school",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              96
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 49,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Frost family founders begin life together",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 94
      },
      {
        "kind": "text",
        "text": "T−70",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 113
      },
      {
        "kind": "text",
        "id": "date-founders",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              70
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 94,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Elias's research paper",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 139
      },
      {
        "kind": "text",
        "text": "T−30",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 158
      },
      {
        "kind": "text",
        "id": "date-paper",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              30
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 139,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Meridian Research Forum",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 184
      },
      {
        "kind": "text",
        "text": "T−28",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 203
      },
      {
        "kind": "text",
        "id": "date-forum",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              28
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 184,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Victor and Dorian meet",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 229
      },
      {
        "kind": "text",
        "text": "T−20",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 248
      },
      {
        "kind": "text",
        "id": "date-meeting",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              20
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 229,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Margaret's inheritance",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 274
      },
      {
        "kind": "text",
        "text": "T−17",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 293
      },
      {
        "kind": "text",
        "id": "date-inheritance",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              17
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 274,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Vale Institute",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 319
      },
      {
        "kind": "text",
        "text": "T−14",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 338
      },
      {
        "kind": "text",
        "id": "date-institute",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              14
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 319,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Clara and Adelaide meet",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 364
      },
      {
        "kind": "text",
        "text": "T−8",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 383
      },
      {
        "kind": "text",
        "id": "date-friends",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              8
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 364,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "line",
        "x": 4,
        "y": 412,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 582,
            "y": 0
          }
        ],
        "style": {
          "strokeOpacity": 0.4,
          "strokeWidth": 1
        }
      },
      {
        "kind": "text",
        "text": "Historical dates do not change.",
        "width": 582,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 425
      },
      {
        "kind": "text",
        "text": "Human Genome Project",
        "width": 430,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 455
      },
      {
        "kind": "text",
        "id": "history-0",
        "title": "2003",
        "width": 135,
        "x": 451,
        "y": 455,
        "style": {
          "fontSize": 14,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Financial crisis",
        "width": 430,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 483
      },
      {
        "kind": "text",
        "id": "history-1",
        "title": "2007–2009",
        "width": 135,
        "x": 451,
        "y": 483,
        "style": {
          "fontSize": 14,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "COVID-19: WHO pandemic characterization",
        "width": 430,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 511
      },
      {
        "kind": "text",
        "id": "history-2",
        "title": "2020",
        "width": 135,
        "x": 451,
        "y": 511,
        "style": {
          "fontSize": 14,
          "padding": 0,
          "textAlign": "end"
        }
      }
    ]
  }
}
```

## Comparing independent measurements

Compute the absolute difference, combined uncertainty, normalized difference and k = 2 threshold. `digits` retains a specified number of decimal places. The formula uses plain text rather than LaTeX.

```diagram
{
  "title": "Comparing independent measurements",
  "caption": "The model assumes independent uncertainties and measurement of the same quantity. It does not establish object authenticity.",
  "controls": [
    {
      "kind": "number",
      "id": "a",
      "label": "Measurement A, mm",
      "min": 0,
      "max": 1000,
      "step": 0.01,
      "default": 100.12
    },
    {
      "kind": "number",
      "id": "b",
      "label": "Measurement B, mm",
      "min": 0,
      "max": 1000,
      "step": 0.01,
      "default": 100.29
    },
    {
      "kind": "number",
      "id": "ua",
      "label": "Uncertainty A, mm",
      "min": 0,
      "max": 10,
      "step": 0.01,
      "default": 0.08
    },
    {
      "kind": "number",
      "id": "ub",
      "label": "Uncertainty B, mm",
      "min": 0,
      "max": 10,
      "step": 0.01,
      "default": 0.1
    }
  ],
  "actions": [
    {
      "id": "reset",
      "label": "Reset values",
      "updates": [
        {
          "target": "a",
          "op": "reset"
        },
        {
          "target": "b",
          "op": "reset"
        },
        {
          "target": "ua",
          "op": "reset"
        },
        {
          "target": "ub",
          "op": "reset"
        }
      ]
    }
  ],
  "data": {
    "delta": {
      "$op": "abs",
      "args": [
        {
          "$op": "sub",
          "args": [
            {
              "$var": "a"
            },
            {
              "$var": "b"
            }
          ]
        }
      ]
    },
    "combined": {
      "$op": "sqrt",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$op": "pow",
              "args": [
                {
                  "$var": "ua"
                },
                2
              ]
            },
            {
              "$op": "pow",
              "args": [
                {
                  "$var": "ub"
                },
                2
              ]
            }
          ]
        }
      ]
    },
    "limit": {
      "$op": "mul",
      "args": [
        2,
        {
          "$ref": "combined"
        }
      ]
    }
  },
  "body": {
    "kind": "column",
    "gap": 8,
    "children": [
      {
        "kind": "text",
        "title": "u_d = √(u_A² + u_B²)",
        "width": 520,
        "style": {
          "fontSize": 18,
          "padding": 8
        }
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "difference",
            "title": "Measurement difference",
            "code": {
              "$concat": [
                {
                  "$format": "number",
                  "value": {
                    "$ref": "delta"
                  },
                  "digits": 4
                },
                " mm"
              ]
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          },
          {
            "kind": "metric",
            "id": "uncertainty",
            "title": "Combined uncertainty",
            "code": {
              "$concat": [
                {
                  "$format": "number",
                  "value": {
                    "$ref": "combined"
                  },
                  "digits": 4
                },
                " mm"
              ]
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          }
        ]
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "normalized",
            "title": "Normalized difference",
            "code": {
              "$if": {
                "$op": "gt",
                "args": [
                  {
                    "$ref": "combined"
                  },
                  0
                ]
              },
              "then": {
                "$format": "number",
                "value": {
                  "$op": "div",
                  "args": [
                    {
                      "$ref": "delta"
                    },
                    {
                      "$ref": "combined"
                    }
                  ]
                },
                "digits": 3
              },
              "else": "—"
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          },
          {
            "kind": "metric",
            "id": "boundary",
            "title": "Comparison threshold (k = 2)",
            "code": {
              "$concat": [
                {
                  "$format": "number",
                  "value": {
                    "$ref": "limit"
                  },
                  "digits": 4
                },
                " mm"
              ]
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          }
        ]
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$ref": "combined"
              },
              0
            ]
          },
          "then": "Normalized difference is undefined for zero uncertainty.",
          "else": {
            "$if": {
              "$op": "lte",
              "args": [
                {
                  "$ref": "delta"
                },
                {
                  "$ref": "limit"
                }
              ]
            },
            "then": "The difference does not exceed the comparison threshold.",
            "else": "The difference exceeds the comparison threshold."
          }
        },
        "width": 520,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        }
      }
    ]
  }
}
```

## Four independent chronologies

The built-in `timeline` renders intervals on a common numeric axis. Years are illustrative positions, not established dates.

```diagram
{
  "title": "Four independent chronologies",
  "caption": "Illustrative numeric interval coordinates, not canonical dates.",
  "body": {
    "kind": "chart",
    "id": "histories",
    "chartType": "timeline",
    "width": 600,
    "height": 280,
    "xDomain": [
      1500,
      2026
    ],
    "intervals": [
      {
        "id": "history-0",
        "label": "Family",
        "start": 1500,
        "end": 2026,
        "style": {
          "fill": "#B2945E",
          "stroke": "#B2945E"
        }
      },
      {
        "id": "history-1",
        "label": "Capital",
        "start": 1600,
        "end": 2026,
        "style": {
          "fill": "#6A9D89",
          "stroke": "#6A9D89"
        }
      },
      {
        "id": "history-2",
        "label": "Vertex",
        "start": 1720,
        "end": 2026,
        "style": {
          "fill": "#A58CB6",
          "stroke": "#A58CB6"
        }
      },
      {
        "id": "history-3",
        "label": "Halyard",
        "start": 1900,
        "end": 2026,
        "style": {
          "fill": "#5893B0",
          "stroke": "#5893B0"
        }
      }
    ]
  }
}
```

## Rivals exchange roles

`interpolation: "smooth"` builds a smoothed curve through original samples without exceeding local endpoint bounds. Markers remain at the original values.

```diagram
{
  "title": "Rivals exchange roles",
  "caption": "Conceptual model, not a numerical psychological assessment.",
  "body": {
    "kind": "chart",
    "id": "rivals",
    "chartType": "line",
    "width": 600,
    "height": 300,
    "xValues": [
      "Book I",
      "I → II",
      "Book II",
      "II → III",
      "Book III"
    ],
    "yDomain": [
      0,
      10
    ],
    "interpolation": "smooth",
    "series": [
      {
        "id": "victor",
        "label": "Victor",
        "values": [
          1,
          2,
          5,
          8,
          9
        ],
        "style": {
          "stroke": "#5893B0",
          "strokeWidth": 3
        }
      },
      {
        "id": "dorian",
        "label": "Dorian",
        "values": [
          9,
          8,
          5,
          2,
          1
        ],
        "style": {
          "stroke": "#B2945E",
          "strokeWidth": 3
        }
      }
    ]
  }
}
```

## Arc of perceived control

The same mode supports `area`. Change the last sample to update the filled contour with existing vertex animation.

```diagram
{
  "title": "Arc of perceived control",
  "caption": "Illustrative literary model, not a psychological measurement.",
  "controls": [
    {
      "kind": "slider",
      "id": "recovery",
      "label": "New goal",
      "min": 3,
      "max": 9,
      "default": 6
    }
  ],
  "body": {
    "kind": "chart",
    "id": "control-arc",
    "chartType": "area",
    "width": 600,
    "height": 300,
    "xValues": [
      "Preparation",
      "Control",
      "Loss",
      "New goal"
    ],
    "yDomain": [
      0,
      10
    ],
    "interpolation": "smooth",
    "series": [
      {
        "id": "arc",
        "label": "Perceived control",
        "values": [
          4,
          9,
          1,
          {
            "$var": "recovery"
          }
        ],
        "style": {
          "stroke": "#5893B0",
          "fill": "#5893B0",
          "fillOpacity": 0.14,
          "strokeWidth": 3
        }
      }
    ]
  }
}
```

## Simple pendulum physics

Bob coordinates use `sin` and `cos` with length, time and period. Use the slider, steps or playback; the period formula updates with the model.

```diagram
{
  "title": "Simple pendulum physics",
  "caption": "Small-angle model, g = 9.81 m/s². Twelve discrete frames at 0.1 s; playback is slowed down. Between frames ordinary geometric interpolation is used, not an exact real-time solution.",
  "controls": [
    {
      "kind": "slider",
      "id": "length",
      "label": "Length of pendulum B, m",
      "min": 0.25,
      "max": 1.5,
      "step": 0.05,
      "default": 1
    },
    {
      "kind": "steps",
      "id": "frame",
      "label": "Model time",
      "default": 0,
      "options": [
        {
          "value": 0,
          "label": "0.0 s"
        },
        {
          "value": 1,
          "label": "0.1 s"
        },
        {
          "value": 2,
          "label": "0.2 s"
        },
        {
          "value": 3,
          "label": "0.3 s"
        },
        {
          "value": 4,
          "label": "0.4 s"
        },
        {
          "value": 5,
          "label": "0.5 s"
        },
        {
          "value": 6,
          "label": "0.6 s"
        },
        {
          "value": 7,
          "label": "0.7 s"
        },
        {
          "value": 8,
          "label": "0.8 s"
        },
        {
          "value": 9,
          "label": "0.9 s"
        },
        {
          "value": 10,
          "label": "1.0 s"
        },
        {
          "value": 11,
          "label": "1.1 s"
        }
      ],
      "playback": {
        "interval": 500
      }
    }
  ],
  "data": {
    "periodA": {
      "$op": "mul",
      "args": [
        6.283185307179586,
        {
          "$op": "sqrt",
          "args": [
            0.0254841997961264
          ]
        }
      ]
    },
    "periodB": {
      "$op": "mul",
      "args": [
        6.283185307179586,
        {
          "$op": "sqrt",
          "args": [
            {
              "$op": "div",
              "args": [
                {
                  "$var": "length"
                },
                9.81
              ]
            }
          ]
        }
      ]
    },
    "time": {
      "$op": "mul",
      "args": [
        {
          "$var": "frame"
        },
        0.1
      ]
    }
  },
  "actions": [
    {
      "id": "reset",
      "label": "Reset",
      "updates": [
        {
          "target": "length",
          "op": "reset"
        },
        {
          "target": "frame",
          "op": "reset"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 575,
    "height": 445,
    "children": [
      {
        "kind": "line",
        "x": 85,
        "y": 22,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 120,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 5
        }
      },
      {
        "kind": "line",
        "x": 145,
        "y": 26,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": {
              "$op": "mul",
              "args": [
                145,
                0.25
              ]
            }
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeOpacity": 0.55,
          "dashed": true,
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "polyline",
        "id": "rod-a",
        "x": 80,
        "y": 26,
        "points": [
          {
            "x": 65,
            "y": 0
          },
          {
            "x": {
              "$op": "div",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    65,
                    {
                      "$op": "sub",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            145,
                            {
                              "$op": "mul",
                              "args": [
                                {
                                  "$op": "mul",
                                  "args": [
                                    145,
                                    0.25
                                  ]
                                },
                                {
                                  "$op": "sin",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        0.22,
                                        {
                                          "$op": "cos",
                                          "args": [
                                            {
                                              "$op": "div",
                                              "args": [
                                                {
                                                  "$op": "mul",
                                                  "args": [
                                                    6.283185307179586,
                                                    {
                                                      "$ref": "time"
                                                    }
                                                  ]
                                                },
                                                {
                                                  "$ref": "periodA"
                                                }
                                              ]
                                            }
                                          ]
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        },
                        80
                      ]
                    }
                  ]
                },
                2
              ]
            },
            "y": {
              "$op": "div",
              "args": [
                {
                  "$op": "sub",
                  "args": [
                    {
                      "$op": "add",
                      "args": [
                        26,
                        {
                          "$op": "mul",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                145,
                                0.25
                              ]
                            },
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "mul",
                                  "args": [
                                    0.22,
                                    {
                                      "$op": "cos",
                                      "args": [
                                        {
                                          "$op": "div",
                                          "args": [
                                            {
                                              "$op": "mul",
                                              "args": [
                                                6.283185307179586,
                                                {
                                                  "$ref": "time"
                                                }
                                              ]
                                            },
                                            {
                                              "$ref": "periodA"
                                            }
                                          ]
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    },
                    26
                  ]
                },
                2
              ]
            }
          },
          {
            "x": {
              "$op": "sub",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    145,
                    {
                      "$op": "mul",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            145,
                            0.25
                          ]
                        },
                        {
                          "$op": "sin",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                0.22,
                                {
                                  "$op": "cos",
                                  "args": [
                                    {
                                      "$op": "div",
                                      "args": [
                                        {
                                          "$op": "mul",
                                          "args": [
                                            6.283185307179586,
                                            {
                                              "$ref": "time"
                                            }
                                          ]
                                        },
                                        {
                                          "$ref": "periodA"
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                80
              ]
            },
            "y": {
              "$op": "sub",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    26,
                    {
                      "$op": "mul",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            145,
                            0.25
                          ]
                        },
                        {
                          "$op": "cos",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                0.22,
                                {
                                  "$op": "cos",
                                  "args": [
                                    {
                                      "$op": "div",
                                      "args": [
                                        {
                                          "$op": "mul",
                                          "args": [
                                            6.283185307179586,
                                            {
                                              "$ref": "time"
                                            }
                                          ]
                                        },
                                        {
                                          "$ref": "periodA"
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                26
              ]
            }
          }
        ],
        "style": {
          "stroke": "#5893B0",
          "strokeWidth": 3
        }
      },
      {
        "kind": "circle",
        "id": "bob-a",
        "x": {
          "$op": "sub",
          "args": [
            {
              "$op": "add",
              "args": [
                145,
                {
                  "$op": "mul",
                  "args": [
                    {
                      "$op": "mul",
                      "args": [
                        145,
                        0.25
                      ]
                    },
                    {
                      "$op": "sin",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            0.22,
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "div",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        6.283185307179586,
                                        {
                                          "$ref": "time"
                                        }
                                      ]
                                    },
                                    {
                                      "$ref": "periodA"
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            12
          ]
        },
        "y": {
          "$op": "sub",
          "args": [
            {
              "$op": "add",
              "args": [
                26,
                {
                  "$op": "mul",
                  "args": [
                    {
                      "$op": "mul",
                      "args": [
                        145,
                        0.25
                      ]
                    },
                    {
                      "$op": "cos",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            0.22,
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "div",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        6.283185307179586,
                                        {
                                          "$ref": "time"
                                        }
                                      ]
                                    },
                                    {
                                      "$ref": "periodA"
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            12
          ]
        },
        "width": 24,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Pendulum A",
        "x": 25,
        "y": 260,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "id": "length-a",
        "text": {
          "$concat": [
            {
              "$format": "number",
              "value": 0.25,
              "digits": 2
            },
            " m"
          ]
        },
        "x": 25,
        "y": 286,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "id": "period-a",
        "text": {
          "$concat": [
            "T = ",
            {
              "$format": "number",
              "value": {
                "$ref": "periodA"
              },
              "digits": 2
            },
            " s"
          ]
        },
        "x": 25,
        "y": 310,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "line",
        "x": 370,
        "y": 22,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 120,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 5
        }
      },
      {
        "kind": "line",
        "x": 430,
        "y": 26,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": {
              "$op": "mul",
              "args": [
                145,
                {
                  "$var": "length"
                }
              ]
            }
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeOpacity": 0.55,
          "dashed": true,
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "polyline",
        "id": "rod-b",
        "x": 365,
        "y": 26,
        "points": [
          {
            "x": 65,
            "y": 0
          },
          {
            "x": {
              "$op": "div",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    65,
                    {
                      "$op": "sub",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            430,
                            {
                              "$op": "mul",
                              "args": [
                                {
                                  "$op": "mul",
                                  "args": [
                                    145,
                                    {
                                      "$var": "length"
                                    }
                                  ]
                                },
                                {
                                  "$op": "sin",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        0.22,
                                        {
                                          "$op": "cos",
                                          "args": [
                                            {
                                              "$op": "div",
                                              "args": [
                                                {
                                                  "$op": "mul",
                                                  "args": [
                                                    6.283185307179586,
                                                    {
                                                      "$ref": "time"
                                                    }
                                                  ]
                                                },
                                                {
                                                  "$ref": "periodB"
                                                }
                                              ]
                                            }
                                          ]
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        },
                        365
                      ]
                    }
                  ]
                },
                2
              ]
            },
            "y": {
              "$op": "div",
              "args": [
                {
                  "$op": "sub",
                  "args": [
                    {
                      "$op": "add",
                      "args": [
                        26,
                        {
                          "$op": "mul",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                145,
                                {
                                  "$var": "length"
                                }
                              ]
                            },
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "mul",
                                  "args": [
                                    0.22,
                                    {
                                      "$op": "cos",
                                      "args": [
                                        {
                                          "$op": "div",
                                          "args": [
                                            {
                                              "$op": "mul",
                                              "args": [
                                                6.283185307179586,
                                                {
                                                  "$ref": "time"
                                                }
                                              ]
                                            },
                                            {
                                              "$ref": "periodB"
                                            }
                                          ]
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    },
                    26
                  ]
                },
                2
              ]
            }
          },
          {
            "x": {
              "$op": "sub",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    430,
                    {
                      "$op": "mul",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            145,
                            {
                              "$var": "length"
                            }
                          ]
                        },
                        {
                          "$op": "sin",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                0.22,
                                {
                                  "$op": "cos",
                                  "args": [
                                    {
                                      "$op": "div",
                                      "args": [
                                        {
                                          "$op": "mul",
                                          "args": [
                                            6.283185307179586,
                                            {
                                              "$ref": "time"
                                            }
                                          ]
                                        },
                                        {
                                          "$ref": "periodB"
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                365
              ]
            },
            "y": {
              "$op": "sub",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    26,
                    {
                      "$op": "mul",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            145,
                            {
                              "$var": "length"
                            }
                          ]
                        },
                        {
                          "$op": "cos",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                0.22,
                                {
                                  "$op": "cos",
                                  "args": [
                                    {
                                      "$op": "div",
                                      "args": [
                                        {
                                          "$op": "mul",
                                          "args": [
                                            6.283185307179586,
                                            {
                                              "$ref": "time"
                                            }
                                          ]
                                        },
                                        {
                                          "$ref": "periodB"
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                26
              ]
            }
          }
        ],
        "style": {
          "stroke": "#5893B0",
          "strokeWidth": 3
        }
      },
      {
        "kind": "circle",
        "id": "bob-b",
        "x": {
          "$op": "sub",
          "args": [
            {
              "$op": "add",
              "args": [
                430,
                {
                  "$op": "mul",
                  "args": [
                    {
                      "$op": "mul",
                      "args": [
                        145,
                        {
                          "$var": "length"
                        }
                      ]
                    },
                    {
                      "$op": "sin",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            0.22,
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "div",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        6.283185307179586,
                                        {
                                          "$ref": "time"
                                        }
                                      ]
                                    },
                                    {
                                      "$ref": "periodB"
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            12
          ]
        },
        "y": {
          "$op": "sub",
          "args": [
            {
              "$op": "add",
              "args": [
                26,
                {
                  "$op": "mul",
                  "args": [
                    {
                      "$op": "mul",
                      "args": [
                        145,
                        {
                          "$var": "length"
                        }
                      ]
                    },
                    {
                      "$op": "cos",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            0.22,
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "div",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        6.283185307179586,
                                        {
                                          "$ref": "time"
                                        }
                                      ]
                                    },
                                    {
                                      "$ref": "periodB"
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            12
          ]
        },
        "width": 24,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Pendulum B",
        "x": 310,
        "y": 260,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "id": "length-b",
        "text": {
          "$concat": [
            {
              "$format": "number",
              "value": {
                "$var": "length"
              },
              "digits": 2
            },
            " m"
          ]
        },
        "x": 310,
        "y": 286,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "id": "period-b",
        "text": {
          "$concat": [
            "T = ",
            {
              "$format": "number",
              "value": {
                "$ref": "periodB"
              },
              "digits": 2
            },
            " s"
          ]
        },
        "x": 310,
        "y": 310,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "T ≈ 2π √(L/g)",
        "x": 0,
        "y": 350,
        "width": 575,
        "style": {
          "fontSize": 18,
          "padding": 0
        }
      },
      {
        "kind": "metric",
        "id": "ratio",
        "title": "Period ratio B/A",
        "code": {
          "$format": "number",
          "value": {
            "$op": "div",
            "args": [
              {
                "$ref": "periodB"
              },
              {
                "$ref": "periodA"
              }
            ]
          },
          "digits": 2
        },
        "x": 125,
        "y": 389,
        "width": 325,
        "style": {
          "fontSize": 14,
          "valueSize": 22,
          "padding": 0
        }
      }
    ]
  }
}
```

## Mirroring a plan

Cards and grids use rectangles, lines and text. A toggle changes selection coordinates and labels.

```diagram
{
  "title": "Mirroring a plan",
  "caption": "A horizontal reflection exchanges left and right columns while preserving the north direction.",
  "controls": [
    {
      "kind": "toggle",
      "id": "mirrored",
      "label": "Mirror the right plan",
      "default": true
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 540,
    "height": 215,
    "children": [
      {
        "kind": "text",
        "text": "N",
        "x": 22,
        "y": 5,
        "width": 144,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "N",
        "x": 374,
        "y": 5,
        "width": 144,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "rect",
        "x": 22,
        "y": 32,
        "width": 144,
        "height": 144,
        "style": {
          "fillOpacity": 0,
          "stroke": "#8191A3",
          "strokeWidth": 1.4
        }
      },
      {
        "kind": "line",
        "x": 94,
        "y": 32,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 144
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 22,
        "y": 104,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 144,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "text",
        "text": "R",
        "x": 22,
        "y": 52,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "S",
        "x": 94,
        "y": 52,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "Q",
        "x": 22,
        "y": 124,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "P",
        "x": 94,
        "y": 124,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "left-mark",
        "x": 38,
        "y": 48,
        "width": 40,
        "style": {
          "fillOpacity": 0,
          "stroke": "#B2945E",
          "strokeWidth": 3
        }
      },
      {
        "kind": "rect",
        "x": 374,
        "y": 32,
        "width": 144,
        "height": 144,
        "style": {
          "fillOpacity": 0,
          "stroke": "#8191A3",
          "strokeWidth": 1.4
        }
      },
      {
        "kind": "line",
        "x": 446,
        "y": 32,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 144
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 374,
        "y": 104,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 144,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$var": "mirrored"
          },
          "then": "S",
          "else": "R"
        },
        "x": 374,
        "y": 52,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$var": "mirrored"
          },
          "then": "R",
          "else": "S"
        },
        "x": 446,
        "y": 52,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$var": "mirrored"
          },
          "then": "P",
          "else": "Q"
        },
        "x": 374,
        "y": 124,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$var": "mirrored"
          },
          "then": "Q",
          "else": "P"
        },
        "x": 446,
        "y": 124,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "right-mark",
        "x": {
          "$op": "add",
          "args": [
            390,
            {
              "$if": {
                "$var": "mirrored"
              },
              "then": 72,
              "else": 0
            }
          ]
        },
        "y": 48,
        "width": 40,
        "style": {
          "fillOpacity": 0,
          "stroke": "#B2945E",
          "strokeWidth": 3
        }
      },
      {
        "kind": "line",
        "x": 218,
        "y": 104,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 104,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "polyline",
        "x": 306,
        "y": 94,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 16,
            "y": 10
          },
          {
            "x": 0,
            "y": 20
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "text",
        "text": "Source plan",
        "x": 0,
        "y": 188,
        "width": 188,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "Transformed plan",
        "x": 350,
        "y": 188,
        "width": 188,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      }
    ]
  }
}
```

## Musical intervals

Staff lines, notes and labels share one canvas using ordinary vector primitives. This is not a general-purpose music notation engine.

```diagram
{
  "title": "Musical intervals",
  "caption": "Illustrative interval cards C–D, C–E, C–F and C–G. Note height is geometric; there is no audio playback.",
  "body": {
    "kind": "canvas",
    "width": 560,
    "height": 220,
    "children": [
      {
        "kind": "rect",
        "x": 4,
        "y": 2,
        "width": 132,
        "height": 208,
        "style": {
          "radius": 12,
          "fill": "#8191A3",
          "fillOpacity": 0.08,
          "stroke": "#8191A3",
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "text",
        "text": "A",
        "x": 4,
        "y": 12,
        "width": 132,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "path",
        "x": 19,
        "y": 61,
        "commands": [
          {
            "op": "M",
            "x": 0,
            "y": 0
          },
          {
            "op": "L",
            "x": 102,
            "y": 0
          },
          {
            "op": "M",
            "x": 0,
            "y": 12
          },
          {
            "op": "L",
            "x": 102,
            "y": 12
          },
          {
            "op": "M",
            "x": 0,
            "y": 24
          },
          {
            "op": "L",
            "x": 102,
            "y": 24
          },
          {
            "op": "M",
            "x": 0,
            "y": 36
          },
          {
            "op": "L",
            "x": 102,
            "y": 36
          },
          {
            "op": "M",
            "x": 0,
            "y": 48
          },
          {
            "op": "L",
            "x": 102,
            "y": 48
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 29,
        "y": 121,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 29,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "circle",
        "x": 35,
        "y": 116,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 43,
        "y": 82,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "circle",
        "x": 82,
        "y": 92,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 90,
        "y": 58,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "text",
        "text": "C–G",
        "x": 4,
        "y": 145,
        "width": 132,
        "style": {
          "fontSize": 19,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "N",
        "x": 4,
        "y": 177,
        "width": 132,
        "style": {
          "fontSize": 18,
          "padding": 0
        }
      },
      {
        "kind": "rect",
        "x": 143,
        "y": 2,
        "width": 132,
        "height": 208,
        "style": {
          "radius": 12,
          "fill": "#8191A3",
          "fillOpacity": 0.08,
          "stroke": "#8191A3",
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "text",
        "text": "B",
        "x": 143,
        "y": 12,
        "width": 132,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "path",
        "x": 158,
        "y": 61,
        "commands": [
          {
            "op": "M",
            "x": 0,
            "y": 0
          },
          {
            "op": "L",
            "x": 102,
            "y": 0
          },
          {
            "op": "M",
            "x": 0,
            "y": 12
          },
          {
            "op": "L",
            "x": 102,
            "y": 12
          },
          {
            "op": "M",
            "x": 0,
            "y": 24
          },
          {
            "op": "L",
            "x": 102,
            "y": 24
          },
          {
            "op": "M",
            "x": 0,
            "y": 36
          },
          {
            "op": "L",
            "x": 102,
            "y": 36
          },
          {
            "op": "M",
            "x": 0,
            "y": 48
          },
          {
            "op": "L",
            "x": 102,
            "y": 48
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 168,
        "y": 121,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 29,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "circle",
        "x": 174,
        "y": 116,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 182,
        "y": 82,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "circle",
        "x": 221,
        "y": 110,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 229,
        "y": 76,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "text",
        "text": "C–D",
        "x": 143,
        "y": 145,
        "width": 132,
        "style": {
          "fontSize": 19,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "E",
        "x": 143,
        "y": 177,
        "width": 132,
        "style": {
          "fontSize": 18,
          "padding": 0
        }
      },
      {
        "kind": "rect",
        "x": 282,
        "y": 2,
        "width": 132,
        "height": 208,
        "style": {
          "radius": 12,
          "fill": "#8191A3",
          "fillOpacity": 0.08,
          "stroke": "#8191A3",
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "text",
        "text": "C",
        "x": 282,
        "y": 12,
        "width": 132,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "path",
        "x": 297,
        "y": 61,
        "commands": [
          {
            "op": "M",
            "x": 0,
            "y": 0
          },
          {
            "op": "L",
            "x": 102,
            "y": 0
          },
          {
            "op": "M",
            "x": 0,
            "y": 12
          },
          {
            "op": "L",
            "x": 102,
            "y": 12
          },
          {
            "op": "M",
            "x": 0,
            "y": 24
          },
          {
            "op": "L",
            "x": 102,
            "y": 24
          },
          {
            "op": "M",
            "x": 0,
            "y": 36
          },
          {
            "op": "L",
            "x": 102,
            "y": 36
          },
          {
            "op": "M",
            "x": 0,
            "y": 48
          },
          {
            "op": "L",
            "x": 102,
            "y": 48
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 307,
        "y": 121,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 29,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "circle",
        "x": 313,
        "y": 116,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 321,
        "y": 82,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "circle",
        "x": 360,
        "y": 98,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 368,
        "y": 64,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "text",
        "text": "C–F",
        "x": 282,
        "y": 145,
        "width": 132,
        "style": {
          "fontSize": 19,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "S",
        "x": 282,
        "y": 177,
        "width": 132,
        "style": {
          "fontSize": 18,
          "padding": 0
        }
      },
      {
        "kind": "rect",
        "x": 421,
        "y": 2,
        "width": 132,
        "height": 208,
        "style": {
          "radius": 12,
          "fill": "#8191A3",
          "fillOpacity": 0.08,
          "stroke": "#8191A3",
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "text",
        "text": "D",
        "x": 421,
        "y": 12,
        "width": 132,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "path",
        "x": 436,
        "y": 61,
        "commands": [
          {
            "op": "M",
            "x": 0,
            "y": 0
          },
          {
            "op": "L",
            "x": 102,
            "y": 0
          },
          {
            "op": "M",
            "x": 0,
            "y": 12
          },
          {
            "op": "L",
            "x": 102,
            "y": 12
          },
          {
            "op": "M",
            "x": 0,
            "y": 24
          },
          {
            "op": "L",
            "x": 102,
            "y": 24
          },
          {
            "op": "M",
            "x": 0,
            "y": 36
          },
          {
            "op": "L",
            "x": 102,
            "y": 36
          },
          {
            "op": "M",
            "x": 0,
            "y": 48
          },
          {
            "op": "L",
            "x": 102,
            "y": 48
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 446,
        "y": 121,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 29,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "circle",
        "x": 452,
        "y": 116,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 460,
        "y": 82,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "circle",
        "x": 499,
        "y": 104,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 507,
        "y": 70,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "text",
        "text": "C–E",
        "x": 421,
        "y": 145,
        "width": 132,
        "style": {
          "fontSize": 19,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "W",
        "x": 421,
        "y": 177,
        "width": 132,
        "style": {
          "fontSize": 18,
          "padding": 0
        }
      }
    ]
  }
}
```

## More examples

Sections 3.4–3.6 cover editors, memory and motion. 3.7–3.9 cover state, components and inspection. 3.12–3.14 cover collections, architecture, algorithms and trees. 3.15–3.16 cover free placement, Git-like history and connections. 3.17–3.19 cover eight chart types and embedded images. For integration outside Book, use the `@cvolo/visuals` package README and JSON Schema.
