# 3.10 Стили визуализаций

Именованные стили устраняют повторение параметров оформления. `styles` задаёт локальные определения, `styleRef` выбирает одно определение, `style` переопределяет его свойства. `styleLibrary` подключает один файл из `config/visuals` с расширением `.toml` или `.json`. Имя без расширения сначала ищется в TOML, затем в JSON. Разрешение выполняется до передачи схемы движку; SVG и автономный HTML не требуют TOML-файла во время просмотра.

```toml
[styles.value]
fillOpacity = 0.12
strokeWidth = 1.5
radius = 5

[styles.padding]
fill = "#71717A20"
stroke = "#71717A"
dashed = true
radius = 3
```

## JSON-библиотека

```json
{
  "styles": {
    "value": {
      "fillOpacity": 0.12,
      "strokeWidth": 1.5,
      "radius": 5
    },
    "padding": {
      "fill": "#71717A20",
      "stroke": "#71717A",
      "dashed": true,
      "radius": 3
    }
  }
}
```

## Диаграмма с общими стилями

```diagram
{
  "title": "Переиспользуемые стили",
  "styleLibrary": "memory.toml",
  "styles": {
    "value": {
      "radius": 10
    }
  },
  "body": {
    "kind": "column",
    "gap": 14,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "node",
            "title": "Value",
            "tone": "read",
            "styleRef": "value",
            "width": 160
          },
          {
            "kind": "node",
            "title": "Value",
            "tone": "success",
            "styleRef": "value",
            "style": {
              "strokeWidth": 3
            },
            "width": 160
          }
        ]
      },
      {
        "kind": "memory-layout",
        "segments": [
          {
            "name": "Kind",
            "bytes": 1,
            "tone": "read",
            "styleRef": "value"
          },
          {
            "name": "Padding",
            "bytes": 3,
            "styleRef": "padding"
          },
          {
            "name": "Value",
            "bytes": 4,
            "tone": "success",
            "styleRef": "value"
          }
        ]
      }
    ]
  }
}
```

Порядок приоритета: стандартные параметры движка, внешняя библиотека, локальное определение с тем же именем, свойства конкретного элемента. Стили разрешаются для корня, элементов, сегментов памяти и связей. Вложенные узлы дерева также поддерживают ссылки на стиль. Это не CSS: нет наследования, селекторов и произвольных свойств. Библиотека поддерживает таблицы TOML или объект JSON `styles`. Оба формата проверяются по одинаковым правилам. Повторные определения TOML запрещены.

Для обычных контейнеров `style.padding` задаёт внутренний отступ от 0 до 80. Размеры `width`, `height`, `gap` и выравнивание `align` остаются параметрами компоновки. Семантический `tone` адаптируется к теме; явно заданные HEX-цвета одинаковы в обеих темах. Прозрачность и обводка задаются отдельно.

JSON Schema находится в `packages/visuals/diagram.schema.json`. Для отдельного JSON-файла можно указать `$schema` с относительным путём или настроить соответствие файлов в редакторе. Схема описывает авторский формат; динамические выражения, ссылки, ограничения вычислений и размеры итогового SVG дополнительно проверяются движком. Ошибки вложенных элементов содержат путь наподобие `body.children[0]`, а ошибки стилей — имя свойства. Book дополняет ошибку исходным файлом и строкой блока.

## Та же диаграмма в TOML

Формат выбирается в ограждении `diagram toml` либо `diagram json` (обычный `diagram` означает JSON). Ниже весь документ описан в TOML и использует JSON-библиотеку. Результат идентичен предыдущему примеру. Откройте исходник в меню схемы, чтобы увидеть оригинальный формат.

```diagram toml
title = "Переиспользуемые стили"
styleLibrary = "memory.json"
[styles.value]
radius = 10

[body]
kind = "column"
gap = 14

[[body.children]]
kind = "row"
gap = 12

[[body.children.children]]
kind = "node"
title = "Value"
tone = "read"
styleRef = "value"
width = 160

[[body.children.children]]
kind = "node"
title = "Value"
tone = "success"
styleRef = "value"
width = 160
style = { strokeWidth = 3 }

[[body.children]]
kind = "memory-layout"

[[body.children.segments]]
name = "Kind"
bytes = 1
tone = "read"
styleRef = "value"

[[body.children.segments]]
name = "Padding"
bytes = 3
styleRef = "padding"

[[body.children.segments]]
name = "Value"
bytes = 4
tone = "success"
styleRef = "value"
```
