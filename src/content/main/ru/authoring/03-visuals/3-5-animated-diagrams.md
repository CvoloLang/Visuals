# 3.5 Анимации и инспектор

Стабильные `id` элементов сохраняют идентичность между состояниями. Узлы перемещаются и меняют размеры, а подписи движутся независимо, без растягивания. Изменившиеся подписи плавно проявляются; цвет и прозрачность заливки интерполируются, как и ширина заполнения `bar` со стабильным `id`. Новые элементы появляются, удалённые исчезают. Совместимые траектории связей интерполируются, остальные плавно сменяют друг друга. Переход длится 400 мс и учитывает системную настройку уменьшения движения. Элементы без `id` обновляются сразу.

## Связь кода и памяти


```diagram
{
  "title": "Расположение полей",
  "width": 720,
  "caption": "Учебная модель естественного выравнивания. Выбери объявление или область памяти.",
  "controls": [
    {
      "kind": "tabs",
      "id": "layout",
      "label": "Порядок полей",
      "options": [
        {
          "label": "Исходный",
          "value": "original"
        },
        {
          "label": "Оптимизированный",
          "value": "optimized"
        }
      ],
      "default": "original"
    }
  ],
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "text",
        "code": "struct Entry"
      },
      {
        "kind": "node",
        "id": "code-kind",
        "link": "kind",
        "code": "byte Kind;",
        "description": "Однобайтовый идентификатор.",
        "width": 590,
        "style": {
          "textAlign": "start",
          "fillOpacity": 0.03
        }
      },
      {
        "kind": "node",
        "id": "code-value",
        "link": "value",
        "code": "int Value;",
        "description": "Целое число с выравниванием 4.",
        "width": 590,
        "style": {
          "textAlign": "start",
          "fillOpacity": 0.03
        }
      },
      {
        "kind": "node",
        "id": "code-flags",
        "link": "flags",
        "code": "byte Flags;",
        "description": "Однобайтовые флаги.",
        "width": 590,
        "style": {
          "textAlign": "start",
          "fillOpacity": 0.03
        }
      },
      {
        "kind": "divider",
        "width": 640
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Size",
            "code": {
              "$switch": "layout",
              "cases": {
                "original": "12 B",
                "optimized": "8 B"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Padding",
            "code": {
              "$switch": "layout",
              "cases": {
                "original": "6 B",
                "optimized": "2 B"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Alignment",
            "code": "4 B",
            "width": 180,
            "style": {
              "valueSize": 24
            }
          }
        ]
      },
      {
        "kind": "memory-layout",
        "id": "layout",
        "title": "Физическое расположение",
        "width": 640,
        "scale": 48,
        "segments": {
          "$switch": "layout",
          "cases": {
            "original": [
              {
                "id": "kind",
                "name": "Kind",
                "bytes": 1,
                "tone": "read",
                "description": "Однобайтовый идентификатор.",
                "link": "kind"
              },
              {
                "id": "internal",
                "name": "Padding",
                "bytes": 3,
                "tone": "neutral",
                "description": "Выравнивание поля Value.",
                "padding": true
              },
              {
                "id": "value",
                "name": "Value",
                "bytes": 4,
                "tone": "success",
                "description": "Целое число с выравниванием 4.",
                "link": "value"
              },
              {
                "id": "flags",
                "name": "Flags",
                "bytes": 1,
                "tone": "write",
                "description": "Однобайтовые флаги.",
                "link": "flags"
              },
              {
                "id": "tail",
                "name": "Padding",
                "bytes": 3,
                "tone": "neutral",
                "description": "Округление размера структуры.",
                "padding": true
              }
            ],
            "optimized": [
              {
                "id": "value",
                "name": "Value",
                "bytes": 4,
                "tone": "success",
                "description": "Целое число с выравниванием 4.",
                "link": "value"
              },
              {
                "id": "kind",
                "name": "Kind",
                "bytes": 1,
                "tone": "read",
                "description": "Однобайтовый идентификатор.",
                "link": "kind"
              },
              {
                "id": "flags",
                "name": "Flags",
                "bytes": 1,
                "tone": "write",
                "description": "Однобайтовые флаги.",
                "link": "flags"
              },
              {
                "id": "tail",
                "name": "Padding",
                "bytes": 2,
                "tone": "neutral",
                "description": "Округление размера структуры.",
                "padding": true
              }
            ]
          }
        }
      }
    ]
  }
}
```

У узлов и сегментов `link` задаёт общую группу выделения, `description` — пояснение. Одинаковые `link` подсвечивают связанные части одной схемы; выбор осуществляется нажатием или Enter/Space. Пример показывает объявления внутри схемы, не связывает отдельные Markdown-блоки. У сегмента стабильный ключ состоит из `id` блока памяти и собственного `id`. Экспорт SVG содержит итоговое состояние и текстовые подсказки, но не анимацию.

## Появление и исчезновение

```diagram
{
  "title": "Появление и исчезновение",
  "width": 650,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Шаг",
      "options": [
        {
          "label": "До",
          "value": 0
        },
        {
          "label": "После",
          "value": 1
        }
      ],
      "default": 0
    }
  ],
  "body": {
    "$switch": "step",
    "cases": {
      "0": {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "node",
            "id": "kept",
            "title": "A",
            "width": 140,
            "tone": "owner"
          },
          {
            "kind": "node",
            "id": "removed",
            "title": "B",
            "width": 180
          }
        ]
      },
      "1": {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "node",
            "id": "new",
            "title": "C",
            "width": 140,
            "tone": "success"
          },
          {
            "kind": "node",
            "id": "kept",
            "title": "A",
            "width": 240,
            "tone": "owner"
          }
        ]
      }
    }
  }
}
```


## Непрерывное время

Для физической модели или вычисляемого движения используй числовой `slider` с `playbackRate`. Значение задаёт скорость изменения переменной в единицах за секунду (от 0,001 до 1000). Браузер вычисляет время по `requestAnimationFrame`, а не по количеству выполненных кадров. Визуализация с таким контролом отображает вычисленное состояние сразу, без дополнительной интерполяции.

```toml
[[controls]]
kind = "slider"
id = "time"
label = "Время, с"
min = 0
max = 60
step = 0.001
default = 0
playbackRate = 1
```

Это фрагмент объявления контрола, а не самостоятельная диаграмма. Воспроизведение запускается пользователем и останавливается на максимуме; ручная перемотка или действие останавливает его. SVG содержит снимок текущего состояния. Полный пример двух маятников и переиспользуемых TOML-шаблонов находится в галерее (3.20). Для физических моделей автор задаёт формулу движения: движок не решает дифференциальные уравнения и не моделирует столкновения.
