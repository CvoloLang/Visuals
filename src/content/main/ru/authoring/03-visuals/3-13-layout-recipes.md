# 3.13 Шаблоны компоновки

Архитектурные схемы должны описывать иерархию, а не координаты. Четыре композиционных компонента используют обычный рендерер: `stackFlow`, `section`, `cardRow` и `chipGrid`. Они работают в JSON и TOML, в Book и в автономном экспорте.

## Многоуровневая архитектура

Концептуальная архитектура владения ниже демонстрирует компоновку, а не состояние реализации компилятора. Одна схема записана в двух форматах с эквивалентными библиотеками стилей.

### JSON

```diagram json
{
  "title": "Архитектура владения",
  "styleLibrary": "architecture.toml",
  "body": {
    "kind": "stackFlow",
    "width": 760,
    "gap": 32,
    "connector": {
      "styleRef": "connector"
    },
    "children": [
      {
        "kind": "section",
        "title": "Библиотеки",
        "subtitle": "Обычные пользовательские типы",
        "styleRef": "section",
        "align": "center",
        "children": [
          {
            "kind": "cardRow",
            "styleRef": "card",
            "items": [
              "List<T>",
              "Dictionary<K,V>",
              "CustomPool<T>"
            ]
          }
        ]
      },
      {
        "kind": "section",
        "title": "Storage abstractions",
        "subtitle": "HeapArray, внутренние storage types, будущие protocols",
        "styleRef": "section",
        "align": "center"
      },
      {
        "kind": "section",
        "title": "Lifetime primitives",
        "styleRef": "section",
        "align": "start",
        "children": [
          {
            "kind": "chipGrid",
            "columns": 3,
            "styleRef": "chip",
            "items": [
              "Initialize",
              "Move",
              "Replace",
              "Destroy",
              "Borrow",
              "IsLive"
            ]
          }
        ]
      },
      {
        "kind": "section",
        "title": "Canonical Ownership Analysis",
        "subtitle": "Places · Storage · Lifetime · Effects · Provenance",
        "styleRef": "section",
        "align": "center"
      },
      {
        "kind": "section",
        "title": "MIR → LLVM",
        "subtitle": "Конкретные операции с памятью без обязательного runtime-движка",
        "styleRef": "section",
        "align": "center"
      }
    ]
  },
  "caption": "Концептуальная архитектура, а не описание текущей реализации компилятора."
}
```

### TOML

```diagram toml
title = "Архитектура владения"
caption = "Концептуальная архитектура, а не описание текущей реализации компилятора."
styleLibrary = "architecture.json"

[body]
kind = "stackFlow"
width = 760
gap = 32
connector = { styleRef = "connector" }

[[body.children]]
kind = "section"
title = "Библиотеки"
styleRef = "section"
align = "center"
subtitle = "Обычные пользовательские типы"

[[body.children.children]]
kind = "cardRow"
styleRef = "card"
items = ["List<T>","Dictionary<K,V>","CustomPool<T>"]

[[body.children]]
kind = "section"
title = "Storage abstractions"
styleRef = "section"
align = "center"
subtitle = "HeapArray, внутренние storage types, будущие protocols"

[[body.children]]
kind = "section"
title = "Lifetime primitives"
styleRef = "section"
align = "start"

[[body.children.children]]
kind = "chipGrid"
styleRef = "chip"
columns = 3
items = ["Initialize","Move","Replace","Destroy","Borrow","IsLive"]

[[body.children]]
kind = "section"
title = "Canonical Ownership Analysis"
styleRef = "section"
align = "center"
subtitle = "Places · Storage · Lifetime · Effects · Provenance"

[[body.children]]
kind = "section"
title = "MIR → LLVM"
styleRef = "section"
align = "center"
subtitle = "Конкретные операции с памятью без обязательного runtime-движка"
```

## Конвейер

```diagram json
{
  "title": "Конвейер компилятора",
  "body": {
    "kind": "stackFlow",
    "width": 600,
    "children": [
      {
        "kind": "section",
        "title": "Parse",
        "subtitle": "Токены → синтаксическое дерево"
      },
      {
        "kind": "section",
        "title": "Analyze",
        "subtitle": "Имена · Типы · Владение",
        "tone": "owner"
      },
      {
        "kind": "section",
        "title": "Lower",
        "subtitle": "MIR"
      },
      {
        "kind": "section",
        "title": "Emit",
        "subtitle": "LLVM IR → машинный код",
        "tone": "success"
      }
    ]
  }
}
```

## Сетка возможностей

```diagram json
{
  "title": "Группы возможностей",
  "body": {
    "kind": "section",
    "title": "Подсистемы компилятора",
    "width": 680,
    "children": [
      {
        "kind": "chipGrid",
        "columns": 3,
        "items": [
          {
            "label": "Lexer",
            "tone": "read"
          },
          {
            "label": "Parser",
            "tone": "read"
          },
          {
            "label": "Types",
            "tone": "owner"
          },
          {
            "label": "Ownership",
            "tone": "owner"
          },
          {
            "label": "MIR",
            "tone": "success"
          },
          {
            "label": "LLVM",
            "tone": "success"
          },
          {
            "label": "Diagnostics",
            "tone": "write"
          }
        ]
      }
    ]
  }
}
```

## Справочник компонентов

- `stackFlow`: 1–12 дочерних `section`, необязательные `width` (минимум 760 по умолчанию), `gap` (32 по умолчанию, не меньше 24), `id`, `connector` (`tone`, `style`, `styleRef`). Стрелки между соседними секциями создаются автоматически. Для анимаций рекомендуется явно задавать ID секций; иначе ID генерируются детерминированно.
- `section`: обязательный `title`, необязательные `subtitle`, `children`, `id`, `width`, `gap`, `align`, `tone`, `style`, `styleRef`. Подзаголовок следует за дочерними элементами. Секции внутри потока растягиваются до общей ширины. Секция без дочерних элементов допустима.
- `cardRow`: 1–5 `items`, необязательные `width`, `gap`, `id`, `style`, `styleRef`. Элемент — строка или объект с `label`, необязательными `id`, `tone`, `style`, `styleRef`, `description`, `link`, `inspector`.
- `chipGrid`: тот же формат элементов, 1–24 элемента и 1–6 `columns` (по умолчанию 3). Последняя строка выровнена по левому краю. Ячейки имеют одинаковую ширину и общую высоту в пределах строки; длинная надпись может увеличить компоновку вместо обрезки.

`style` карточного контейнера задаёт общие параметры карточек, переопределяемые стилем элемента. Низкоуровневый `grid` поддерживает 1–12 колонок одинаковой ширины и согласованные строки; неполная строка сохраняет позиции колонок. Элементы, отличные от узлов, сохраняют собственные размеры. Маршрутизатор строит ортогональные пути, при необходимости ищет обход с несколькими поворотами и по возможности избегает пересечений независимых связей. Явно заданные стороны соединений сохраняются. При этом `stretch` у колонки или группы распределяет доступную ширину. Сокращённая форма корня `layout = "stackFlow"` и `sections` заменяет `body`; секции могут не указывать `kind` и использовать `rows` вместо `children`. Не смешивайте обе формы. Действуют существующие ограничения геометрии SVG и количества элементов. Мобильный интерфейс использует имеющееся масштабирование/прокрутку схем, а не отдельный движок компоновки.
