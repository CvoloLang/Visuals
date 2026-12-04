# 3.21 Справочник синтаксиса

Этот раздел — справочник декларативного формата Cvolo Visuals, а не синтаксиса языка Cvolo. JSON и TOML описывают одну модель. В Book можно использовать ограждения `diagram`, `diagram json`, `diagram toml`. Браузерный редактор доступен через верхнее меню «Редактор схем» (`/visuals/`). Вставьте в редактор содержимое ограждения без обратных кавычек. Изменения проверяются и сразу отображаются; при ошибке остаётся последняя корректная схема. Черновики форматов независимы.

## Структура документа

| Ключ | Назначение |
| --- | --- |
| `title`, `caption`, `width`, `align` | Заголовок, пояснение, предпочтительная ширина и выравнивание. |
| `body` | Корневой элемент визуального дерева; обязателен, кроме сокращённого `layout: stackFlow` с `sections`. |
| `controls`, `data`, `actions` | Состояние, именованные вычисляемые данные и переходы состояния. |
| `edges`, `motion` | Связи и семантические эффекты. |
| `style`, `styles`, `styleRef`, `styleLibrary` | Локальные и переиспользуемые стили. Внешняя библиотека разрешается хостом Book/CLI; песочница поддерживает только встроенные определения. |
| `shared` | Область синхронизации и идентификаторы общих контролов. |

Минимальные эквивалентные примеры:

```json
{
  "title": "Example",
  "body": { "kind": "node", "title": "Hello", "id": "hello" }
}
```

```toml
title = "Example"

[body]
kind = "node"
title = "Hello"
id = "hello"
```

В TOML `[body]` объявляет объект, `[[body.children]]` — один элемент массива объектов. Вложенные таблицы относятся к последнему элементу соответствующего массива. Inline tables `{ key = value }` удобны для коротких выражений и стилей. Ключи директив с `$` заключаются в кавычки. TOML не поддерживает JSON null; даты TOML и бесконечности не допускаются в модели.

## Элементы и размещение

| `kind` | Использование |
| --- | --- |
| `row`, `column`, `group`, `grid`, `cells` | Контейнеры с children; grid требует columns, cells содержит node. |
| `canvas` | Ручное размещение. Каждый непосредственный потомок требует x и y; координаты локальны, Y направлен вниз. |
| `node`, `ellipse`, `text`, `metric`, `icon`, `code`, `math` | Карточки, подписи, показатели, значки, код и формулы. |
| `space`, `divider` | Отступ и разделитель. |
| `rect`, `circle`, `line`, `polyline`, `polygon`, `path`, `arc`, `image` | Векторные примитивы и встроенные растровые изображения; circle задаётся диаметром width. |
| `bar`, `memory-layout`, `table`, `legend`, `tree` | Специализированные представления. |
| `section`, `stackFlow`, `cardRow`, `chipGrid` | Рецепты компоновки. |
| `chart` | Восемь типов графиков: line, area, bar, scatter, pie, donut, timeline, gantt. |

Указывайте стабильные уникальные id для связанных и анимируемых узлов. Контейнеры row/column/grid используют gap и align; у grid дополнительно columns. canvas не рисует рамку: добавьте отдельный rect. Общие стили включают color, fill, stroke, textColor, fillOpacity, strokeOpacity, strokeWidth, radius, fontSize, valueSize, padding, dashed, textAlign (в зависимости от kind). Стили именуются в styles, затем указываются через styleRef; локальный style имеет приоритет.

```diagram toml
title = "Connected nodes"

[styles.card]
radius = 9
stroke = "#5893B0"
fill = "#5893B0"
fillOpacity = 0.12

[body]
kind = "canvas"
width = 440
height = 130

[[body.children]]
kind = "node"
id = "a"
title = "A"
x = 10
y = 30
width = 120
styleRef = "card"

[[body.children]]
kind = "node"
id = "b"
title = "B"
x = 300
y = 30
width = 120
styleRef = "card"

[[edges]]
from = "a"
to = "b"
fromSide = "right"
toSide = "left"
mode = "straight"
arrow = true
```

Связь требует from и to с существующими id. Стороны: top, right, bottom, left; режимы straight, orthogonal, rounded, bezier. Не указывайте ссылку на canvas: он не имеет собственного id. Геометрия path задаётся структурированными командами M/L/Q/C/A/Z, а не произвольным SVG.

## Состояние, выражения и действия

Контрол хранит значение, data вычисляется из состояния, а body строится из результата. Контролы slider/number требуют min, max, default и допускают step. tabs/select/steps требуют options с label/value и default из списка; steps допускает playback. Другие виды: toggle, text, list, fields, array, matrix, bits, blocks. visibleWhen и enabledWhen принимают логические выражения. Подробности специализированных контролов — в разделах 3.4, 3.6–3.7 и 3.12.

| Директива | Назначение |
| --- | --- |
| `"$var" = "id"` | Значение контрола или локальной переменной map. |
| `"$ref" = "id"` | Вычисление записи data; циклические ссылки запрещены. |
| `"$op"`, `args` | Операция над вычисленными аргументами. |
| `"$if"`, `then`, `else` | Ленивый выбор одной ветки по boolean. |
| `"$switch"`, `cases` | Выбор ветки по значению контрола. |
| `"$map"`, `as`, `index`, `template` | Массив из шаблона; index необязателен. |
| `"$concat"` | Массив значений для текстовой конкатенации. |
| `"$format"`, `value`, `digits` | number, bytes, kib, mib, mb, percent; digits 0–6 только для number. |
| `"$fields"`, `"$fieldCode"`, `"$layout"`, `"$mask"`, `"$numbers"` | Проекции редакторов памяти и числовых данных; специальные параметры см. 3.4, 3.6–3.8. |

Операции:

| Группа | Имена и аргументы |
| --- | --- |
| Арифметика | `add`, `sub`, `mul`, `div`, `mod`, `pow`, `min`, `max` (2) |
| Математика | `sin`, `cos`, `sqrt`, `abs` (1); `linspace(start, end, count)` (2–64 samples) |
| Сравнение | `eq`, `ne`, `lt`, `lte`, `gt`, `gte` (2) |
| Логика | `and`, `or` (2), `not` (1) |
| Коллекции | `length`, `sum` (1), `at` (2), `slice` (3) |
| Битовые | `bitAnd`, `bitOr`, `bitXor`, `shiftLeft`, `shiftRight` (3), `bitNot` (2); последний аргумент — ширина 1–32 бита. |

Тригонометрия использует радианы, индексы массивов начинаются с 0. Все числа конечны и находятся в пределах безопасного числового диапазона. Операции не выполняют JavaScript и не приводят типы автоматически. and/or вычисляют оба аргумента; используйте $if для защиты от деления на ноль.

```diagram toml
title = "Computed value"

[[controls]]
kind = "slider"
id = "a"
label = "a"
min = 0
max = 10
default = 2

[data]
square = { "$op" = "pow", args = [{ "$var" = "a" }, 2] }

[[actions]]
id = "reset"
label = "Reset"
updates = [{ target = "a", op = "reset" }]

[body]
kind = "metric"
title = "a²"
code = { "$format" = "number", value = { "$ref" = "square" }, digits = 2 }
```

Действие имеет id, label и updates. Обновления: set (value), increment (необязательное value), toggle, reset, append (value), remove (index). append/remove предназначены для list, increment — для числовых контролов. enabledWhen управляет доступностью, toolbar = false скрывает кнопку. Нажатие на поддерживаемый узел с id и action вызывает это действие. Для общей синхронизации используйте shared.scope и shared.controls, причём определения общих контролов должны быть совместимы.

## Графики и анимация

Cartesian chart требует chartType, id, xValues и series. Ряд задаёт id, label, values, необязательный style. line/area принимают числовые отсчёты или категории; scatter — числовые X, bar — категории. showPoints управляет маркерами line/area, interpolation — linear/smooth. yDomain фиксирует ось Y. pie/donut используют slices, timeline/gantt — intervals. Полные контракты в 3.17–3.18.

Стабильные id обеспечивают переходы. Корневой motion описывает move, copy, swap, reveal, flow с from/to; flow допускает delay 0–400 мс. Для непрерывного движения используйте slider с playbackRate в единицах за секунду. Такие схемы сразу показывают вычисленную геометрию без дополнительного перехода. Формулу движения задаёт автор; физического решателя нет.

## Формулы LaTeX

Элемент math принимает latex — строку без разделителей $ или $$. Используйте одинарные кавычки TOML, чтобы обратные косые черты передавались без экранирования. В JSON удваивайте обратные косые черты. Формулы могут вычисляться выражением. style.fontSize задаёт базовый размер; width/height — минимальные габариты, textAlign — выравнивание.

```diagram toml
title = "Physics"

[body]
kind = "column"
gap = 18

[[body.children]]
kind = "math"
latex = 'T \approx 2\pi\sqrt{\frac{L}{g}}'
style = { fontSize = 24 }

[[body.children]]
kind = "math"
latex = 'u_d = \sqrt{u_A^2 + u_B^2}'
style = { fontSize = 24 }
```

Поддерживается ограниченное математическое подмножество TeX: группы {}, степени ^, индексы _, frac, sqrt, греческие буквы (alpha, beta, gamma, delta, epsilon, theta, lambda, mu, pi, rho, sigma, tau, phi, omega и некоторые заглавные), cdot/times/div/pm/mp, approx/le/leq/ge/geq/ne/neq, infty/partial/nabla, sum/prod/int, sin/cos/tan/log/ln/exp, стрелки rightarrow/leftarrow/to, базовые разделители. left/right принимают только ()[]|. и не масштабируют скобки. Это не полный TeX/KaTeX/MathJax: нет макросов, окружений, матриц, автоматического TeX-кернинга или вычисления формулы. Неизвестные команды вызывают диагностику. SVG содержит текст и линии; математический шрифт зависит от доступных системных шрифтов.

## Диагностика и ограничения

Справочник свойств и допустимых значений — diagram.schema.json из пакета @cvolo/visuals. Рендерер дополнительно проверяет вычисленные значения, ссылки, идентификаторы и геометрию. Песочница проверяет исходник тем же парсером и рендерером, что Book. Она проверяет значения по умолчанию и конечные варианты; произвольные положения непрерывного слайдера проверяются при взаимодействии. JSON/TOML загружаются как данные, а не как HTML или программа.

Основные лимиты: исходник 64 000 символов, развёрнутый документ 32 000 символов, до 60 элементов, 10 уровней вложенности, 40 связей, 12 контролов, 12 действий, 64 именованных записи, 48 конечных комбинаций и 128 элементов на map. Формула ограничена 512 символами и глубиной 12. Экспорт SVG — статический снимок текущего состояния. Полный синтаксис специализированных элементов и визуальные примеры находятся в разделах 3.1–3.20.
