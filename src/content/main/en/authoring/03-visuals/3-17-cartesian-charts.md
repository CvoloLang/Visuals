# 3.17 Cartesian charts

The `chart` component uses a shared coordinate system. It lowers to ordinary vector elements and supports expressions, inspection and SVG export. All values here are illustrative, not Cvolo benchmark results.

## Line chart

`xValues` defines numeric coordinates or unique string categories; all series have the same number of values. Numeric axes are linear: the distance from 8 to 16 is twice the distance from 4 to 8. Specify `yDomain` to compare states on a fixed scale.

```diagram
{
  "title": "Execution time (illustrative units)",
  "body": {
    "kind": "chart",
    "id": "timing",
    "chartType": "line",
    "xValues": [
      1,
      2,
      4,
      8,
      16
    ],
    "series": [
      {
        "id": "baseline",
        "label": "Baseline",
        "values": [
          2,
          4,
          8,
          16,
          32
        ]
      },
      {
        "id": "optimized",
        "label": "Optimized",
        "values": [
          1,
          2,
          3,
          5,
          9
        ]
      }
    ],
    "yDomain": [
      0,
      40
    ]
  }
}
```

## Area chart

`area` fills the space between the line and zero. Negative values remain below zero; the domain must include zero. Color uses ordinary style properties.

```diagram
{
  "title": "Memory change",
  "body": {
    "kind": "chart",
    "id": "memory",
    "chartType": "area",
    "xValues": [
      0,
      1,
      2,
      3,
      4,
      5
    ],
    "series": [
      {
        "id": "allocated",
        "label": "Change, KiB",
        "values": [
          0,
          8,
          12,
          4,
          -4,
          0
        ],
        "style": {
          "color": "#16A34A",
          "fill": "#16A34A"
        }
      }
    ],
    "yDomain": [
      -8,
      16
    ]
  }
}
```

## Grouped bars

`bar` places series side by side within each category. Edit Write; positive and negative bars use the same zero baseline. Click a bar to inspect its value. Series and index identifiers are stable across updates.

```diagram
{
  "title": "Adjustable resource budget",
  "body": {
    "kind": "chart",
    "id": "budget",
    "chartType": "bar",
    "xValues": [
      "Read",
      "Write",
      "Cache"
    ],
    "series": [
      {
        "id": "planned",
        "label": "Planned",
        "values": [
          6,
          6,
          6
        ]
      },
      {
        "id": "actual",
        "label": "Actual",
        "values": [
          4,
          {
            "$var": "write"
          },
          -2
        ]
      }
    ],
    "yDomain": [
      -4,
      12
    ]
  },
  "controls": [
    {
      "kind": "number",
      "id": "write",
      "label": "Write",
      "min": -4,
      "max": 12,
      "step": 1,
      "default": 4
    }
  ]
}
```

## Scatter chart

`scatter` uses numeric X coordinates, including repeated coordinates. Each point is an independent inspection target.

```diagram
{
  "title": "Latency and request size",
  "body": {
    "kind": "chart",
    "id": "latency",
    "chartType": "scatter",
    "xValues": [
      1,
      2,
      2,
      4,
      5,
      8,
      13
    ],
    "series": [
      {
        "id": "sample",
        "label": "Latency, ms",
        "values": [
          2,
          3,
          5,
          4,
          7,
          8,
          12
        ],
        "style": {
          "fill": "#A78BFA",
          "stroke": "#A78BFA"
        }
      }
    ],
    "yDomain": [
      0,
      16
    ]
  }
}
```

## Contract and limits

- Chart `id` (up to 32 characters) and each series `id` (up to 16) are required; they form stable mark identifiers.
- 1–4 series, up to 24 X values; bar and scatter charts have at most 24 marks total. Global document limits apply after lowering.
- Line and area require at least two points and strictly increasing numeric X values; bar requires categories, scatter requires numbers.
- Values must be finite numbers between −10⁹ and 10⁹. An explicit `yDomain` contains all values and, for bar and area, zero.
- Width 360–1000, height 260–600; X-axis labels are thinned to avoid overlap. Use fewer categories or a larger chart for long labels.
- `series.style` and `styleRef` support colors, stroke and fill width/opacity as applicable. Export always reflects current state. Arbitrary contour morphing is not guaranteed.
