# 17. Каталог визуальных элементов

Каждый пример — самостоятельная CVIS-диаграмма. Скопируйте его в Playground или в блок `diagram cvis` в Book/Obsidian. Изменяйте значение контролов и наблюдайте результат. GitHub показывает исходный код, а не интерактивный рендеринг.

Каталог охватывает все виды элементов грамматики CVIS и восемь типов графиков.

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


## line

Перемещение линии.

```cvis
diagram "Перемещение линии"
{
    slider offset = 20 in 20..120;
    canvas(width: 220, height: 160)
    {
        line(x: 20, y: offset)
        {
            points = [[0, 0], [180, 0]];
            style = { stroke = "#3B82F6"; strokeWidth = 3; };
        }
    }
}
```

## polyline

Изменяемая ломаная.

```cvis
diagram "Изменяемая ломаная"
{
    slider elevation = 40 in 10..80;
    canvas(width: 200, height: 120)
    {
        polyline(x: 20, y: 20)
        {
            points = [[0, 80], [80, elevation], [160, 80]];
            style = { stroke = "#16A34A"; strokeWidth = 3; };
        }
    }
}
```

## polygon

Изменяемый треугольник.

```cvis
diagram "Изменяемый треугольник"
{
    slider apex = 80 in 20..140;
    canvas(width: 200, height: 120)
    {
        polygon(x: 20, y: 20)
        {
            points = [[0, 80], [apex, 0], [160, 80]];
            style = { fill = "#A78BFA"; fillOpacity = 0.3; stroke = "#A78BFA"; };
        }
    }
}
```

## arc

Изменяемая дуга.

```cvis
diagram "Изменяемая дуга"
{
    slider angle = 180 in 30..330 step 30;
    canvas(width: 160, height: 160)
    {
        arc(x: 30, y: 30, width: 100)
        {
            startAngle = 0;
            sweepAngle = angle;
            style = { stroke = "#16A34A"; strokeWidth = 3; };
        }
    }
}
```

## path

Перемещение кривой.

```cvis
diagram "Перемещение кривой"
{
    slider offset = 20 in 20..80;
    canvas(width: 240, height: 180)
    {
        path(x: 20, y: offset)
        {
            commands = [
                { op = "M"; x = 0; y = 0; },
                { op = "C"; x1 = 50; y1 = 0; x2 = 50; y2 = 80; x = 180; y = 80; }
            ];
            style = { stroke = "#3B82F6"; strokeWidth = 3; };
        }
    }
}
```

## memoryLayout

Размер сегмента памяти.

```cvis
diagram "Размер сегмента памяти"
{
    slider size = 4 in 1..8;
    memoryLayout
    {
        segments = [
            { name = "Header"; bytes = 4; },
            { name = "Data"; bytes = size; }
        ];
    }
}
```

## chart line

Интерактивная волна.

```cvis
diagram "Интерактивная волна"
{
    slider amplitude = 2 in 1..4;
    val samples = linspace(-3, 3, 31);

    chart line wavePlot
    {
        xValues = samples;
        yDomain = [-4, 4];

        series wave "Wave"
        {
            values = samples.map(x => amplitude * sin(x));
        }
    }
}
```


## section

Архитектурная секция.

```cvis
diagram "Архитектурная секция"
{
    toggle active = true;
    section "Compiler"
    {
        subtitle = active ? "Running" : "Waiting";
        tone = active ? "success" : "neutral";
    }
}
```

## stackFlow

Конвейер.

```cvis
diagram "Конвейер"
{
    toggle active = true;
    stackFlow
    {
        section "Parse";
        section "Analyze"
        {
            tone = active ? "owner" : "neutral";
        }
        section "Emit";
    }
}
```

## cardRow

Карточки типов.

```cvis
diagram "Карточки типов"
{
    toggle expanded = true;
    cardRow
    {
        items = expanded ? ["List<T>", "Dictionary<K,V>", "Pool<T>"] : ["List<T>"];
    }
}
```

## chipGrid

Сетка возможностей.

```cvis
diagram "Сетка возможностей"
{
    slider count = 2 in 1..3;
    chipGrid
    {
        columns = count;
        items = ["Lexer", "Parser", "Types", "Ownership", "MIR", "LLVM"];
    }
}
```

## chart bar

Бюджет ресурсов.

```cvis
diagram "Бюджет ресурсов"
{
    slider used = 4 in 0..10;
    chart bar budget
    {
        xValues = ["Planned", "Actual"];
        yDomain = [0, 10];

        series usage "Units"
        {
            values = [8, used];
        }
    }
}
```

## chart donut

Заполнение буфера.

```cvis
diagram "Заполнение буфера"
{
    slider used = 40 in 0..100;
    chart donut buffer
    {
        holeRatio = 0.65;

        slice occupied "Used"
        {
            value = used;
            style = { fill = "#2563EB"; };
        }

        slice available "Free"
        {
            value = 100 - used;
            style = { fill = "#64748B"; };
        }
    }
}
```


## table

Динамическая таблица.

```cvis
diagram "Динамическая таблица"
{
    slider count = 4 in 0..10;
    table
    {
        widths = [110, 80];
        rows = [["Field", "Value"], ["Count", count]];
    }
}
```

## legend

Легенда состояния.

```cvis
diagram "Легенда состояния"
{
    toggle ready = true;
    legend
    {
        items = [
            { label = "Value"; tone = "read"; },
            { label = ready ? "Ready" : "Waiting"; tone = ready ? "success" : "neutral"; }
        ];
    }
}
```

## tree

Расширяемое дерево.

```cvis
diagram "Расширяемое дерево"
{
    toggle expanded = true;
    tree
    {
        root = {
            node = { kind = "node"; id = "root"; title = "Expression"; };
            children = expanded ? [{ node = { kind = "node"; id = "left"; title = "Left"; }; }, { node = { kind = "node"; id = "right"; title = "Right"; }; }] : [{ node = { kind = "node"; id = "left"; title = "Left"; }; }];
        };
    }
}
```

## icon

Значок состояния.

```cvis
diagram "Значок состояния"
{
    toggle ready = true;
    icon
    {
        icon = "check";
        width = 32;
        height = 32;
        tone = ready ? "success" : "neutral";
    }
}
```

## code

Динамический листинг.

```cvis
diagram "Динамический листинг"
{
    slider count = 4 in 1..8;
    code
    {
        language = "cvolo";
        code = concat("int count = ", count, ";");
    }
}
```

## math

Динамическая формула.

```cvis
diagram "Динамическая формула"
{
    slider exponent = 2 in 1..5;
    math
    {
        latex = concat("x^{", exponent, "}");
    }
}
```


## chart area

Изменение памяти.

```cvis
diagram "Изменение памяти"
{
    slider peak = 8 in 4..12;
    chart area trend
    {
        xValues = [0, 1, 2, 3];
        yDomain = [0, 16];
        series usage "Usage"
        {
            values = [0, peak, peak / 2, 0];
        }
    }
}
```

## chart scatter

Изменяемая выборка.

```cvis
diagram "Изменяемая выборка"
{
    slider sample = 4 in 1..8;
    chart scatter measurements
    {
        xValues = [1, 2, 3];
        yDomain = [0, 10];
        series values "Samples"
        {
            values = [2, sample, 6];
        }
    }
}
```

## chart pie

Распределение ресурсов.

```cvis
diagram "Распределение ресурсов"
{
    slider used = 40 in 10..90;
    chart pie distribution
    {
        slice occupied "Used"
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

## chart timeline

Время жизни объекта.

```cvis
diagram "Время жизни объекта"
{
    slider duration = 6 in 2..8;
    chart timeline lifetime
    {
        xDomain = [0, 10];
        interval allocation "Object"
        {
            start = 1;
            end = 1 + duration;
        }
    }
}
```

## chart gantt

График сборки.

```cvis
diagram "График сборки"
{
    slider duration = 4 in 2..6;
    chart gantt schedule
    {
        xDomain = [0, 12];
        interval build "Build"
        {
            start = 0;
            end = duration;
        }
        interval tests "Tests"
        {
            start = duration;
            end = duration + 3;
        }
    }
}
```


## space

Изменяемый отступ.

```cvis
diagram "Изменяемый отступ"
{
    slider spacing = 20 in 4..60;
    column
    {
        node "First";
        space
        {
            height = spacing;
        }
        node "Second";
    }
}
```

## divider

Разделитель секций.

```cvis
diagram "Разделитель секций"
{
    slider length = 120 in 80..240;
    column
    {
        node "Before";
        divider
        {
            width = length;
        }
        node "After";
    }
}
```

## ellipse

Эллиптическая группа.

```cvis
diagram "Эллиптическая группа"
{
    toggle expanded = true;
    ellipse
    {
        children = expanded ? [{ kind = "node"; title = "A"; }, { kind = "node"; title = "B"; }] : [{ kind = "node"; title = "A"; }];
    }
}
```

## image

Масштабирование изображения.

```cvis
diagram "Масштабирование изображения"
{
    control imageFit "Fit": steps
    {
        default = "contain";
        options = [
            { value = "contain"; label = "contain"; },
            { value = "cover"; label = "cover"; },
            { value = "stretch"; label = "stretch"; }
        ];
    }

    image preview(width: 180, height: 180)
    {
        src = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAABEElEQVR42u3XvQ6CMBAA4PbiW7j5MgbewrAaV2Pi7m5cjW+hz8FsdHPxIYwDCalwvV6P/g12Agq9L9crBX1/f1RJDVRh7Q9ytVmySPPnqj9+LS4BMrQ+7oJoxqcSUKeRmdDwNpN3DfmaiGSgXRB7ssKvsrEmqg9kuYlnkr+HmCZihaNdMCUkx1Q1NRrYBoWohVw1NWoi0qbR3d5Lc9ocCE3fbudror0M1Q806BUuSDBZg0dssTkmCF46dFSn6aeGJmoebcu8k6inYN9DfA2dJwiSHi8NbYIsGkdR59KgSYJkdcM06eV+m32mzEWnZT+KzNeuwAQlaMwxoQSNObLHlMWjSFZZGg0XlEzDAqXUKKW+tC11xIRjtkYAAAAASUVORK5CYII=";
        alt = "Forest landscape";
        fit = imageFit;
    }
}
```

[Оглавление](README.md)
