# 3.16 Connection geometry

The optional `mode` selects a connection shape. The default `orthogonal` uses automatic orthogonal routing. `rounded` rounds corners along that route while retaining obstacle avoidance. If the route intersects a text annotation, the original clipped shaft is retained.

`straight` connects ports directly, and `bezier` uses a cubic curve. These modes do not avoid obstacles: the author is responsible for node placement. `fromSide` and `toSide` specify ports. Other edge options, including arrowheads, gaps and styles, remain available.

## Compare modes

```diagram
{
  "title": "Connection geometry",
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Mode",
      "default": 0,
      "options": [
        {
          "value": 0,
          "label": "Orthogonal"
        },
        {
          "value": 1,
          "label": "Straight"
        },
        {
          "value": 2,
          "label": "Rounded"
        },
        {
          "value": 3,
          "label": "Bezier"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 430,
    "height": 200,
    "children": [
      {
        "kind": "node",
        "id": "source",
        "title": "Source",
        "x": 16,
        "y": 16,
        "width": 116,
        "height": 52
      },
      {
        "kind": "node",
        "id": "target",
        "title": "Target",
        "x": 300,
        "y": 120,
        "width": 116,
        "height": 52
      }
    ]
  },
  "edges": [
    {
      "from": "source",
      "to": "target",
      "fromSide": "right",
      "toSide": "left",
      "mode": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "step"
            },
            0
          ]
        },
        "then": "orthogonal",
        "else": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              1
            ]
          },
          "then": "straight",
          "else": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "step"
                },
                2
              ]
            },
            "then": "rounded",
            "else": "bezier"
          }
        }
      },
      "tone": "read"
    }
  ]
}
```

## Motion and flow

Compatible unlabelled paths interpolate their coordinates. A changed command sequence or a label uses a cross-fade. Interrupted state changes start from the currently displayed geometry. A `flow` effect uses bounded samples along the curve rather than its control polygon. SVG export retains only the final state.

```diagram
{
  "title": "Flow along a curve",
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "State",
      "default": 0,
      "options": [
        {
          "value": 0,
          "label": "Ready"
        },
        {
          "value": 1,
          "label": "Transfer"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 430,
    "height": 230,
    "children": [
      {
        "kind": "node",
        "id": "from",
        "title": "Producer",
        "x": 12,
        "y": 20,
        "width": 122,
        "height": 54
      },
      {
        "kind": "node",
        "id": "to",
        "title": "Consumer",
        "x": 290,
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
          "then": 70,
          "else": 155
        },
        "width": 122,
        "height": 54
      }
    ]
  },
  "edges": [
    {
      "from": "from",
      "to": "to",
      "mode": "bezier",
      "fromSide": "right",
      "toSide": "left",
      "tone": "owner",
      "arrow": true
    }
  ],
  "motion": {
    "$if": {
      "$op": "eq",
      "args": [
        {
          "$var": "step"
        },
        1
      ]
    },
    "then": [
      {
        "kind": "flow",
        "from": "from",
        "to": "to"
      }
    ],
    "else": []
  }
}
```
