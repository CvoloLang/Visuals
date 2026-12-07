# 17. Каталог визуальных элементов

Каждый пример — самостоятельная CVIS-диаграмма. Скопируйте его в Playground или в блок `diagram cvis` в Book/Obsidian. Изменяйте значение контролов и наблюдайте результат. GitHub показывает исходный код, а не интерактивный рендеринг.

Первая часть: компоновка, данные и базовая геометрия.

## row

Горизонтальная компоновка.

```cvis
diagram "Горизонтальная компоновка"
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

Вертикальная компоновка.

```cvis
diagram "Вертикальная компоновка"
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

Группировка содержимого.

```cvis
diagram "Группировка содержимого"
{
    toggle expanded = true;
    group
    {
        children = expanded ? [{ kind = "node"; title = "A"; }, { kind = "node"; title = "B"; }] : [{ kind = "node"; title = "A"; }];
    }
}
```

## grid

Сетка.

```cvis
diagram "Сетка"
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

Последовательность ячеек.

```cvis
diagram "Последовательность ячеек"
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

Координатная компоновка.

```cvis
diagram "Координатная компоновка"
{
    slider offset = 20 in 20..180;
    canvas(width: 260, height: 100)
    {
        rect moving(x: offset, y: 20, width: 60, height: 50);
    }
}
```

## node

Узел данных.

```cvis
diagram "Узел данных"
{
    slider count = 3 in 0..10;
    node "Value"
    {
        code = formatNumber(count);
    }
}
```

## text

Динамический текст.

```cvis
diagram "Динамический текст"
{
    toggle ready = true;
    text
    {
        text = ready ? "Ready" : "Waiting";
    }
}
```

## metric

Числовой показатель.

```cvis
diagram "Числовой показатель"
{
    slider count = 3 in 0..10;
    metric "Count"
    {
        code = formatNumber(count);
    }
}
```

## bar

Индикатор прогресса.

```cvis
diagram "Индикатор прогресса"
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

Прямоугольник с изменяемым размером.

```cvis
diagram "Прямоугольник с изменяемым размером"
{
    slider size = 60 in 20..120;
    rect(width: size, height: 40);
}
```

## circle

Круг с изменяемым диаметром.

```cvis
diagram "Круг с изменяемым диаметром"
{
    slider size = 60 in 20..120;
    circle(width: size);
}
```

[Оглавление](README.md)
