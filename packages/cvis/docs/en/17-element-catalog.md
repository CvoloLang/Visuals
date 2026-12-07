# 17. Visual element catalog

Each example is a standalone CVIS diagram. Paste it into the Playground or a `diagram cvis` fence in Book/Obsidian. Change the controls to observe the result. GitHub displays source rather than an interactive rendering.

Part one: layout, data and basic geometry.

## row

Horizontal layout.

```cvis
diagram "Horizontal layout"
{
    slider spacing = 12 in 4..32;
    row
    {
        gap = spacing;
        node "A";
        node "B";
    }
}
```

## column

Vertical layout.

```cvis
diagram "Vertical layout"
{
    slider spacing = 12 in 4..32;
    column
    {
        gap = spacing;
        node "A";
        node "B";
    }
}
```

## group

Grouped content.

```cvis
diagram "Grouped content"
{
    toggle expanded = true;
    group
    {
        children = expanded ? [{ kind = "node"; title = "A"; }, { kind = "node"; title = "B"; }] : [{ kind = "node"; title = "A"; }];
    }
}
```

## grid

Grid layout.

```cvis
diagram "Grid layout"
{
    slider count = 2 in 1..4;
    grid
    {
        columns = count;
        gap = 10;
        node "A";
        node "B";
        node "C";
        node "D";
    }
}
```

## cells

Cell sequence.

```cvis
diagram "Cell sequence"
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

## canvas

Coordinate layout.

```cvis
diagram "Coordinate layout"
{
    slider offset = 20 in 20..180;
    canvas(width: 260, height: 100)
    {
        rect moving(x: offset, y: 20, width: 60, height: 50);
    }
}
```

## node

Data node.

```cvis
diagram "Data node"
{
    slider count = 3 in 0..10;
    node "Value"
    {
        code = formatNumber(count);
    }
}
```

## text

Dynamic text.

```cvis
diagram "Dynamic text"
{
    toggle ready = true;
    text
    {
        text = ready ? "Ready" : "Waiting";
    }
}
```

## metric

Numeric metric.

```cvis
diagram "Numeric metric"
{
    slider count = 3 in 0..10;
    metric "Count"
    {
        code = formatNumber(count);
    }
}
```

## bar

Progress bar.

```cvis
diagram "Progress bar"
{
    slider count = 3 in 0..10;
    bar
    {
        value = count;
        max = 10;
    }
}
```

## rect

Resizable rectangle.

```cvis
diagram "Resizable rectangle"
{
    slider size = 60 in 20..120;
    rect(width: size, height: 40);
}
```

## circle

Resizable circle.

```cvis
diagram "Resizable circle"
{
    slider size = 60 in 20..120;
    circle(width: size);
}
```

[Contents](README.md)
