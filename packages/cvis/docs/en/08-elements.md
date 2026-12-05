# 8. Visual elements

## 8.1. Element declarations

An element describes a visible object or a container. A declaration specifies its kind, optional identifier, optional label, and either a semicolon or a block. The root of a diagram is a single element or component instance. A block contains properties, children, connections or chart series as permitted by its kind.

```cvis
diagram "Elements"
{
    column
    {
        node owner "Owner"
        {
            code = "value";
            tone = "owner";
        }

        text "A descriptive label";
    }
}
```

Identifiers identify rendered elements and are not expression variables. Titles, text and code are presentation data. A quoted label becomes the text property for text, latex for math, and title for ordinary elements. Not every element supports a title.

## 8.2. Containers

row arranges children horizontally, column vertically, group groups content, grid arranges children into a specified number of columns, cells places node children together, ellipse encloses children, and canvas places children at explicit coordinates. Ordinary containers require at least one child. grid requires an integer columns value from 1 to 12. cells accepts only node children.

```cvis
diagram "Grid"
{
    grid
    {
        columns = 2;
        gap = 12;
        node "A";
        node "B";
        node "C";
        node "D";
    }
}
```

The gap specifies spacing in diagram units; align accepts start, center or end. stretch is supported by column and group. Use space or divider where appropriate.

## 8.3. Content primitives

node presents labeled data, text presents descriptive text, metric presents a title and a value, code presents a code listing, math renders a supported LaTeX formula, and icon displays a supported built-in icon. Properties differ between kinds; consult the model schema for allowed properties. Use formatNumber to turn a computed numeric value into display text.

```cvis
diagram "Metrics"
{
    slider count = 3 in 0..10;
    column
    {
        metric "Count"
        {
            code = formatNumber(count);
        }
        bar
        {
            value = count;
            max = 10;
        }
    }
}
```

A bar requires 0 <= value <= max and a positive max.

## 8.4. Geometry and compact dimensions

Outside a canvas, rect accepts width and height as two positional arguments; circle accepts its diameter as one argument. These are equivalent to setting the corresponding properties. A duplicate explicit dimension is rejected.

```cvis
diagram "Shapes"
{
    row
    {
        rect box(80, 40);
        circle dot(40);
    }
}
```

Named geometry arguments allow position and dimensions in one declaration; see [Geometry](09-geometry.md). Inside a canvas the positional pair still means x and y. Specify child dimensions in its block. canvas itself uses two dimensions outside another canvas. A rectangle needs positive dimensions; a circle uses width only. Geometric titles are accessible labels rather than painted content.

## 8.5. Structured elements

memoryLayout describes byte segments; table describes rows; legend describes labeled entries; tree describes a hierarchy; section, stackFlow, cardRow and chipGrid describe architecture layouts. These forms use the corresponding Visuals model properties. memoryLayout is lowered to memory-layout in exported JSON or TOML.

```cvis
diagram "Memory"
{
    memoryLayout
    {
        segments = [
            { name = "Value"; bytes = 4; },
            { name = "Padding"; bytes = 4; padding = true; }
        ];
    }
}
```

Vector elements include line, polyline, polygon, path and arc. image accepts supported embedded raster data and explicit dimensions. chart uses a separate variant and series declarations. The geometry and chart chapters will specify their contracts in detail.

## 8.6. Dynamic content and interaction

A children property can be computed using map and filter. Do not combine it with nested element declarations. Give dynamic records unique stable IDs when their identity matters across updates.

```cvis
diagram "Dynamic cells"
{
    slider count = 3 in 1..5;
    val values = [10, 20, 30, 40, 50];

    cells
    {
        children = slice(values, 0, count).map((item, position) => {
            kind = "node";
            id = concat("cell-", position);
            title = formatNumber(item);
        });
    }
}
```

The action property references a declared action by string ID. Interactive nodes or shapes require an explicit element ID and cannot simultaneously use inspection or link behavior. pressed is a boolean state for an action trigger. See chapter 7.

## 8.7. Validation and limits

The renderer validates each materialized element. Ordinary visual trees are limited to 60 elements and a nesting depth of 10. Element IDs must be unique, at most 64 characters, begin with an ASCII letter, and may include letters, digits, underscores, dots and hyphens. Some kinds prohibit identifiers. The renderer checks property types, allowed fields, geometry, and parent-child relationships.

CVIS does not override these contracts. Invalid runtime data is rejected rather than silently interpreted as a different visual element.

[Previous chapter](07-actions.md) · [Contents](README.md)
