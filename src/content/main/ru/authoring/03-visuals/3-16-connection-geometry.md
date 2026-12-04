# 3.16 Геометрия соединений

Свойство `mode` выбирает форму связи. По умолчанию используется `orthogonal` — автоматический ортогональный маршрут. `rounded` скругляет повороты этого маршрута, сохраняя обход препятствий. Если маршрут пересекает текстовую аннотацию, сохраняется исходная обрезанная линия.

`straight` соединяет порты прямым отрезком, а `bezier` — кубической кривой. Эти режимы не обходят препятствия: автор отвечает за размещение узлов. Свойства `fromSide` и `toSide` определяют порты. Остальные свойства связи, включая наконечник, зазор и стиль, сохраняются.

## Сравнение режимов

```diagram
{
  "title": "Геометрия соединений",
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Режим",
      "default": 0,
      "options": [
        {
          "value": 0,
          "label": "Orthogonal"
        },
        {
          "value": 1,
          "label": "Straight"
        },
        {
          "value": 2,
          "label": "Rounded"
        },
        {
          "value": 3,
          "label": "Bezier"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 430,
    "height": 200,
    "children": [
      {
        "kind": "node",
        "id": "source",
        "title": "Источник",
        "x": 16,
        "y": 16,
        "width": 116,
        "height": 52
      },
      {
        "kind": "node",
        "id": "target",
        "title": "Приёмник",
        "x": 300,
        "y": 120,
        "width": 116,
        "height": 52
      }
    ]
  },
  "edges": [
    {
      "from": "source",
      "to": "target",
      "fromSide": "right",
      "toSide": "left",
      "mode": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "step"
            },
            0
          ]
        },
        "then": "orthogonal",
        "else": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              1
            ]
          },
          "then": "straight",
          "else": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "step"
                },
                2
              ]
            },
            "then": "rounded",
            "else": "bezier"
          }
        }
      },
      "tone": "read"
    }
  ]
}
```

## Анимация и поток

Совместимые контуры без подписей интерполируют координаты. При изменении последовательности команд или наличии подписи применяется переход с затуханием. Повторное изменение состояния начинается с текущей геометрии. Эффект `flow` использует ограниченную выборку точек кривой для движения маркера, а не её контрольный многоугольник. Экспорт SVG сохраняет только итоговое состояние.

```diagram
{
  "title": "Поток по кривой",
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Состояние",
      "default": 0,
      "options": [
        {
          "value": 0,
          "label": "Ожидание"
        },
        {
          "value": 1,
          "label": "Передача"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 430,
    "height": 230,
    "children": [
      {
        "kind": "node",
        "id": "from",
        "title": "Producer",
        "x": 12,
        "y": 20,
        "width": 122,
        "height": 54
      },
      {
        "kind": "node",
        "id": "to",
        "title": "Consumer",
        "x": 290,
        "y": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              0
            ]
          },
          "then": 70,
          "else": 155
        },
        "width": 122,
        "height": 54
      }
    ]
  },
  "edges": [
    {
      "from": "from",
      "to": "to",
      "mode": "bezier",
      "fromSide": "right",
      "toSide": "left",
      "tone": "owner",
      "arrow": true
    }
  ],
  "motion": {
    "$if": {
      "$op": "eq",
      "args": [
        {
          "$var": "step"
        },
        1
      ]
    },
    "then": [
      {
        "kind": "flow",
        "from": "from",
        "to": "to"
      }
    ],
    "else": []
  }
}
```
