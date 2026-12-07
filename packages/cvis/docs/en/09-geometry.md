# 9. Geometry

## 9.1. Coordinate systems

Visuals combines automatic layout and explicit geometry. Rows, columns and grids calculate child positions. A canvas instead defines a finite coordinate space. Its direct children require x and y; these properties are forbidden on elements whose parent is not a canvas. The origin is the upper-left corner, positive x points right and positive y points down. Coordinates are diagram units rather than physical screen pixels.

## 9.2. Named geometry arguments

Named arguments provide a compact way to specify geometry independently of parent context:

```cvis
diagram "Coordinate space"
{
    slider offset = 20 in 0..60;

    canvas(width: 300, height: 180)
    {
        rect block(x: offset, y: 30, width: 80, height: 48);

        circle marker(x: 210, y: 30, width: 40);

        polyline trace(x: 20, y: 100)
        {
            points = [[0, 40], [60, 0], [120, 40], [180, 0]];
        }
    }
}
```

The argument names x, y, width and height correspond exactly to model properties. Their values may be expressions. They can appear in any order, but cannot be repeated or combined with positional arguments in one declaration. A property specified in the argument list cannot be repeated in the body. Named arguments do not override the renderer's parent and dimension contracts.

Positional syntax remains supported: canvas(300, 180) supplies dimensions outside a canvas, rect(80, 40) supplies dimensions outside a canvas, circle(40) supplies its diameter outside a canvas, and two arguments on a direct canvas child supply coordinates.

## 9.3. Shapes and dimensions

rect requires width and positive height. circle uses width as its diameter and prohibits height. An arc also uses width as its diameter. Width is bounded by the model to 8–1200 units, circle and arc diameters to 8–800; positive rectangle height is 8–800. Canvas coordinates are bounded to x = 0–1200 and y = 0–800. The final layout must fit the canvas. Titles on geometry are accessible labels, not text painted inside the shape.

## 9.4. Lines and polygons

line requires exactly two points. polyline accepts 2–128 points, polygon 3–128. Polygon closes the final edge automatically. Point coordinates are local to the vector element. Literal pairs in the points property are lowered into objects with x and y; computed arrays should produce explicit point objects.

```cvis
diagram "Polygon"
{
    polygon triangle
    {
        points = [[0, 60], [40, 0], [80, 60]];
        style = { stroke = "#64748b"; fill = "#cbd5e1"; };
    }
}
```

Vector bounds are derived from points, including intentional leading space. Do not supply width or height to line, polyline or polygon.

## 9.5. Structured paths

Paths consist of structured command objects, never raw SVG path strings. M starts a subpath, L draws a line, Q a quadratic Bézier segment, C a cubic Bézier segment and Z closes the current subpath. M and L require x and y. Q additionally requires x1 and y1. C also requires x2 and y2. Z has no coordinate fields. A subpath must start with M and contain a drawing operation before closing. A path accepts 2–128 commands.

```cvis
diagram "Curve"
{
    path curve
    {
        commands = [
            { op = "M"; x = 0; y = 60; },
            { op = "Q"; x1 = 40; y1 = 0; x = 80; y = 60; }
        ];
    }
}
```

The renderer reserves the control-point hull rather than computing exact curve extrema. All point coordinates must be finite and nonnegative within the coordinate limits.

## 9.6. Arcs and angles

An arc requires width, startAngle and sweepAngle. Angles use degrees; zero points right and positive sweeps follow the clockwise direction in the screen coordinate system. startAngle is between 0 and 360, sweepAngle between -360 and 360 excluding zero. A sweep of 360 or -360 draws a complete circle.

```cvis
diagram "Arc"
{
    slider sweep = 90 in 15..360 step 15;
    arc gauge(width: 100)
    {
        startAngle = 0;
        sweepAngle = sweep;
    }
}
```

The numeric sin and cos functions use radians; convert angles explicitly if computing coordinates.

## 9.7. Connections and identity

A connection joins named elements through top, right, bottom or left anchors, for example source.right -> target.left;. It is distinct from a line with manually specified points. The renderer resolves anchors after layout. IDs must be unique; an ID remains the same when a control changes geometry. Stable IDs enable matching across renders where motion is supported.

## 9.8. Dynamic connections

Use an explicit edges expression when the set of connections changes with state. For example:

```cvis
diagram "Ownership"
{
    toggle transferred = false;
    edges = transferred ? [
        { from = "second"; to = "resource"; fromSide = "bottom"; toSide = "top"; }
    ] : [
        { from = "first"; to = "resource"; fromSide = "bottom"; toSide = "top"; }
    ];

    column
    {
        row { node first "First"; node second "Second"; }
        node resource "Resource";
    }
}
```

The expression returns an array of Visuals connection objects. Endpoints must refer to elements present in the evaluated state. Use an empty array for no connections. An edges declaration may appear only once at diagram level and cannot be mixed with arrow declarations, including connections expanded from components.

[Example](../../examples/coordinate-space.cvis) · [Previous chapter](08-elements.md) · [Contents](README.md)
