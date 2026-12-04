# 3.18 Radial and interval charts

All four modes use `chart`, ordinary styles, state and export. These examples use illustrative data, not compiler measurements.

## Pie chart

`pie` accepts `slices`: a stable `id`, `label`, nonnegative `value` and optional style. A sector's size represents its share of the total. The legend shows values and percentages; click a sector to inspect its data.

```diagram
{
  "title": "Memory distribution, KiB",
  "body": {
    "kind": "chart",
    "id": "memory-share",
    "chartType": "pie",
    "slices": [
      {
        "id": "data",
        "label": "Data",
        "value": 48,
        "style": {
          "fill": "#2563EB"
        }
      },
      {
        "id": "code",
        "label": "Code",
        "value": 32,
        "style": {
          "fill": "#8B5CF6"
        }
      },
      {
        "id": "cache",
        "label": "Cache",
        "value": 16,
        "style": {
          "fill": "#16A34A"
        }
      },
      {
        "id": "free",
        "label": "Free",
        "value": 4,
        "style": {
          "fill": "#64748B"
        }
      }
    ]
  }
}
```

## Donut chart

`donut` adds a hole; `holeRatio` specifies the ratio of inner to outer radius (0.2–0.85, default 0.55). Change buffer occupancy with the slider. The total remains 100; at 0 or 100 the chart has a full sector and the zero category stays in the legend. The hole is genuinely transparent, not painted with a background color.

```diagram
{
  "title": "Buffer occupancy",
  "controls": [
    {
      "kind": "slider",
      "id": "used",
      "label": "Used",
      "min": 0,
      "max": 100,
      "default": 40
    }
  ],
  "body": {
    "kind": "chart",
    "id": "buffer",
    "chartType": "donut",
    "holeRatio": 0.65,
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

## Timeline

`timeline` accepts `intervals` with ID, label, `start` and optional `end`. Each entry occupies its own lane. An omitted or equal end produces a diamond milestone. A shared `xDomain` fixes the numeric scale. The author specifies the unit of time in the heading.

```diagram
{
  "title": "Object lifetimes, ms",
  "body": {
    "kind": "chart",
    "id": "lifetime",
    "chartType": "timeline",
    "xDomain": [
      0,
      100
    ],
    "intervals": [
      {
        "id": "request",
        "label": "Request",
        "start": 0,
        "end": 90,
        "style": {
          "fill": "#2563EB"
        }
      },
      {
        "id": "allocation",
        "label": "Object",
        "start": 12,
        "end": 68,
        "style": {
          "fill": "#8B5CF6"
        }
      },
      {
        "id": "borrow",
        "label": "Borrow",
        "start": 24,
        "end": 52,
        "style": {
          "fill": "#16A34A"
        }
      },
      {
        "id": "release",
        "label": "Release",
        "start": 68,
        "style": {
          "fill": "#D97706"
        }
      }
    ]
  }
}
```

## Gantt chart

`gantt` uses the same scale but requires `end > start` for every interval. Change build duration and commit the number by leaving the input: testing starts after the build, while documentation proceeds in parallel. These are authored state expressions, not an automatic task scheduler.

```diagram
{
  "title": "Project stages, days",
  "controls": [
    {
      "kind": "number",
      "id": "duration",
      "label": "Build duration",
      "min": 2,
      "max": 8,
      "default": 4
    }
  ],
  "body": {
    "kind": "chart",
    "id": "plan",
    "chartType": "gantt",
    "xDomain": [
      0,
      16
    ],
    "intervals": [
      {
        "id": "design",
        "label": "Design",
        "start": 0,
        "end": 3,
        "style": {
          "fill": "#2563EB"
        }
      },
      {
        "id": "build",
        "label": "Build",
        "start": 3,
        "end": {
          "$op": "add",
          "args": [
            3,
            {
              "$var": "duration"
            }
          ]
        },
        "style": {
          "fill": "#8B5CF6"
        }
      },
      {
        "id": "tests",
        "label": "Testing",
        "start": {
          "$op": "add",
          "args": [
            3,
            {
              "$var": "duration"
            }
          ]
        },
        "end": {
          "$op": "add",
          "args": [
            6,
            {
              "$var": "duration"
            }
          ]
        },
        "style": {
          "fill": "#16A34A"
        }
      },
      {
        "id": "docs",
        "label": "Documentation",
        "start": 4,
        "end": 9,
        "style": {
          "fill": "#D97706"
        }
      }
    ]
  }
}
```

## Limits

Radial charts accept 1–8 categories with a positive total; zero values never create fictitious sectors. Percentages are rounded to one decimal place. Contours use cubic curves with small geometric approximation error. Timelines accept 1–12 lanes and finite numeric coordinates between −10⁹ and 10⁹. Calendar parsing, automatic task dependencies and arbitrary contour morphing are outside the contract. Every visible sector and interval has a stable ID for inspection and existing transitions. Global document limits apply.
