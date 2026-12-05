# 13. Charts

## 13.1. Chart families

A chart is a visual element with a variant and a required identifier. CVIS supports line, area, bar, scatter, pie, donut, timeline and gantt. Each family uses different data contracts. Charts display bounded authored data, not arbitrary plotting code. Values may be computed from the current controls.

## 13.2. Cartesian charts

Line, area, bar and scatter charts use xValues and one to four numeric series. Each series must have the same length as xValues. Numeric values are bounded to ±1 billion. The general sample limit is 64; bar, scatter and categorical axes are limited to 24. Category labels must be nonempty and at most 24 characters. Use numeric axes for sampled mathematical functions.

```cvis
diagram "Functions"
{
    slider amplitude = 1 in 0..3 step 0.1;
    val samples = linspace(-6, 6, 61);

    chart line wave
    {
        xValues = samples;
        yDomain = [-3, 3];
        showPoints = false;

        series signal "Signal"
        {
            values = samples.map(x => amplitude * sin(x));
        }
    }
}
```

The series expression is evaluated for the current state. yDomain can define a fixed vertical scale. Line and area charts accept showPoints and linear or smooth interpolation. Bar and scatter reject these two properties.

## 13.3. Series declarations and identity

A series declaration accepts an optional identifier, a required quoted label, an optional named style after a colon and a property block. Existing anonymous series declarations remain valid. Generated series identifiers are s0, s1 and so on, according to declaration order. Use explicit IDs for stable identity. Labels are presentation text, not identifiers. Do not combine declarations with an explicit series array.

## 13.4. Pie and donut

These variants use slices rather than xValues and series. A slice contains a nonnegative numeric value and a label. The total must be positive. There may be one to eight slices. donut accepts holeRatio from 0.2 to 0.85.

```cvis
diagram "Allocation"
{
    slider used = 40 in 10..90 step 10;

    style Occupied
    {
        fill = "#0d9488";
    }

    chart donut allocation
    {
        holeRatio = 0.6;

        slice occupied "Used": Occupied
        {
            value = used;
        }

        slice available "Free"
        {
            value = 100 - used;
        }
    }
}
```

The two slices retain their identities as used changes. An anonymous slice receives p followed by its position in the declaration list. The optional style reference supplies paint, not dimensions. Use chart-compatible paint properties.

## 13.5. Timelines and Gantt charts

These variants use intervals. Each entry has a start; end is optional for timeline milestones but required for gantt. A supplied end must not precede start. The chart accepts one to twelve intervals and an optional numeric xDomain. The axis represents numeric units; calendar conversion is not implicit.

```cvis
diagram "Schedule"
{
    chart gantt schedule
    {
        interval build "Build"
        {
            start = 0;
            end = 3;
        }

        interval verify "Verify"
        {
            start = 3;
            end = 5;
        }
    }
}
```

Anonymous intervals receive i followed by their position.

## 13.6. Dimensions, appearance and dynamic data

Chart widths range from 360 to 1000 and heights from 260 to 600 model units. Explicit chart dimensions may use named geometry arguments; canvas children still require position. Use named or inline paint on series, slices and intervals. The compiler retains the underlying data expressions and style references. Controls and actions can change the chart data without changing its ID.

## 13.7. Validation

Chart identifiers and entry identifiers must meet the chart model's identifier rules: ASCII letter followed by letters, digits, underscores or hyphens, at most 32 characters for chart IDs and 16 for entry IDs. Entry labels contain 1–24 characters. Entry IDs must be unique within the chart. The compiler rejects mismatched declaration families and mixed array/declaration forms, then delegates remaining validation to Visuals. Charts do not support unrestricted datasets, arbitrary plotting callbacks or automatic calendar interpretation.

[Example](../../examples/allocation.cvis) · [Previous chapter](12-animation.md) · [Contents](README.md)
