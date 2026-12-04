# 3.15 Координатная компоновка и векторные примитивы

Свободная компоновка дополняет автоматические `row`, `column` и `grid`. В `canvas` каждый непосредственный дочерний элемент получает локальные координаты `x` и `y` относительно левого верхнего угла. Поздние элементы рисуются поверх ранних. Контейнер расширяется по содержимому; заданные ширина и высота являются минимумами.

## Ветвление

Для истории веток не требуется специальный Git-компонент: линии, кубическая кривая, круги и обычные подписи образуют одну композицию.

```diagram
{
  "title": "Ветвление истории",
  "body": {
    "kind": "canvas",
    "width": 560,
    "height": 240,
    "children": [
      {
        "kind": "text",
        "x": 15,
        "y": 8,
        "text": "main",
        "style": {
          "fontSize": 18,
          "textAlign": "start"
        }
      },
      {
        "kind": "line",
        "x": 30,
        "y": 60,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 500,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#16A34A",
          "strokeWidth": 3
        }
      },
      {
        "kind": "path",
        "x": 200,
        "y": 60,
        "commands": [
          {
            "op": "M",
            "x": 0,
            "y": 0
          },
          {
            "op": "C",
            "x1": 0,
            "y1": 65,
            "x2": 65,
            "y2": 100,
            "x": 140,
            "y": 100
          },
          {
            "op": "L",
            "x": 330,
            "y": 100
          }
        ],
        "style": {
          "stroke": "#3B82F6",
          "strokeWidth": 3
        }
      },
      {
        "kind": "circle",
        "x": 43,
        "y": 53,
        "width": 14,
        "style": {
          "fill": "#16A34A",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 118,
        "y": 53,
        "width": 14,
        "style": {
          "fill": "#16A34A",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 193,
        "y": 53,
        "width": 14,
        "style": {
          "fill": "#16A34A",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 453,
        "y": 53,
        "width": 14,
        "style": {
          "fill": "#16A34A",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 333,
        "y": 153,
        "width": 14,
        "style": {
          "fill": "#3B82F6",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 413,
        "y": 153,
        "width": 14,
        "style": {
          "fill": "#3B82F6",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "circle",
        "x": 493,
        "y": 153,
        "width": 14,
        "style": {
          "fill": "#3B82F6",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "x": 320,
        "y": 18,
        "text": "Стабильная основа",
        "style": {
          "textColor": "#16A34A",
          "textAlign": "start"
        }
      },
      {
        "kind": "text",
        "x": 300,
        "y": 180,
        "text": "feature/visuals",
        "style": {
          "textColor": "#3B82F6",
          "fontSize": 16,
          "textAlign": "start"
        }
      },
      {
        "kind": "polyline",
        "x": 200,
        "y": 80,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 120
          },
          {
            "x": 30,
            "y": 120
          }
        ],
        "style": {
          "dashed": true,
          "stroke": "#94A3B8"
        }
      },
      {
        "kind": "text",
        "x": 35,
        "y": 205,
        "text": "Контрольная точка"
      }
    ]
  }
}
```

## Геометрия и состояние

Линии и ломаные описываются массивом точек, многоугольники замыкаются автоматически. Контуры принимают только структурированные команды M, L, Q, C и Z. Дуга задаётся диаметром (`width`), начальным углом и углом развёртки в градусах; положительное направление — по часовой стрелке от правой стороны.

Измените положение линии. Стабильный идентификатор позволяет существующему механизму анимаций переместить её без повторного создания смысла элемента. Нажатие на линию открывает описание. Произвольная интерполяция формы контура не входит в этот контракт.

```diagram
{
  "title": "Перемещение линии",
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Положение",
      "default": 0,
      "options": [
        {
          "value": 0,
          "label": "Сверху"
        },
        {
          "value": 1,
          "label": "Снизу"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 360,
    "height": 180,
    "children": [
      {
        "kind": "rect",
        "x": 12,
        "y": 12,
        "width": 336,
        "height": 156,
        "style": {
          "radius": 8,
          "fillOpacity": 0,
          "stroke": "#94A3B8",
          "strokeOpacity": 0.5
        }
      },
      {
        "kind": "line",
        "id": "moving-line",
        "title": "Маркер",
        "description": "Горизонтальная линия сохраняет идентификатор при перемещении.",
        "x": 30,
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
          "then": 40,
          "else": 140
        },
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 300,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#3B82F6",
          "strokeWidth": 4
        }
      },
      {
        "kind": "polygon",
        "x": 150,
        "y": 65,
        "points": [
          {
            "x": 30,
            "y": 0
          },
          {
            "x": 60,
            "y": 25
          },
          {
            "x": 30,
            "y": 50
          },
          {
            "x": 0,
            "y": 25
          }
        ],
        "style": {
          "fill": "#A78BFA",
          "fillOpacity": 0.2,
          "stroke": "#A78BFA"
        }
      },
      {
        "kind": "arc",
        "x": 50,
        "y": 65,
        "width": 50,
        "startAngle": 0,
        "sweepAngle": 270,
        "style": {
          "stroke": "#16A34A",
          "strokeWidth": 3
        }
      },
      {
        "kind": "polyline",
        "x": 260,
        "y": 70,
        "points": [
          {
            "x": 0,
            "y": 40
          },
          {
            "x": 20,
            "y": 0
          },
          {
            "x": 50,
            "y": 40
          }
        ],
        "style": {
          "stroke": "#F59E0B",
          "strokeWidth": 3
        }
      }
    ]
  }
}
```
