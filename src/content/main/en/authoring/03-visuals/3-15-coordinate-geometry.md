# 3.15 Coordinate composition and vector primitives

Coordinate composition complements automatic `row`, `column` and `grid`. Each direct child of a `canvas` has local `x` and `y` coordinates relative to the top-left corner. Later children paint over earlier children. The container grows to fit its contents; explicit width and height are minimums.

## Branching history

A branch history requires no special Git component: lines, a cubic curve, circles and ordinary labels form a single composition.

```diagram
{
  "title": "Branching history",
  "body": {
    "kind": "canvas",
    "width": 560,
    "height": 240,
    "children": [
      {
        "kind": "text",
        "x": 15,
        "y": 8,
        "text": "main",
        "style": {
          "fontSize": 18,
          "textAlign": "start"
        }
      },
      {
        "kind": "line",
        "x": 30,
        "y": 60,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 500,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#16A34A",
          "strokeWidth": 3
        }
      },
      {
        "kind": "path",
        "x": 200,
        "y": 60,
        "commands": [
          {
            "op": "M",
            "x": 0,
            "y": 0
          },
          {
            "op": "C",
            "x1": 0,
            "y1": 65,
            "x2": 65,
            "y2": 100,
            "x": 140,
            "y": 100
          },
          {
            "op": "L",
            "x": 330,
            "y": 100
          }
        ],
        "style": {
          "stroke": "#3B82F6",
          "strokeWidth": 3
        }
      },
      {
        "kind": "circle",
        "x": 43,
        "y": 53,
        "width": 14,
        "style": {
          "fill": "#16A34A",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 118,
        "y": 53,
        "width": 14,
        "style": {
          "fill": "#16A34A",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 193,
        "y": 53,
        "width": 14,
        "style": {
          "fill": "#16A34A",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 453,
        "y": 53,
        "width": 14,
        "style": {
          "fill": "#16A34A",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 333,
        "y": 153,
        "width": 14,
        "style": {
          "fill": "#3B82F6",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 413,
        "y": 153,
        "width": 14,
        "style": {
          "fill": "#3B82F6",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 493,
        "y": 153,
        "width": 14,
        "style": {
          "fill": "#3B82F6",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "x": 320,
        "y": 18,
        "text": "Stable baseline",
        "style": {
          "textColor": "#16A34A",
          "textAlign": "start"
        }
      },
      {
        "kind": "text",
        "x": 300,
        "y": 180,
        "text": "feature/visuals",
        "style": {
          "textColor": "#3B82F6",
          "fontSize": 16,
          "textAlign": "start"
        }
      },
      {
        "kind": "polyline",
        "x": 200,
        "y": 80,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 120
          },
          {
            "x": 30,
            "y": 120
          }
        ],
        "style": {
          "dashed": true,
          "stroke": "#94A3B8"
        }
      },
      {
        "kind": "text",
        "x": 35,
        "y": 205,
        "text": "Checkpoint"
      }
    ]
  }
}
```

## Geometry and state

Lines and polylines use point arrays; polygons close automatically. Paths accept only structured M, L, Q, C and Z commands. An arc uses a diameter (`width`), start angle and sweep angle in degrees; positive angles advance clockwise from the right.

Change the line position. Its stable identifier lets the existing motion engine move it while retaining its meaning. Clicking the line opens its description. Arbitrary path-shape morphing is not part of this contract.

```diagram
{
  "title": "Moving line",
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Position",
      "default": 0,
      "options": [
        {
          "value": 0,
          "label": "Top"
        },
        {
          "value": 1,
          "label": "Bottom"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 360,
    "height": 180,
    "children": [
      {
        "kind": "rect",
        "x": 12,
        "y": 12,
        "width": 336,
        "height": 156,
        "style": {
          "radius": 8,
          "fillOpacity": 0,
          "stroke": "#94A3B8",
          "strokeOpacity": 0.5
        }
      },
      {
        "kind": "line",
        "id": "moving-line",
        "title": "Marker",
        "description": "The horizontal line keeps its identity while moving.",
        "x": 30,
        "y": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              0
            ]
          },
          "then": 40,
          "else": 140
        },
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 300,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#3B82F6",
          "strokeWidth": 4
        }
      },
      {
        "kind": "polygon",
        "x": 150,
        "y": 65,
        "points": [
          {
            "x": 30,
            "y": 0
          },
          {
            "x": 60,
            "y": 25
          },
          {
            "x": 30,
            "y": 50
          },
          {
            "x": 0,
            "y": 25
          }
        ],
        "style": {
          "fill": "#A78BFA",
          "fillOpacity": 0.2,
          "stroke": "#A78BFA"
        }
      },
      {
        "kind": "arc",
        "x": 50,
        "y": 65,
        "width": 50,
        "startAngle": 0,
        "sweepAngle": 270,
        "style": {
          "stroke": "#16A34A",
          "strokeWidth": 3
        }
      },
      {
        "kind": "polyline",
        "x": 260,
        "y": 70,
        "points": [
          {
            "x": 0,
            "y": 40
          },
          {
            "x": 20,
            "y": 0
          },
          {
            "x": 50,
            "y": 40
          }
        ],
        "style": {
          "stroke": "#F59E0B",
          "strokeWidth": 3
        }
      }
    ]
  }
}
```
