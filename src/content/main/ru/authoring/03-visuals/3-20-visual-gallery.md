# 3.20 Галерея визуализаций

Эта глава объединяет возможности библиотеки в законченных примерах. Все схемы декларативны: отдельные движки для UML, последовательностей, автоматов и панелей не нужны. Откройте «Посмотреть исходник» в меню каждой схемы, чтобы получить её JSON, и экспортируйте текущее состояние в SVG.

## Автомат состояний

Нажимайте на следующее доступное состояние: ожидание → выполнение → завершено → ожидание. Скрытый `tabs` хранит состояние; три действия проверяют допустимость перехода, а `pressed` выделяет текущее состояние. Это конечный автомат, описанный обычными узлами и связями, а не встроенный процессор автоматов.

```diagram
{
  "title": "Автомат состояний задачи",
  "controls": [
    {
      "kind": "tabs",
      "id": "state",
      "label": "Состояние",
      "default": "idle",
      "visibleWhen": false,
      "options": [
        {
          "value": "idle",
          "label": "Ожидание"
        },
        {
          "value": "running",
          "label": "Выполнение"
        },
        {
          "value": "done",
          "label": "Завершено"
        }
      ]
    }
  ],
  "actions": [
    {
      "id": "go-idle",
      "label": "Ожидание",
      "toolbar": false,
      "enabledWhen": {
        "$op": "eq",
        "args": [
          {
            "$var": "state"
          },
          "done"
        ]
      },
      "updates": [
        {
          "target": "state",
          "op": "set",
          "value": "idle"
        }
      ]
    },
    {
      "id": "go-running",
      "label": "Выполнение",
      "toolbar": false,
      "enabledWhen": {
        "$op": "eq",
        "args": [
          {
            "$var": "state"
          },
          "idle"
        ]
      },
      "updates": [
        {
          "target": "state",
          "op": "set",
          "value": "running"
        }
      ]
    },
    {
      "id": "go-done",
      "label": "Завершено",
      "toolbar": false,
      "enabledWhen": {
        "$op": "eq",
        "args": [
          {
            "$var": "state"
          },
          "running"
        ]
      },
      "updates": [
        {
          "target": "state",
          "op": "set",
          "value": "done"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 510,
    "height": 235,
    "children": [
      {
        "kind": "node",
        "id": "idle",
        "title": "Ожидание",
        "x": 12,
        "y": 20,
        "width": 130,
        "height": 56,
        "tone": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "idle"
            ]
          },
          "then": "owner",
          "else": "neutral"
        },
        "style": {
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "state"
                },
                "idle"
              ]
            },
            "then": 0.28,
            "else": 0.06
          }
        },
        "action": "go-idle",
        "pressed": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "idle"
          ]
        }
      },
      {
        "kind": "node",
        "id": "running",
        "title": "Выполнение",
        "x": 190,
        "y": 145,
        "width": 130,
        "height": 56,
        "tone": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "running"
            ]
          },
          "then": "owner",
          "else": "neutral"
        },
        "style": {
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "state"
                },
                "running"
              ]
            },
            "then": 0.28,
            "else": 0.06
          }
        },
        "action": "go-running",
        "pressed": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "running"
          ]
        }
      },
      {
        "kind": "node",
        "id": "done",
        "title": "Завершено",
        "x": 368,
        "y": 20,
        "width": 130,
        "height": 56,
        "tone": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "done"
            ]
          },
          "then": "owner",
          "else": "neutral"
        },
        "style": {
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "state"
                },
                "done"
              ]
            },
            "then": 0.28,
            "else": 0.06
          }
        },
        "action": "go-done",
        "pressed": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "done"
          ]
        }
      }
    ]
  },
  "edges": [
    {
      "from": "idle",
      "to": "running",
      "mode": "bezier",
      "fromSide": "bottom",
      "toSide": "left",
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "idle"
          ]
        },
        "then": "owner",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "idle"
            ]
          },
          "then": 1,
          "else": 0.35
        }
      }
    },
    {
      "from": "running",
      "to": "done",
      "mode": "bezier",
      "fromSide": "right",
      "toSide": "bottom",
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "running"
          ]
        },
        "then": "owner",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "running"
            ]
          },
          "then": 1,
          "else": 0.35
        }
      }
    },
    {
      "from": "done",
      "to": "idle",
      "mode": "straight",
      "fromSide": "left",
      "toSide": "right",
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "state"
            },
            "done"
          ]
        },
        "then": "owner",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "state"
              },
              "done"
            ]
          },
          "then": 1,
          "else": 0.35
        }
      }
    }
  ]
}
```

## Диаграмма последовательностей

Три вертикальные линии обозначают участников, четыре направленных сообщения — порядок обмена. Выбирайте шаг или включите воспроизведение. Прозрачные прямоугольники задают порты сообщений; явная координатная компоновка гарантирует горизонтальные связи. Шаги показывают заранее определённую последовательность, не исполняя запросы. При смене шага импульс проходит вдоль выбранного сообщения от отправителя к получателю; неподвижные порты позволяют начать анимацию сразу.

```diagram
{
  "title": "Последовательность запроса",
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Сообщение",
      "default": 0,
      "options": [
        {
          "value": 0,
          "label": "Запрос"
        },
        {
          "value": 1,
          "label": "Чтение"
        },
        {
          "value": 2,
          "label": "Результат"
        },
        {
          "value": 3,
          "label": "Ответ"
        }
      ],
      "playback": {
        "interval": 1000
      }
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 540,
    "height": 320,
    "children": [
      {
        "kind": "node",
        "title": "Client",
        "x": 14,
        "y": 8,
        "width": 120,
        "height": 44
      },
      {
        "kind": "line",
        "x": 74,
        "y": 52,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 256
          }
        ],
        "style": {
          "dashed": true,
          "strokeOpacity": 0.4
        }
      },
      {
        "kind": "node",
        "title": "Service",
        "x": 210,
        "y": 8,
        "width": 120,
        "height": 44
      },
      {
        "kind": "line",
        "x": 270,
        "y": 52,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 256
          }
        ],
        "style": {
          "dashed": true,
          "strokeOpacity": 0.4
        }
      },
      {
        "kind": "node",
        "title": "Storage",
        "x": 406,
        "y": 8,
        "width": 120,
        "height": 44
      },
      {
        "kind": "line",
        "x": 466,
        "y": 52,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 256
          }
        ],
        "style": {
          "dashed": true,
          "strokeOpacity": 0.4
        }
      },
      {
        "kind": "rect",
        "id": "msg-0-a",
        "x": 70,
        "y": 86,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "msg-0-b",
        "x": 266,
        "y": 86,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "x": 107,
        "y": 64,
        "width": 130,
        "text": "Get()",
        "style": {
          "fontSize": 12
        }
      },
      {
        "kind": "rect",
        "id": "msg-1-a",
        "x": 266,
        "y": 148,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "msg-1-b",
        "x": 462,
        "y": 148,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "x": 303,
        "y": 126,
        "width": 130,
        "text": "Read()",
        "style": {
          "fontSize": 12
        }
      },
      {
        "kind": "rect",
        "id": "msg-2-a",
        "x": 462,
        "y": 210,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "msg-2-b",
        "x": 266,
        "y": 210,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "x": 303,
        "y": 188,
        "width": 130,
        "text": "Data",
        "style": {
          "fontSize": 12
        }
      },
      {
        "kind": "rect",
        "id": "msg-3-a",
        "x": 266,
        "y": 272,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "msg-3-b",
        "x": 70,
        "y": 272,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "x": 107,
        "y": 250,
        "width": 130,
        "text": "OK",
        "style": {
          "fontSize": 12
        }
      }
    ]
  },
  "edges": [
    {
      "from": "msg-0-a",
      "to": "msg-0-b",
      "mode": "straight",
      "fromSide": "right",
      "toSide": "left",
      "gap": 0,
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "step"
            },
            0
          ]
        },
        "then": "read",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              0
            ]
          },
          "then": 1,
          "else": 0.32
        },
        "strokeWidth": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              0
            ]
          },
          "then": 2.5,
          "else": 1.2
        },
        "dashed": false
      }
    },
    {
      "from": "msg-1-a",
      "to": "msg-1-b",
      "mode": "straight",
      "fromSide": "right",
      "toSide": "left",
      "gap": 0,
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "step"
            },
            1
          ]
        },
        "then": "read",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              1
            ]
          },
          "then": 1,
          "else": 0.32
        },
        "strokeWidth": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              1
            ]
          },
          "then": 2.5,
          "else": 1.2
        },
        "dashed": false
      }
    },
    {
      "from": "msg-2-a",
      "to": "msg-2-b",
      "mode": "straight",
      "fromSide": "left",
      "toSide": "right",
      "gap": 0,
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "step"
            },
            2
          ]
        },
        "then": "read",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              2
            ]
          },
          "then": 1,
          "else": 0.32
        },
        "strokeWidth": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              2
            ]
          },
          "then": 2.5,
          "else": 1.2
        },
        "dashed": true
      }
    },
    {
      "from": "msg-3-a",
      "to": "msg-3-b",
      "mode": "straight",
      "fromSide": "left",
      "toSide": "right",
      "gap": 0,
      "tone": {
        "$if": {
          "$op": "eq",
          "args": [
            {
              "$var": "step"
            },
            3
          ]
        },
        "then": "read",
        "else": "neutral"
      },
      "style": {
        "strokeOpacity": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              3
            ]
          },
          "then": 1,
          "else": 0.32
        },
        "strokeWidth": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$var": "step"
              },
              3
            ]
          },
          "then": 2.5,
          "else": 1.2
        },
        "dashed": true
      }
    }
  ],
  "motion": [
    {
      "kind": "flow",
      "from": {
        "$concat": [
          "msg-",
          {
            "$var": "step"
          },
          "-a"
        ]
      },
      "to": {
        "$concat": [
          "msg-",
          {
            "$var": "step"
          },
          "-b"
        ]
      },
      "delay": 0
    }
  ]
}
```

## Синхронизированная панель

Измените заполнение буфера. Две разные диаграммы используют одинаковое определение `used` и общий `shared.scope`; значение второй синхронизируется, хотя её собственный ползунок скрыт. Экспорт любой диаграммы содержит её текущее состояние.

```diagram
{
  "title": "Заполнение буфера, КиБ",
  "shared": {
    "scope": "gallery-buffer",
    "controls": [
      "used"
    ]
  },
  "controls": [
    {
      "kind": "slider",
      "id": "used",
      "label": "Занято, КиБ",
      "min": 0,
      "max": 100,
      "default": 40
    }
  ],
  "body": {
    "kind": "chart",
    "id": "gallery-buffer",
    "chartType": "donut",
    "slices": [
      {
        "id": "used",
        "label": "Занято",
        "value": {
          "$var": "used"
        },
        "style": {
          "fill": "#2563EB"
        }
      },
      {
        "id": "free",
        "label": "Свободно",
        "value": {
          "$op": "sub",
          "args": [
            100,
            {
              "$var": "used"
            }
          ]
        },
        "style": {
          "fill": "#64748B"
        }
      }
    ]
  }
}
```

```diagram
{
  "title": "Ёмкость буфера, КиБ",
  "shared": {
    "scope": "gallery-buffer",
    "controls": [
      "used"
    ]
  },
  "controls": [
    {
      "kind": "slider",
      "id": "used",
      "label": "Занято, КиБ",
      "min": 0,
      "max": 100,
      "default": 40,
      "visibleWhen": false
    }
  ],
  "body": {
    "kind": "chart",
    "id": "gallery-capacity",
    "chartType": "bar",
    "xValues": [
      "Занято",
      "Свободно"
    ],
    "yDomain": [
      0,
      100
    ],
    "series": [
      {
        "id": "capacity",
        "label": "Ёмкость",
        "values": [
          {
            "$var": "used"
          },
          {
            "$op": "sub",
            "args": [
              100,
              {
                "$var": "used"
              }
            ]
          }
        ],
        "style": {
          "fill": "#2563EB"
        }
      }
    ]
  }
}
```

## Иллюстрированная палитра

Изображение, цветовые прямоугольники, подписи и инспектор составлены обычными контейнерами. Цвета выбраны автором для примера; автоматического извлечения палитры нет.

```diagram
{
  "title": "Иллюстрированная палитра",
  "body": {
    "kind": "group",
    "width": 540,
    "title": "Лесная палитра",
    "children": [
      {
        "kind": "image",
        "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAABEElEQVR42u3XvQ6CMBAA4PbiW7j5MgbewrAaV2Pi7m5cjW+hz8FsdHPxIYwDCalwvV6P/g12Agq9L9crBX1/f1RJDVRh7Q9ytVmySPPnqj9+LS4BMrQ+7oJoxqcSUKeRmdDwNpN3DfmaiGSgXRB7ssKvsrEmqg9kuYlnkr+HmCZihaNdMCUkx1Q1NRrYBoWohVw1NWoi0qbR3d5Lc9ocCE3fbudror0M1Q806BUuSDBZg0dssTkmCF46dFSn6aeGJmoebcu8k6inYN9DfA2dJwiSHi8NbYIsGkdR59KgSYJkdcM06eV+m32mzEWnZT+KzNeuwAQlaMwxoQSNObLHlMWjSFZZGg0XlEzDAqXUKKW+tC11xIRjtkYAAAAASUVORK5CYII=",
        "alt": "Лесной пейзаж",
        "width": 420,
        "height": 150,
        "fit": "cover"
      },
      {
        "kind": "row",
        "gap": 8,
        "children": [
          {
            "kind": "column",
            "gap": 6,
            "children": [
              {
                "kind": "rect",
                "id": "swatch-0",
                "width": 100,
                "height": 42,
                "style": {
                  "fill": "#DCE8E5",
                  "fillOpacity": 1,
                  "strokeWidth": 0
                },
                "description": "#DCE8E5"
              },
              {
                "kind": "text",
                "text": "#DCE8E5",
                "width": 100,
                "style": {
                  "fontSize": 12
                }
              }
            ]
          },
          {
            "kind": "column",
            "gap": 6,
            "children": [
              {
                "kind": "rect",
                "id": "swatch-1",
                "width": 100,
                "height": 42,
                "style": {
                  "fill": "#91B5A0",
                  "fillOpacity": 1,
                  "strokeWidth": 0
                },
                "description": "#91B5A0"
              },
              {
                "kind": "text",
                "text": "#91B5A0",
                "width": 100,
                "style": {
                  "fontSize": 12
                }
              }
            ]
          },
          {
            "kind": "column",
            "gap": 6,
            "children": [
              {
                "kind": "rect",
                "id": "swatch-2",
                "width": 100,
                "height": 42,
                "style": {
                  "fill": "#477C77",
                  "fillOpacity": 1,
                  "strokeWidth": 0
                },
                "description": "#477C77"
              },
              {
                "kind": "text",
                "text": "#477C77",
                "width": 100,
                "style": {
                  "fontSize": 12
                }
              }
            ]
          },
          {
            "kind": "column",
            "gap": 6,
            "children": [
              {
                "kind": "rect",
                "id": "swatch-3",
                "width": 100,
                "height": 42,
                "style": {
                  "fill": "#244D48",
                  "fillOpacity": 1,
                  "strokeWidth": 0
                },
                "description": "#244D48"
              },
              {
                "kind": "text",
                "text": "#244D48",
                "width": 100,
                "style": {
                  "fontSize": 12
                }
              }
            ]
          }
        ]
      }
    ]
  }
}
```

## UML-подобная схема

Контракты и зависимости можно показать через узлы, кодовые подписи и направленные связи. Это концептуальный пример, не описание существующих типов Cvolo и не парсер UML.

```diagram
{
  "title": "Связь типов (концептуальная)",
  "body": {
    "kind": "canvas",
    "width": 530,
    "height": 240,
    "children": [
      {
        "kind": "node",
        "id": "repository",
        "title": "Repository",
        "code": "Load(id)",
        "width": 180,
        "height": 90,
        "x": 12,
        "y": 12
      },
      {
        "kind": "node",
        "id": "storage",
        "title": "Storage",
        "code": "Read(key)",
        "width": 180,
        "height": 90,
        "x": 330,
        "y": 12
      },
      {
        "kind": "node",
        "id": "cache",
        "title": "Cache",
        "code": "TryGet(key)",
        "width": 180,
        "height": 90,
        "x": 330,
        "y": 138
      }
    ]
  },
  "edges": [
    {
      "from": "repository",
      "to": "storage",
      "mode": "straight",
      "fromSide": "right",
      "toSide": "left",
      "label": "использует"
    },
    {
      "from": "repository",
      "to": "cache",
      "mode": "bezier",
      "fromSide": "bottom",
      "toSide": "left",
      "tone": "read"
    }
  ]
}
```

## Сеть пересекающихся интересов

Свободная раскладка карточек сохраняет топологию референса. Выберите участника, чтобы выделить только его связи; нажмите карточку для просмотра соседей. Координаты, порты и направления заданы явно.

```diagram
{
  "title": "Сеть пересекающихся интересов",
  "caption": "Направления стрелок условны: они показывают способ представления связей, а не утверждают причинность.",
  "controls": [
    {
      "kind": "select",
      "id": "focus",
      "label": "Подсветить связи",
      "default": "all",
      "options": [
        {
          "value": "all",
          "label": "Все участники"
        },
        {
          "value": "victor",
          "label": "Виктор"
        },
        {
          "value": "dorian",
          "label": "Дориан"
        },
        {
          "value": "miriam",
          "label": "Мириам"
        },
        {
          "value": "clara",
          "label": "Клара"
        },
        {
          "value": "elias",
          "label": "Элиас"
        },
        {
          "value": "leoni",
          "label": "Леони"
        },
        {
          "value": "camille",
          "label": "Камий"
        },
        {
          "value": "noa",
          "label": "Ноа"
        },
        {
          "value": "celine",
          "label": "Селин"
        },
        {
          "value": "roman",
          "label": "Роман"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 552,
    "height": 424,
    "children": [
      {
        "kind": "node",
        "id": "victor",
        "title": "Виктор",
        "description": "Связи: Дориан, Мириам, Клара",
        "x": 82,
        "y": 12,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#5893B0",
          "fill": "#5893B0",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "victor"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "victor"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "dorian",
        "title": "Дориан",
        "description": "Связи: Виктор, Элиас",
        "x": 342,
        "y": 12,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#BA945B",
          "fill": "#BA945B",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "dorian"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "dorian"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "miriam",
        "title": "Мириам",
        "description": "Связи: Виктор, Леони",
        "x": 8,
        "y": 98,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#6A9D89",
          "fill": "#6A9D89",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "miriam"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "miriam"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "clara",
        "title": "Клара",
        "description": "Связи: Виктор",
        "x": 180,
        "y": 98,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#6A9D89",
          "fill": "#6A9D89",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "clara"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "clara"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "elias",
        "title": "Элиас",
        "description": "Связи: Дориан, Камий",
        "x": 424,
        "y": 98,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#6A9D89",
          "fill": "#6A9D89",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "elias"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "elias"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "leoni",
        "title": "Леони",
        "description": "Связи: Мириам, Ноа, Селин",
        "x": 8,
        "y": 188,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#5893B0",
          "fill": "#5893B0",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "leoni"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "leoni"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "camille",
        "title": "Камий",
        "description": "Связи: Элиас, Селин",
        "x": 424,
        "y": 188,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#6A9D89",
          "fill": "#6A9D89",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "camille"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "camille"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "noa",
        "title": "Ноа",
        "description": "Связи: Леони, Роман",
        "x": 8,
        "y": 278,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#9587B7",
          "fill": "#9587B7",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "noa"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "noa"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "celine",
        "title": "Селин",
        "description": "Связи: Леони, Камий",
        "x": 216,
        "y": 278,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#9587B7",
          "fill": "#9587B7",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "celine"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "celine"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      },
      {
        "kind": "node",
        "id": "roman",
        "title": "Роман",
        "description": "Связи: Ноа",
        "x": 8,
        "y": 368,
        "width": 120,
        "height": 44,
        "style": {
          "stroke": "#9587B7",
          "fill": "#9587B7",
          "fillOpacity": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "roman"
              ]
            },
            "then": 0.3,
            "else": 0.12
          },
          "strokeWidth": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "focus"
                },
                "roman"
              ]
            },
            "then": 2.8,
            "else": 1.5
          },
          "radius": 9
        }
      }
    ]
  },
  "edges": [
    {
      "from": "victor",
      "to": "dorian",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "victor"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "dorian"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "victor"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "dorian"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "victor",
      "to": "miriam",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "victor"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "miriam"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "victor"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "miriam"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "victor",
      "to": "clara",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "victor"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "clara"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "victor"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "clara"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "dorian",
      "to": "elias",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "dorian"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "elias"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "dorian"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "elias"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "miriam",
      "to": "leoni",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "miriam"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "leoni"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "miriam"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "leoni"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "elias",
      "to": "camille",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "elias"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "camille"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "elias"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "camille"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "leoni",
      "to": "noa",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "leoni"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "noa"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "leoni"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "noa"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "noa",
      "to": "roman",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "noa"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "roman"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "noa"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "roman"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "leoni",
      "to": "celine",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "leoni"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "celine"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "leoni"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "celine"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    },
    {
      "from": "camille",
      "to": "celine",
      "fromSide": "bottom",
      "toSide": "right",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "all"
                ]
              },
              {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "camille"
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$var": "focus"
                      },
                      "celine"
                    ]
                  }
                ]
              }
            ]
          },
          "then": 0.92,
          "else": 0.15
        },
        "strokeWidth": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "camille"
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$var": "focus"
                  },
                  "celine"
                ]
              }
            ]
          },
          "then": 2.8,
          "else": 1.6
        }
      }
    }
  ]
}
```

## Научная и культурная среда

Круги и отдельные текстовые подписи размещены на общей координатной плоскости. Цвет показывает категорию, а внешняя дуга использует `bezier`. Выберите круг для просмотра его связей.

```diagram
{
  "title": "Научная и культурная среда",
  "caption": "Ручное расположение узлов, цветовые категории и криволинейная внешняя связь.",
  "body": {
    "kind": "canvas",
    "width": 560,
    "height": 510,
    "children": [
      {
        "kind": "circle",
        "id": "victor",
        "title": "Виктор",
        "description": "Связи: Дориан, Клара, Мириам",
        "x": 156,
        "y": 18,
        "width": 20,
        "style": {
          "fill": "#9587B7",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Виктор",
        "x": 110,
        "y": 0,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "dorian",
        "title": "Дориан",
        "description": "Связи: Виктор, Элиас",
        "x": 380,
        "y": 18,
        "width": 20,
        "style": {
          "fill": "#9587B7",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Дориан",
        "x": 334,
        "y": 0,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "clara",
        "title": "Клара",
        "description": "Связи: Виктор, Аделаида",
        "x": 44,
        "y": 95,
        "width": 20,
        "style": {
          "fill": "#9587B7",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Клара",
        "x": 70,
        "y": 91,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "miriam",
        "title": "Мириам",
        "description": "Связи: Виктор, Леони",
        "x": 268,
        "y": 95,
        "width": 20,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Мириам",
        "x": 294,
        "y": 91,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "elias",
        "title": "Элиас",
        "description": "Связи: Дориан, Селин, Камий",
        "x": 490,
        "y": 95,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Элиас",
        "x": 448,
        "y": 73,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "noa",
        "title": "Ноа",
        "description": "Связи: Леони, Роман",
        "x": 104,
        "y": 222,
        "width": 20,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Ноа",
        "x": 56,
        "y": 204,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "leoni",
        "title": "Леони",
        "description": "Связи: Мириам, Ноа, Селин",
        "x": 276,
        "y": 222,
        "width": 20,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Леони",
        "x": 230,
        "y": 204,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "celine",
        "title": "Селин",
        "description": "Связи: Леони, Элиас, Камий",
        "x": 460,
        "y": 235,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Селин",
        "x": 350,
        "y": 255,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "roman",
        "title": "Роман",
        "description": "Связи: Ноа",
        "x": 96,
        "y": 344,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Роман",
        "x": 50,
        "y": 370,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "camille",
        "title": "Камий",
        "description": "Связи: Селин, Элиас",
        "x": 480,
        "y": 344,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Камий",
        "x": 434,
        "y": 370,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "adelaide",
        "title": "Аделаида",
        "description": "Связи: Клара",
        "x": 44,
        "y": 420,
        "width": 20,
        "style": {
          "fill": "#9587B7",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Аделаида",
        "x": 0,
        "y": 446,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "x": 12,
        "y": 485,
        "width": 10,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Наука",
        "x": 26,
        "y": 480,
        "width": 108,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        }
      },
      {
        "kind": "circle",
        "x": 148,
        "y": 485,
        "width": 10,
        "style": {
          "fill": "#9587B7",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Управление",
        "x": 162,
        "y": 480,
        "width": 108,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        }
      },
      {
        "kind": "circle",
        "x": 284,
        "y": 485,
        "width": 10,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Наследие",
        "x": 298,
        "y": 480,
        "width": 108,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        }
      },
      {
        "kind": "circle",
        "x": 420,
        "y": 485,
        "width": 10,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Творчество",
        "x": 434,
        "y": 480,
        "width": 108,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        }
      }
    ]
  },
  "edges": [
    {
      "from": "victor",
      "to": "dorian",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "victor",
      "to": "clara",
      "fromSide": "left",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "victor",
      "to": "miriam",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "clara",
      "to": "adelaide",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "miriam",
      "to": "leoni",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "leoni",
      "to": "noa",
      "fromSide": "left",
      "toSide": "right",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "noa",
      "to": "roman",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "leoni",
      "to": "celine",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "dorian",
      "to": "elias",
      "fromSide": "right",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "elias",
      "to": "celine",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "celine",
      "to": "camille",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "elias",
      "to": "camille",
      "fromSide": "right",
      "toSide": "right",
      "mode": "bezier",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    }
  ]
}
```

## Независимые круги общения

На одном холсте расположены независимые подсети без искусственных рёбер между группами. Разделитель и заголовки — обычные векторные и текстовые элементы.

```diagram
{
  "title": "Независимые круги общения",
  "caption": "Три показанные на референсе группы; связи между ними не добавлены.",
  "body": {
    "kind": "canvas",
    "width": 560,
    "height": 468,
    "children": [
      {
        "kind": "text",
        "text": "Творчество и ремесло",
        "x": 8,
        "y": 4,
        "width": 270,
        "style": {
          "fontSize": 15,
          "padding": 0,
          "textAlign": "start"
        }
      },
      {
        "kind": "circle",
        "id": "esme",
        "title": "Эсме",
        "description": "Связи: Оуэн, Изабель",
        "x": 66,
        "y": 60,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Эсме",
        "x": 20,
        "y": 40,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "owen",
        "title": "Оуэн",
        "description": "Связи: Эсме",
        "x": 66,
        "y": 190,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Оуэн",
        "x": 20,
        "y": 216,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "isabel",
        "title": "Изабель",
        "description": "Связи: Эсме, Джулия, Мартин",
        "x": 230,
        "y": 120,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Изабель",
        "x": 122,
        "y": 151,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "julia",
        "title": "Джулия",
        "description": "Связи: Изабель",
        "x": 238,
        "y": 222,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Джулия",
        "x": 192,
        "y": 248,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "martin",
        "title": "Мартин",
        "description": "Связи: Изабель, Маргарет",
        "x": 398,
        "y": 60,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Мартин",
        "x": 352,
        "y": 40,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "margaret",
        "title": "Маргарет",
        "description": "Связи: Мартин, Джаспер",
        "x": 480,
        "y": 135,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Маргарет",
        "x": 364,
        "y": 149,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "jasper",
        "title": "Джаспер",
        "description": "Связи: Маргарет",
        "x": 480,
        "y": 222,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Джаспер",
        "x": 434,
        "y": 248,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "anton",
        "title": "Антон",
        "description": "Связи: Ирина, Дмитрий",
        "x": 130,
        "y": 330,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Антон",
        "x": 84,
        "y": 310,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "irina",
        "title": "Ирина",
        "description": "Связи: Антон",
        "x": 34,
        "y": 410,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Ирина",
        "x": 0,
        "y": 436,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "dmitry",
        "title": "Дмитрий",
        "description": "Связи: Антон",
        "x": 226,
        "y": 410,
        "width": 20,
        "style": {
          "fill": "#BA945B",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Дмитрий",
        "x": 180,
        "y": 436,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "kira",
        "title": "Кира",
        "description": "Связи: Нина",
        "x": 354,
        "y": 370,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Кира",
        "x": 308,
        "y": 396,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "nina",
        "title": "Нина",
        "description": "Связи: Кира",
        "x": 486,
        "y": 370,
        "width": 20,
        "style": {
          "fill": "#6A9D89",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Нина",
        "x": 440,
        "y": 396,
        "width": 112,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      },
      {
        "kind": "line",
        "x": 8,
        "y": 282,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 544,
            "y": 0
          }
        ],
        "style": {
          "strokeOpacity": 0.35,
          "strokeWidth": 1
        }
      },
      {
        "kind": "text",
        "text": "Екатеринбург",
        "x": 8,
        "y": 286,
        "width": 245,
        "style": {
          "fontSize": 14,
          "padding": 0,
          "textAlign": "start"
        }
      },
      {
        "kind": "text",
        "text": "Рига",
        "x": 308,
        "y": 286,
        "width": 244,
        "style": {
          "fontSize": 14,
          "padding": 0,
          "textAlign": "start"
        }
      }
    ]
  },
  "edges": [
    {
      "from": "esme",
      "to": "owen",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "esme",
      "to": "isabel",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "isabel",
      "to": "julia",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "isabel",
      "to": "martin",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "martin",
      "to": "margaret",
      "fromSide": "right",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "margaret",
      "to": "jasper",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "anton",
      "to": "irina",
      "fromSide": "left",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "anton",
      "to": "dmitry",
      "fromSide": "right",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    },
    {
      "from": "kira",
      "to": "nina",
      "fromSide": "right",
      "toSide": "left",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeOpacity": 0.8,
        "strokeWidth": 1.8
      }
    }
  ]
}
```

## Семейство Фрост

Родословная с общими развилками строится на `canvas` из карточек и структурированных `path`. Линии проходят между рамками, а не через имена. Отдельные карточки доступны в инспекторе.

```diagram
{
  "title": "Семейство Фрост",
  "caption": "Условная родословная из референса. T0 — условное настоящее; линии обозначают семейные отношения, а не направление влияния.",
  "body": {
    "kind": "canvas",
    "width": 620,
    "height": 344,
    "children": [
      {
        "kind": "path",
        "id": "founders-branch",
        "x": 0,
        "y": 0,
        "commands": [
          {
            "op": "M",
            "x": 236,
            "y": 40
          },
          {
            "op": "L",
            "x": 380,
            "y": 40
          },
          {
            "op": "M",
            "x": 308,
            "y": 40
          },
          {
            "op": "L",
            "x": 308,
            "y": 102
          },
          {
            "op": "M",
            "x": 118,
            "y": 132
          },
          {
            "op": "L",
            "x": 118,
            "y": 102
          },
          {
            "op": "L",
            "x": 502,
            "y": 102
          },
          {
            "op": "L",
            "x": 502,
            "y": 132
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1.8,
          "strokeOpacity": 0.85
        }
      },
      {
        "kind": "path",
        "id": "henry-branch",
        "x": 0,
        "y": 0,
        "commands": [
          {
            "op": "M",
            "x": 186,
            "y": 164
          },
          {
            "op": "L",
            "x": 242,
            "y": 164
          },
          {
            "op": "M",
            "x": 214,
            "y": 164
          },
          {
            "op": "L",
            "x": 214,
            "y": 232
          },
          {
            "op": "M",
            "x": 128,
            "y": 264
          },
          {
            "op": "L",
            "x": 128,
            "y": 232
          },
          {
            "op": "L",
            "x": 372,
            "y": 232
          },
          {
            "op": "L",
            "x": 372,
            "y": 264
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1.8,
          "strokeOpacity": 0.85
        }
      },
      {
        "kind": "node",
        "id": "edmund",
        "title": "Эдмунд",
        "text": "T−99",
        "description": "Первое поколение",
        "x": 100,
        "y": 8,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "beatrice",
        "title": "Беатрис",
        "text": "T−96",
        "description": "Первое поколение",
        "x": 380,
        "y": 8,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "henry",
        "title": "Генри",
        "text": "64 года",
        "description": "Второе поколение",
        "x": 50,
        "y": 132,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "eleanor",
        "title": "Элеонора",
        "text": "62 года",
        "description": "Второе поколение",
        "x": 242,
        "y": 132,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "julian",
        "title": "Джулиан",
        "text": "60 лет",
        "description": "Второе поколение",
        "x": 434,
        "y": 132,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "nicholas",
        "title": "Николас",
        "text": "35 лет",
        "description": "Третье поколение",
        "x": 60,
        "y": 264,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "adelaide",
        "title": "Аделаида",
        "text": "31 год",
        "description": "Третье поколение",
        "x": 304,
        "y": 264,
        "width": 136,
        "height": 64,
        "style": {
          "stroke": "#BA945B",
          "fill": "#BA945B",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      }
    ]
  }
}
```

## Взаимная зависимость

Противоположные стрелки идут по разным вертикальным маршрутам благодаря прозрачным портам (`rect`). Подпись остаётся между ними, третья связь выходит из нижней стороны лаборатории.

```diagram
{
  "title": "Взаимная зависимость",
  "caption": "Иллюстративная схема условий из референса: взаимные требования фонда и лаборатории, отдельное ограничение аренды.",
  "body": {
    "kind": "canvas",
    "width": 580,
    "height": 378,
    "children": [
      {
        "kind": "node",
        "id": "fund",
        "title": "Финансирующий фонд",
        "text": "Требует договор с лабораторией",
        "x": 90,
        "y": 10,
        "width": 400,
        "height": 76,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "laboratory",
        "title": "Лаборатория",
        "text": "Требует финансирование",
        "x": 90,
        "y": 158,
        "width": 400,
        "height": 76,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "landlord",
        "title": "Владелец помещения",
        "text": "Не продлевает аренду на нужный срок",
        "x": 34,
        "y": 300,
        "width": 512,
        "height": 68,
        "style": {
          "stroke": "#BA945B",
          "fill": "#BA945B",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "rect",
        "id": "fund-out",
        "x": 138,
        "y": 78,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "lab-in",
        "x": 138,
        "y": 158,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "lab-out",
        "x": 434,
        "y": 158,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "fund-in",
        "x": 434,
        "y": 78,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Взаимная зависимость",
        "x": 180,
        "y": 108,
        "width": 220,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      }
    ]
  },
  "edges": [
    {
      "from": "fund-out",
      "to": "lab-in",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    },
    {
      "from": "lab-out",
      "to": "fund-in",
      "fromSide": "top",
      "toSide": "bottom",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    },
    {
      "from": "laboratory",
      "to": "landlord",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": true,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    }
  ]
}
```

## Визуальная идентичность на протяжении серии

Несколько независимых карточек связаны с общей широкой панелью через фиксированные порты. Пунктирные линии отделяют стадии от изменяемых характеристик; автоматическая разводка не требуется.

```diagram
{
  "title": "Визуальная идентичность на протяжении серии",
  "caption": "Условная модель преемственности, не утверждённая последовательность будущих событий.",
  "body": {
    "kind": "canvas",
    "width": 654,
    "height": 354,
    "children": [
      {
        "kind": "node",
        "id": "phase-0",
        "title": "Стабильность",
        "text": "Привычная среда",
        "x": 12,
        "y": 10,
        "width": 150,
        "height": 72,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "phase-1",
        "title": "Переход",
        "text": "Новые места",
        "x": 172,
        "y": 10,
        "width": 150,
        "height": 72,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "phase-2",
        "title": "Ограничения",
        "text": "Иные ресурсы",
        "x": 332,
        "y": 10,
        "width": 150,
        "height": 72,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "phase-3",
        "title": "Новая жизнь",
        "text": "Новые условия",
        "x": 492,
        "y": 10,
        "width": 150,
        "height": 72,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "continuity",
        "title": "Преемственность личности",
        "text": "Вкус · знания · интересы · отношения",
        "x": 12,
        "y": 142,
        "width": 630,
        "height": 72,
        "style": {
          "stroke": "#409D8F",
          "fill": "#409D8F",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "change-0",
        "title": "Имущество",
        "x": 12,
        "y": 270,
        "width": 150,
        "height": 52,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "change-1",
        "title": "Привычки",
        "x": 172,
        "y": 270,
        "width": 150,
        "height": 52,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "change-2",
        "title": "Окружение",
        "x": 332,
        "y": 270,
        "width": 150,
        "height": 52,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "node",
        "id": "change-3",
        "title": "Внешность",
        "x": 492,
        "y": 270,
        "width": 150,
        "height": 52,
        "style": {
          "stroke": "#8191A3",
          "fill": "#8191A3",
          "fillOpacity": 0.1,
          "strokeWidth": 1.5,
          "radius": 9,
          "padding": 8,
          "fontSize": 15
        }
      },
      {
        "kind": "rect",
        "id": "continuity-in-0",
        "x": 83,
        "y": 142,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-out-0",
        "x": 83,
        "y": 206,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-in-1",
        "x": 243,
        "y": 142,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-out-1",
        "x": 243,
        "y": 206,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-in-2",
        "x": 403,
        "y": 142,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-out-2",
        "x": 403,
        "y": 206,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-in-3",
        "x": 563,
        "y": 142,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "rect",
        "id": "continuity-out-3",
        "x": 563,
        "y": 206,
        "width": 8,
        "height": 8,
        "style": {
          "fillOpacity": 0,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Изменяемые характеристики",
        "x": 12,
        "y": 330,
        "width": 630,
        "style": {
          "fontSize": 13,
          "padding": 0
        }
      }
    ]
  },
  "edges": [
    {
      "from": "phase-0",
      "to": "continuity-in-0",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#409D8F",
        "strokeWidth": 1.6,
        "strokeOpacity": 0.9,
        "dashed": true
      }
    },
    {
      "from": "continuity-out-0",
      "to": "change-0",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    },
    {
      "from": "phase-1",
      "to": "continuity-in-1",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#409D8F",
        "strokeWidth": 1.6,
        "strokeOpacity": 0.9,
        "dashed": true
      }
    },
    {
      "from": "continuity-out-1",
      "to": "change-1",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    },
    {
      "from": "phase-2",
      "to": "continuity-in-2",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#409D8F",
        "strokeWidth": 1.6,
        "strokeOpacity": 0.9,
        "dashed": true
      }
    },
    {
      "from": "continuity-out-2",
      "to": "change-2",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    },
    {
      "from": "phase-3",
      "to": "continuity-in-3",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#409D8F",
        "strokeWidth": 1.6,
        "strokeOpacity": 0.9,
        "dashed": true
      }
    },
    {
      "from": "continuity-out-3",
      "to": "change-3",
      "fromSide": "bottom",
      "toSide": "top",
      "mode": "straight",
      "arrow": false,
      "gap": 2,
      "style": {
        "stroke": "#8191A3",
        "strokeWidth": 1.8,
        "strokeOpacity": 0.85
      }
    }
  ]
}
```

## Состояние Аделаиды и доступные средства

Пять числовых контролов, вычисляемые показатели и пропорциональная составная полоса. Свободные средства не могут быть отрицательными; при противоречивых входных данных доступные деньги ограничиваются стоимостью активов, а нулевые активы не вызывают деления на ноль.

```diagram
{
  "title": "Состояние Аделаиды и доступные средства",
  "caption": "Условная модель в денежных единицах. Стоимость активов не равна свободным деньгам.",
  "controls": [
    {
      "kind": "number",
      "id": "assets",
      "label": "Стоимость активов",
      "min": 0,
      "max": 2000000,
      "step": 1000,
      "default": 1000000
    },
    {
      "kind": "number",
      "id": "cash",
      "label": "Доступные деньги",
      "min": 0,
      "max": 2000000,
      "step": 1000,
      "default": 120000
    },
    {
      "kind": "number",
      "id": "obligations",
      "label": "Обязательства",
      "min": 0,
      "max": 2000000,
      "step": 1000,
      "default": 35000
    },
    {
      "kind": "number",
      "id": "reserve",
      "label": "Личный резерв",
      "min": 0,
      "max": 2000000,
      "step": 1000,
      "default": 45000
    },
    {
      "kind": "number",
      "id": "project",
      "label": "Стоимость проекта",
      "min": 0,
      "max": 2000000,
      "step": 1000,
      "default": 65000
    }
  ],
  "actions": [
    {
      "id": "reset",
      "label": "Восстановить значения",
      "updates": [
        {
          "target": "assets",
          "op": "reset"
        },
        {
          "target": "cash",
          "op": "reset"
        },
        {
          "target": "obligations",
          "op": "reset"
        },
        {
          "target": "reserve",
          "op": "reset"
        },
        {
          "target": "project",
          "op": "reset"
        }
      ]
    }
  ],
  "data": {
    "available": {
      "$op": "min",
      "args": [
        {
          "$var": "assets"
        },
        {
          "$var": "cash"
        }
      ]
    },
    "committed": {
      "$op": "add",
      "args": [
        {
          "$var": "obligations"
        },
        {
          "$var": "reserve"
        }
      ]
    },
    "reserved": {
      "$op": "min",
      "args": [
        {
          "$ref": "available"
        },
        {
          "$ref": "committed"
        }
      ]
    },
    "free": {
      "$op": "max",
      "args": [
        0,
        {
          "$op": "sub",
          "args": [
            {
              "$ref": "available"
            },
            {
              "$ref": "committed"
            }
          ]
        }
      ]
    },
    "shortfall": {
      "$op": "max",
      "args": [
        0,
        {
          "$op": "sub",
          "args": [
            {
              "$var": "project"
            },
            {
              "$ref": "free"
            }
          ]
        }
      ]
    },
    "other": {
      "$op": "sub",
      "args": [
        {
          "$var": "assets"
        },
        {
          "$ref": "available"
        }
      ]
    },
    "freeWidth": {
      "$if": {
        "$op": "gt",
        "args": [
          {
            "$var": "assets"
          },
          0
        ]
      },
      "then": {
        "$op": "mul",
        "args": [
          520,
          {
            "$op": "div",
            "args": [
              {
                "$ref": "free"
              },
              {
                "$var": "assets"
              }
            ]
          }
        ]
      },
      "else": 0
    },
    "reservedWidth": {
      "$if": {
        "$op": "gt",
        "args": [
          {
            "$var": "assets"
          },
          0
        ]
      },
      "then": {
        "$op": "mul",
        "args": [
          520,
          {
            "$op": "div",
            "args": [
              {
                "$ref": "reserved"
              },
              {
                "$var": "assets"
              }
            ]
          }
        ]
      },
      "else": 0
    },
    "otherWidth": {
      "$if": {
        "$op": "gt",
        "args": [
          {
            "$var": "assets"
          },
          0
        ]
      },
      "then": {
        "$op": "max",
        "args": [
          0,
          {
            "$op": "sub",
            "args": [
              520,
              {
                "$op": "add",
                "args": [
                  {
                    "$ref": "freeWidth"
                  },
                  {
                    "$ref": "reservedWidth"
                  }
                ]
              }
            ]
          }
        ]
      },
      "else": 0
    }
  },
  "body": {
    "kind": "column",
    "gap": 8,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "free",
            "title": "Свободные средства",
            "code": {
              "$format": "number",
              "value": {
                "$ref": "free"
              },
              "digits": 0
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          },
          {
            "kind": "metric",
            "id": "shortfall",
            "title": "Недостаток средств",
            "code": {
              "$format": "number",
              "value": {
                "$ref": "shortfall"
              },
              "digits": 0
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8,
              "textColor": {
                "$if": {
                  "$op": "gt",
                  "args": [
                    {
                      "$ref": "shortfall"
                    },
                    0
                  ]
                },
                "then": "#D85858",
                "else": "#459879"
              }
            }
          }
        ]
      },
      {
        "kind": "canvas",
        "width": 520,
        "height": 48,
        "children": [
          {
            "kind": "polygon",
            "id": "free-share",
            "x": 0,
            "y": 6,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": {
                  "$ref": "freeWidth"
                },
                "y": 0
              },
              {
                "x": {
                  "$ref": "freeWidth"
                },
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#6A9D89",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Свободные: ",
                {
                  "$format": "number",
                  "value": {
                    "$ref": "free"
                  },
                  "digits": 0
                }
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "reserved-share",
            "x": {
              "$ref": "freeWidth"
            },
            "y": 6,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": {
                  "$ref": "reservedWidth"
                },
                "y": 0
              },
              {
                "x": {
                  "$ref": "reservedWidth"
                },
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#B2945E",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Зарезервированные: ",
                {
                  "$format": "number",
                  "value": {
                    "$ref": "reserved"
                  },
                  "digits": 0
                }
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "other-share",
            "x": {
              "$op": "add",
              "args": [
                {
                  "$ref": "freeWidth"
                },
                {
                  "$ref": "reservedWidth"
                }
              ]
            },
            "y": 6,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": {
                  "$ref": "otherWidth"
                },
                "y": 0
              },
              {
                "x": {
                  "$ref": "otherWidth"
                },
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#959BA5",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Прочие активы: ",
                {
                  "$format": "number",
                  "value": {
                    "$ref": "other"
                  },
                  "digits": 0
                }
              ]
            }
          },
          {
            "kind": "rect",
            "x": 0,
            "y": 29,
            "width": 10,
            "height": 10,
            "style": {
              "fill": "#6A9D89",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Свободные",
            "width": 150,
            "style": {
              "fontSize": 12,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 16,
            "y": 25
          },
          {
            "kind": "rect",
            "x": 156,
            "y": 29,
            "width": 10,
            "height": 10,
            "style": {
              "fill": "#B2945E",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Зарезервированные",
            "width": 178,
            "style": {
              "fontSize": 12,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 172,
            "y": 25
          },
          {
            "kind": "rect",
            "x": 348,
            "y": 29,
            "width": 10,
            "height": 10,
            "style": {
              "fill": "#959BA5",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Прочие активы",
            "width": 150,
            "style": {
              "fontSize": 12,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 364,
            "y": 25
          }
        ]
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$op": "gt",
            "args": [
              {
                "$var": "cash"
              },
              {
                "$var": "assets"
              }
            ]
          },
          "then": "Деньги превышают активы: для модели учтена только стоимость активов.",
          "else": {
            "$if": {
              "$op": "gt",
              "args": [
                {
                  "$ref": "committed"
                },
                {
                  "$ref": "available"
                }
              ]
            },
            "then": "Обязательства и резерв превышают доступные деньги.",
            "else": {
              "$if": {
                "$op": "gt",
                "args": [
                  {
                    "$ref": "shortfall"
                  },
                  0
                ]
              },
              "then": "Для проекта необходимы дополнительные средства.",
              "else": "Свободных средств достаточно."
            }
          }
        },
        "width": 520,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        }
      }
    ]
  }
}
```

## Неделя Эсме Кларк

Шесть сегментов занимают ровно 168 часов. Слайдер изменяет распределение творческого времени, сохраняя сумму 18 часов.

```diagram
{
  "title": "Неделя Эсме Кларк",
  "caption": "168 часов в неделю. Слайдер распределяет оставшиеся 18 часов, не меняя общий бюджет времени.",
  "controls": [
    {
      "kind": "slider",
      "id": "bookHours",
      "label": "Часы на собственную книгу",
      "min": 0,
      "max": 18,
      "step": 1,
      "default": 10
    }
  ],
  "body": {
    "kind": "column",
    "gap": 8,
    "children": [
      {
        "kind": "canvas",
        "width": 520,
        "height": 208,
        "children": [
          {
            "kind": "polygon",
            "id": "hours-0",
            "x": 0,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 173.33333333333334,
                "y": 0
              },
              {
                "x": 173.33333333333334,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#8595AE",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Сон",
                ": ",
                56,
                " ч"
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "hours-1",
            "x": 173.33333333333334,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 117.61904761904762,
                "y": 0
              },
              {
                "x": 117.61904761904762,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#B2945E",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Оплачиваемая работа",
                ": ",
                38,
                " ч"
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "hours-2",
            "x": 290.95238095238096,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 21.666666666666668,
                "y": 0
              },
              {
                "x": 21.666666666666668,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#959BA5",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Дорога",
                ": ",
                7,
                " ч"
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "hours-3",
            "x": 312.6190476190476,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 77.38095238095238,
                "y": 0
              },
              {
                "x": 77.38095238095238,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#A58CB6",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Быт и обязательства",
                ": ",
                25,
                " ч"
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "hours-4",
            "x": 390,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 74.28571428571429,
                "y": 0
              },
              {
                "x": 74.28571428571429,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#6A9D89",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Отдых и встречи",
                ": ",
                24,
                " ч"
              ]
            }
          },
          {
            "kind": "polygon",
            "id": "hours-5",
            "x": 464.2857142857143,
            "y": 3,
            "points": [
              {
                "x": 0,
                "y": 0
              },
              {
                "x": 55.714285714285715,
                "y": 0
              },
              {
                "x": 55.714285714285715,
                "y": 12
              },
              {
                "x": 0,
                "y": 12
              }
            ],
            "style": {
              "fill": "#5893B0",
              "fillOpacity": 1,
              "strokeWidth": 0
            },
            "description": {
              "$concat": [
                "Творчество и заказы",
                ": ",
                18,
                " ч"
              ]
            }
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 25,
            "width": 10,
            "style": {
              "fill": "#8595AE",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Сон",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 20
          },
          {
            "kind": "text",
            "text": "56 ч",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 20
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 55,
            "width": 10,
            "style": {
              "fill": "#B2945E",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Оплачиваемая работа",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 50
          },
          {
            "kind": "text",
            "text": "38 ч",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 50
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 85,
            "width": 10,
            "style": {
              "fill": "#959BA5",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Дорога",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 80
          },
          {
            "kind": "text",
            "text": "7 ч",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 80
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 115,
            "width": 10,
            "style": {
              "fill": "#A58CB6",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Быт и обязательства",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 110
          },
          {
            "kind": "text",
            "text": "25 ч",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 110
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 145,
            "width": 10,
            "style": {
              "fill": "#6A9D89",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Отдых и встречи",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 140
          },
          {
            "kind": "text",
            "text": "24 ч",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 140
          },
          {
            "kind": "circle",
            "x": 1,
            "y": 175,
            "width": 10,
            "style": {
              "fill": "#5893B0",
              "fillOpacity": 1,
              "strokeWidth": 0
            }
          },
          {
            "kind": "text",
            "text": "Творчество и заказы",
            "width": 420,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "start"
            },
            "x": 18,
            "y": 170
          },
          {
            "kind": "text",
            "text": "18 ч",
            "width": 70,
            "style": {
              "fontSize": 13,
              "padding": 0,
              "textAlign": "end"
            },
            "x": 448,
            "y": 170
          }
        ]
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "own-book",
            "title": "Собственная книга",
            "code": {
              "$concat": [
                {
                  "$format": "number",
                  "value": {
                    "$var": "bookHours"
                  },
                  "digits": 0
                },
                " ч"
              ]
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          },
          {
            "kind": "metric",
            "id": "commissions",
            "title": "Сторонние заказы",
            "code": {
              "$concat": [
                {
                  "$format": "number",
                  "value": {
                    "$op": "sub",
                    "args": [
                      18,
                      {
                        "$var": "bookHours"
                      }
                    ]
                  },
                  "digits": 0
                },
                " ч"
              ]
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          }
        ]
      }
    ]
  }
}
```

## Интерактивный пересчёт хронологии

Один слайдер пересчитывает девять относительных дат по правилу T0 минус смещение. Три исторических события остаются неизменными.

```diagram
{
  "title": "Интерактивный пересчёт хронологии",
  "caption": "Условный T0 изменяет только относительные даты. Исторические даты остаются фиксированными.",
  "controls": [
    {
      "kind": "slider",
      "id": "year",
      "label": "Условный год настоящего T0",
      "min": 2020,
      "max": 2040,
      "step": 1,
      "default": 2034
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 590,
    "height": 555,
    "children": [
      {
        "kind": "text",
        "text": "Рождение Джорджа Белла",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 4
      },
      {
        "kind": "text",
        "text": "T−116",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 23
      },
      {
        "kind": "text",
        "id": "date-george",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              116
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 4,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Школа-предшественница Aster University",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 49
      },
      {
        "kind": "text",
        "text": "T−96",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 68
      },
      {
        "kind": "text",
        "id": "date-school",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              96
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 49,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Начало совместной жизни основателей семьи Фрост",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 94
      },
      {
        "kind": "text",
        "text": "T−70",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 113
      },
      {
        "kind": "text",
        "id": "date-founders",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              70
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 94,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Научная статья Элиаса",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 139
      },
      {
        "kind": "text",
        "text": "T−30",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 158
      },
      {
        "kind": "text",
        "id": "date-paper",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              30
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 139,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Meridian Research Forum",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 184
      },
      {
        "kind": "text",
        "text": "T−28",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 203
      },
      {
        "kind": "text",
        "id": "date-forum",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              28
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 184,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Знакомство Виктора и Дориана",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 229
      },
      {
        "kind": "text",
        "text": "T−20",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 248
      },
      {
        "kind": "text",
        "id": "date-meeting",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              20
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 229,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Наследство Маргарет",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 274
      },
      {
        "kind": "text",
        "text": "T−17",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 293
      },
      {
        "kind": "text",
        "id": "date-inheritance",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              17
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 274,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Институт Вейла",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 319
      },
      {
        "kind": "text",
        "text": "T−14",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 338
      },
      {
        "kind": "text",
        "id": "date-institute",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              14
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 319,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Знакомство Клары и Аделаиды",
        "width": 475,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 364
      },
      {
        "kind": "text",
        "text": "T−8",
        "width": 475,
        "style": {
          "fontSize": 12,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 383
      },
      {
        "kind": "text",
        "id": "date-friends",
        "title": {
          "$format": "number",
          "value": {
            "$op": "sub",
            "args": [
              {
                "$var": "year"
              },
              8
            ]
          },
          "digits": 0
        },
        "x": 490,
        "y": 364,
        "width": 96,
        "style": {
          "fontSize": 16,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "line",
        "x": 4,
        "y": 412,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 582,
            "y": 0
          }
        ],
        "style": {
          "strokeOpacity": 0.4,
          "strokeWidth": 1
        }
      },
      {
        "kind": "text",
        "text": "Реальные исторические даты не изменяются.",
        "width": 582,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 425
      },
      {
        "kind": "text",
        "text": "Human Genome Project",
        "width": 430,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 455
      },
      {
        "kind": "text",
        "id": "history-0",
        "title": "2003",
        "width": 135,
        "x": 451,
        "y": 455,
        "style": {
          "fontSize": 14,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "Финансовый кризис",
        "width": 430,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 483
      },
      {
        "kind": "text",
        "id": "history-1",
        "title": "2007–2009",
        "width": 135,
        "x": 451,
        "y": 483,
        "style": {
          "fontSize": 14,
          "padding": 0,
          "textAlign": "end"
        }
      },
      {
        "kind": "text",
        "text": "COVID-19: признание пандемией ВОЗ",
        "width": 430,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        },
        "x": 4,
        "y": 511
      },
      {
        "kind": "text",
        "id": "history-2",
        "title": "2020",
        "width": 135,
        "x": 451,
        "y": 511,
        "style": {
          "fontSize": 14,
          "padding": 0,
          "textAlign": "end"
        }
      }
    ]
  }
}
```

## Сравнение независимых измерений

Вычисляются абсолютная разность, объединённая неопределённость, нормированное расхождение и порог k = 2. `digits` сохраняет заданное число десятичных знаков. Формула представлена обычным текстом, а не LaTeX.

```diagram
{
  "title": "Сравнение независимых измерений",
  "caption": "Модель предполагает независимые неопределённости и измерение одной величины. Она не доказывает подлинность объектов.",
  "controls": [
    {
      "kind": "number",
      "id": "a",
      "label": "Измерение A, мм",
      "min": 0,
      "max": 1000,
      "step": 0.01,
      "default": 100.12
    },
    {
      "kind": "number",
      "id": "b",
      "label": "Измерение B, мм",
      "min": 0,
      "max": 1000,
      "step": 0.01,
      "default": 100.29
    },
    {
      "kind": "number",
      "id": "ua",
      "label": "Неопределённость A, мм",
      "min": 0,
      "max": 10,
      "step": 0.01,
      "default": 0.08
    },
    {
      "kind": "number",
      "id": "ub",
      "label": "Неопределённость B, мм",
      "min": 0,
      "max": 10,
      "step": 0.01,
      "default": 0.1
    }
  ],
  "actions": [
    {
      "id": "reset",
      "label": "Восстановить значения",
      "updates": [
        {
          "target": "a",
          "op": "reset"
        },
        {
          "target": "b",
          "op": "reset"
        },
        {
          "target": "ua",
          "op": "reset"
        },
        {
          "target": "ub",
          "op": "reset"
        }
      ]
    }
  ],
  "data": {
    "delta": {
      "$op": "abs",
      "args": [
        {
          "$op": "sub",
          "args": [
            {
              "$var": "a"
            },
            {
              "$var": "b"
            }
          ]
        }
      ]
    },
    "combined": {
      "$op": "sqrt",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$op": "pow",
              "args": [
                {
                  "$var": "ua"
                },
                2
              ]
            },
            {
              "$op": "pow",
              "args": [
                {
                  "$var": "ub"
                },
                2
              ]
            }
          ]
        }
      ]
    },
    "limit": {
      "$op": "mul",
      "args": [
        2,
        {
          "$ref": "combined"
        }
      ]
    }
  },
  "body": {
    "kind": "column",
    "gap": 8,
    "children": [
      {
        "kind": "text",
        "title": "u_d = √(u_A² + u_B²)",
        "width": 520,
        "style": {
          "fontSize": 18,
          "padding": 8
        }
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "difference",
            "title": "Разность измерений",
            "code": {
              "$concat": [
                {
                  "$format": "number",
                  "value": {
                    "$ref": "delta"
                  },
                  "digits": 4
                },
                " мм"
              ]
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          },
          {
            "kind": "metric",
            "id": "uncertainty",
            "title": "Неопределённость разности",
            "code": {
              "$concat": [
                {
                  "$format": "number",
                  "value": {
                    "$ref": "combined"
                  },
                  "digits": 4
                },
                " мм"
              ]
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          }
        ]
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "normalized",
            "title": "Нормированное расхождение",
            "code": {
              "$if": {
                "$op": "gt",
                "args": [
                  {
                    "$ref": "combined"
                  },
                  0
                ]
              },
              "then": {
                "$format": "number",
                "value": {
                  "$op": "div",
                  "args": [
                    {
                      "$ref": "delta"
                    },
                    {
                      "$ref": "combined"
                    }
                  ]
                },
                "digits": 3
              },
              "else": "—"
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          },
          {
            "kind": "metric",
            "id": "boundary",
            "title": "Условная граница (k = 2)",
            "code": {
              "$concat": [
                {
                  "$format": "number",
                  "value": {
                    "$ref": "limit"
                  },
                  "digits": 4
                },
                " мм"
              ]
            },
            "width": 248,
            "style": {
              "fontSize": 14,
              "valueSize": 24,
              "padding": 8
            }
          }
        ]
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$op": "eq",
            "args": [
              {
                "$ref": "combined"
              },
              0
            ]
          },
          "then": "При нулевой неопределённости нормированное расхождение не определено.",
          "else": {
            "$if": {
              "$op": "lte",
              "args": [
                {
                  "$ref": "delta"
                },
                {
                  "$ref": "limit"
                }
              ]
            },
            "then": "Разность не превышает условную границу сравнения.",
            "else": "Разность превышает условную границу сравнения."
          }
        },
        "width": 520,
        "style": {
          "fontSize": 13,
          "padding": 0,
          "textAlign": "start"
        }
      }
    ]
  }
}
```

## Четыре независимые хронологии

Временные полосы реализованы штатным `timeline` с общей числовой осью. Годы выбраны исключительно для демонстрации расположения интервалов.

```diagram
{
  "title": "Четыре независимые хронологии",
  "caption": "Условные числовые координаты начала и конца интервалов, не канонические даты.",
  "body": {
    "kind": "chart",
    "id": "histories",
    "chartType": "timeline",
    "width": 600,
    "height": 280,
    "xDomain": [
      1500,
      2026
    ],
    "intervals": [
      {
        "id": "history-0",
        "label": "Род",
        "start": 1500,
        "end": 2026,
        "style": {
          "fill": "#B2945E",
          "stroke": "#B2945E"
        }
      },
      {
        "id": "history-1",
        "label": "Капитал",
        "start": 1600,
        "end": 2026,
        "style": {
          "fill": "#6A9D89",
          "stroke": "#6A9D89"
        }
      },
      {
        "id": "history-2",
        "label": "Vertex",
        "start": 1720,
        "end": 2026,
        "style": {
          "fill": "#A58CB6",
          "stroke": "#A58CB6"
        }
      },
      {
        "id": "history-3",
        "label": "Halyard",
        "start": 1900,
        "end": 2026,
        "style": {
          "fill": "#5893B0",
          "stroke": "#5893B0"
        }
      }
    ]
  }
}
```

## Соперники меняются ролями

`interpolation: "smooth"` строит сглаженную кривую через исходные отсчёты, не выходя за их локальные границы. Маркеры остаются на исходных значениях.

```diagram
{
  "title": "Соперники меняются ролями",
  "caption": "Концептуальная модель, а не численная психологическая оценка.",
  "body": {
    "kind": "chart",
    "id": "rivals",
    "chartType": "line",
    "width": 600,
    "height": 300,
    "xValues": [
      "Книга I",
      "I → II",
      "Книга II",
      "II → III",
      "Книга III"
    ],
    "yDomain": [
      0,
      10
    ],
    "interpolation": "smooth",
    "series": [
      {
        "id": "victor",
        "label": "Виктор",
        "values": [
          1,
          2,
          5,
          8,
          9
        ],
        "style": {
          "stroke": "#5893B0",
          "strokeWidth": 3
        }
      },
      {
        "id": "dorian",
        "label": "Дориан",
        "values": [
          9,
          8,
          5,
          2,
          1
        ],
        "style": {
          "stroke": "#B2945E",
          "strokeWidth": 3
        }
      }
    ]
  }
}
```

## Дуга ощущения контроля

Тот же режим работает для `area`. Измените последнюю точку: заполненный контур перестраивается с существующей анимацией вершин.

```diagram
{
  "title": "Дуга ощущения контроля",
  "caption": "Условная литературная модель, не психологическое измерение.",
  "controls": [
    {
      "kind": "slider",
      "id": "recovery",
      "label": "Новая цель",
      "min": 3,
      "max": 9,
      "default": 6
    }
  ],
  "body": {
    "kind": "chart",
    "id": "control-arc",
    "chartType": "area",
    "width": 600,
    "height": 300,
    "xValues": [
      "Подготовка",
      "Контроль",
      "Утрата",
      "Новая цель"
    ],
    "yDomain": [
      0,
      10
    ],
    "interpolation": "smooth",
    "series": [
      {
        "id": "arc",
        "label": "Ощущение контроля",
        "values": [
          4,
          9,
          1,
          {
            "$var": "recovery"
          }
        ],
        "style": {
          "stroke": "#5893B0",
          "fill": "#5893B0",
          "fillOpacity": 0.14,
          "strokeWidth": 3
        }
      }
    ]
  }
}
```

## Физика простого маятника

Координаты груза вычисляются через `sin` и `cos` из длины, времени и периода. Используйте слайдер, шаги или проигрывание; формула периода обновляется вместе с моделью.

```diagram
{
  "title": "Физика простого маятника",
  "caption": "Модель малых углов, g = 9,81 м/с². 12 дискретных кадров по 0,1 с; проигрывание замедлено. Между кадрами используется обычная геометрическая интерполяция, не точное решение по реальному времени.",
  "controls": [
    {
      "kind": "slider",
      "id": "length",
      "label": "Длина маятника B, м",
      "min": 0.25,
      "max": 1.5,
      "step": 0.05,
      "default": 1
    },
    {
      "kind": "steps",
      "id": "frame",
      "label": "Время модели",
      "default": 0,
      "options": [
        {
          "value": 0,
          "label": "0.0 с"
        },
        {
          "value": 1,
          "label": "0.1 с"
        },
        {
          "value": 2,
          "label": "0.2 с"
        },
        {
          "value": 3,
          "label": "0.3 с"
        },
        {
          "value": 4,
          "label": "0.4 с"
        },
        {
          "value": 5,
          "label": "0.5 с"
        },
        {
          "value": 6,
          "label": "0.6 с"
        },
        {
          "value": 7,
          "label": "0.7 с"
        },
        {
          "value": 8,
          "label": "0.8 с"
        },
        {
          "value": 9,
          "label": "0.9 с"
        },
        {
          "value": 10,
          "label": "1.0 с"
        },
        {
          "value": 11,
          "label": "1.1 с"
        }
      ],
      "playback": {
        "interval": 500
      }
    }
  ],
  "data": {
    "periodA": {
      "$op": "mul",
      "args": [
        6.283185307179586,
        {
          "$op": "sqrt",
          "args": [
            0.0254841997961264
          ]
        }
      ]
    },
    "periodB": {
      "$op": "mul",
      "args": [
        6.283185307179586,
        {
          "$op": "sqrt",
          "args": [
            {
              "$op": "div",
              "args": [
                {
                  "$var": "length"
                },
                9.81
              ]
            }
          ]
        }
      ]
    },
    "time": {
      "$op": "mul",
      "args": [
        {
          "$var": "frame"
        },
        0.1
      ]
    }
  },
  "actions": [
    {
      "id": "reset",
      "label": "Сбросить",
      "updates": [
        {
          "target": "length",
          "op": "reset"
        },
        {
          "target": "frame",
          "op": "reset"
        }
      ]
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 575,
    "height": 445,
    "children": [
      {
        "kind": "line",
        "x": 85,
        "y": 22,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 120,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 5
        }
      },
      {
        "kind": "line",
        "x": 145,
        "y": 26,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": {
              "$op": "mul",
              "args": [
                145,
                0.25
              ]
            }
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeOpacity": 0.55,
          "dashed": true,
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "polyline",
        "id": "rod-a",
        "x": 80,
        "y": 26,
        "points": [
          {
            "x": 65,
            "y": 0
          },
          {
            "x": {
              "$op": "div",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    65,
                    {
                      "$op": "sub",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            145,
                            {
                              "$op": "mul",
                              "args": [
                                {
                                  "$op": "mul",
                                  "args": [
                                    145,
                                    0.25
                                  ]
                                },
                                {
                                  "$op": "sin",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        0.22,
                                        {
                                          "$op": "cos",
                                          "args": [
                                            {
                                              "$op": "div",
                                              "args": [
                                                {
                                                  "$op": "mul",
                                                  "args": [
                                                    6.283185307179586,
                                                    {
                                                      "$ref": "time"
                                                    }
                                                  ]
                                                },
                                                {
                                                  "$ref": "periodA"
                                                }
                                              ]
                                            }
                                          ]
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        },
                        80
                      ]
                    }
                  ]
                },
                2
              ]
            },
            "y": {
              "$op": "div",
              "args": [
                {
                  "$op": "sub",
                  "args": [
                    {
                      "$op": "add",
                      "args": [
                        26,
                        {
                          "$op": "mul",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                145,
                                0.25
                              ]
                            },
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "mul",
                                  "args": [
                                    0.22,
                                    {
                                      "$op": "cos",
                                      "args": [
                                        {
                                          "$op": "div",
                                          "args": [
                                            {
                                              "$op": "mul",
                                              "args": [
                                                6.283185307179586,
                                                {
                                                  "$ref": "time"
                                                }
                                              ]
                                            },
                                            {
                                              "$ref": "periodA"
                                            }
                                          ]
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    },
                    26
                  ]
                },
                2
              ]
            }
          },
          {
            "x": {
              "$op": "sub",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    145,
                    {
                      "$op": "mul",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            145,
                            0.25
                          ]
                        },
                        {
                          "$op": "sin",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                0.22,
                                {
                                  "$op": "cos",
                                  "args": [
                                    {
                                      "$op": "div",
                                      "args": [
                                        {
                                          "$op": "mul",
                                          "args": [
                                            6.283185307179586,
                                            {
                                              "$ref": "time"
                                            }
                                          ]
                                        },
                                        {
                                          "$ref": "periodA"
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                80
              ]
            },
            "y": {
              "$op": "sub",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    26,
                    {
                      "$op": "mul",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            145,
                            0.25
                          ]
                        },
                        {
                          "$op": "cos",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                0.22,
                                {
                                  "$op": "cos",
                                  "args": [
                                    {
                                      "$op": "div",
                                      "args": [
                                        {
                                          "$op": "mul",
                                          "args": [
                                            6.283185307179586,
                                            {
                                              "$ref": "time"
                                            }
                                          ]
                                        },
                                        {
                                          "$ref": "periodA"
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                26
              ]
            }
          }
        ],
        "style": {
          "stroke": "#5893B0",
          "strokeWidth": 3
        }
      },
      {
        "kind": "circle",
        "id": "bob-a",
        "x": {
          "$op": "sub",
          "args": [
            {
              "$op": "add",
              "args": [
                145,
                {
                  "$op": "mul",
                  "args": [
                    {
                      "$op": "mul",
                      "args": [
                        145,
                        0.25
                      ]
                    },
                    {
                      "$op": "sin",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            0.22,
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "div",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        6.283185307179586,
                                        {
                                          "$ref": "time"
                                        }
                                      ]
                                    },
                                    {
                                      "$ref": "periodA"
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            12
          ]
        },
        "y": {
          "$op": "sub",
          "args": [
            {
              "$op": "add",
              "args": [
                26,
                {
                  "$op": "mul",
                  "args": [
                    {
                      "$op": "mul",
                      "args": [
                        145,
                        0.25
                      ]
                    },
                    {
                      "$op": "cos",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            0.22,
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "div",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        6.283185307179586,
                                        {
                                          "$ref": "time"
                                        }
                                      ]
                                    },
                                    {
                                      "$ref": "periodA"
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            12
          ]
        },
        "width": 24,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Маятник A",
        "x": 25,
        "y": 260,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "id": "length-a",
        "text": {
          "$concat": [
            {
              "$format": "number",
              "value": 0.25,
              "digits": 2
            },
            " м"
          ]
        },
        "x": 25,
        "y": 286,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "id": "period-a",
        "text": {
          "$concat": [
            "T = ",
            {
              "$format": "number",
              "value": {
                "$ref": "periodA"
              },
              "digits": 2
            },
            " с"
          ]
        },
        "x": 25,
        "y": 310,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "line",
        "x": 370,
        "y": 22,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 120,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 5
        }
      },
      {
        "kind": "line",
        "x": 430,
        "y": 26,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": {
              "$op": "mul",
              "args": [
                145,
                {
                  "$var": "length"
                }
              ]
            }
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeOpacity": 0.55,
          "dashed": true,
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "polyline",
        "id": "rod-b",
        "x": 365,
        "y": 26,
        "points": [
          {
            "x": 65,
            "y": 0
          },
          {
            "x": {
              "$op": "div",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    65,
                    {
                      "$op": "sub",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            430,
                            {
                              "$op": "mul",
                              "args": [
                                {
                                  "$op": "mul",
                                  "args": [
                                    145,
                                    {
                                      "$var": "length"
                                    }
                                  ]
                                },
                                {
                                  "$op": "sin",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        0.22,
                                        {
                                          "$op": "cos",
                                          "args": [
                                            {
                                              "$op": "div",
                                              "args": [
                                                {
                                                  "$op": "mul",
                                                  "args": [
                                                    6.283185307179586,
                                                    {
                                                      "$ref": "time"
                                                    }
                                                  ]
                                                },
                                                {
                                                  "$ref": "periodB"
                                                }
                                              ]
                                            }
                                          ]
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        },
                        365
                      ]
                    }
                  ]
                },
                2
              ]
            },
            "y": {
              "$op": "div",
              "args": [
                {
                  "$op": "sub",
                  "args": [
                    {
                      "$op": "add",
                      "args": [
                        26,
                        {
                          "$op": "mul",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                145,
                                {
                                  "$var": "length"
                                }
                              ]
                            },
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "mul",
                                  "args": [
                                    0.22,
                                    {
                                      "$op": "cos",
                                      "args": [
                                        {
                                          "$op": "div",
                                          "args": [
                                            {
                                              "$op": "mul",
                                              "args": [
                                                6.283185307179586,
                                                {
                                                  "$ref": "time"
                                                }
                                              ]
                                            },
                                            {
                                              "$ref": "periodB"
                                            }
                                          ]
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    },
                    26
                  ]
                },
                2
              ]
            }
          },
          {
            "x": {
              "$op": "sub",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    430,
                    {
                      "$op": "mul",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            145,
                            {
                              "$var": "length"
                            }
                          ]
                        },
                        {
                          "$op": "sin",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                0.22,
                                {
                                  "$op": "cos",
                                  "args": [
                                    {
                                      "$op": "div",
                                      "args": [
                                        {
                                          "$op": "mul",
                                          "args": [
                                            6.283185307179586,
                                            {
                                              "$ref": "time"
                                            }
                                          ]
                                        },
                                        {
                                          "$ref": "periodB"
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                365
              ]
            },
            "y": {
              "$op": "sub",
              "args": [
                {
                  "$op": "add",
                  "args": [
                    26,
                    {
                      "$op": "mul",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            145,
                            {
                              "$var": "length"
                            }
                          ]
                        },
                        {
                          "$op": "cos",
                          "args": [
                            {
                              "$op": "mul",
                              "args": [
                                0.22,
                                {
                                  "$op": "cos",
                                  "args": [
                                    {
                                      "$op": "div",
                                      "args": [
                                        {
                                          "$op": "mul",
                                          "args": [
                                            6.283185307179586,
                                            {
                                              "$ref": "time"
                                            }
                                          ]
                                        },
                                        {
                                          "$ref": "periodB"
                                        }
                                      ]
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                26
              ]
            }
          }
        ],
        "style": {
          "stroke": "#5893B0",
          "strokeWidth": 3
        }
      },
      {
        "kind": "circle",
        "id": "bob-b",
        "x": {
          "$op": "sub",
          "args": [
            {
              "$op": "add",
              "args": [
                430,
                {
                  "$op": "mul",
                  "args": [
                    {
                      "$op": "mul",
                      "args": [
                        145,
                        {
                          "$var": "length"
                        }
                      ]
                    },
                    {
                      "$op": "sin",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            0.22,
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "div",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        6.283185307179586,
                                        {
                                          "$ref": "time"
                                        }
                                      ]
                                    },
                                    {
                                      "$ref": "periodB"
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            12
          ]
        },
        "y": {
          "$op": "sub",
          "args": [
            {
              "$op": "add",
              "args": [
                26,
                {
                  "$op": "mul",
                  "args": [
                    {
                      "$op": "mul",
                      "args": [
                        145,
                        {
                          "$var": "length"
                        }
                      ]
                    },
                    {
                      "$op": "cos",
                      "args": [
                        {
                          "$op": "mul",
                          "args": [
                            0.22,
                            {
                              "$op": "cos",
                              "args": [
                                {
                                  "$op": "div",
                                  "args": [
                                    {
                                      "$op": "mul",
                                      "args": [
                                        6.283185307179586,
                                        {
                                          "$ref": "time"
                                        }
                                      ]
                                    },
                                    {
                                      "$ref": "periodB"
                                    }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            12
          ]
        },
        "width": 24,
        "style": {
          "fill": "#5893B0",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "text",
        "text": "Маятник B",
        "x": 310,
        "y": 260,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "id": "length-b",
        "text": {
          "$concat": [
            {
              "$format": "number",
              "value": {
                "$var": "length"
              },
              "digits": 2
            },
            " м"
          ]
        },
        "x": 310,
        "y": 286,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "id": "period-b",
        "text": {
          "$concat": [
            "T = ",
            {
              "$format": "number",
              "value": {
                "$ref": "periodB"
              },
              "digits": 2
            },
            " с"
          ]
        },
        "x": 310,
        "y": 310,
        "width": 240,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "T ≈ 2π √(L/g)",
        "x": 0,
        "y": 350,
        "width": 575,
        "style": {
          "fontSize": 18,
          "padding": 0
        }
      },
      {
        "kind": "metric",
        "id": "ratio",
        "title": "Отношение периодов B/A",
        "code": {
          "$format": "number",
          "value": {
            "$op": "div",
            "args": [
              {
                "$ref": "periodB"
              },
              {
                "$ref": "periodA"
              }
            ]
          },
          "digits": 2
        },
        "x": 125,
        "y": 389,
        "width": 325,
        "style": {
          "fontSize": 14,
          "valueSize": 22,
          "padding": 0
        }
      }
    ]
  }
}
```

## Отражение плана

Карточки и сетка составлены из простых прямоугольников, линий и текста. Переключатель меняет координаты выделения и подписи.

```diagram
{
  "title": "Отражение плана",
  "caption": "Горизонтальное отражение переставляет левый и правый столбцы; верхнее направление остаётся прежним.",
  "controls": [
    {
      "kind": "toggle",
      "id": "mirrored",
      "label": "Отразить правый план",
      "default": true
    }
  ],
  "body": {
    "kind": "canvas",
    "width": 540,
    "height": 215,
    "children": [
      {
        "kind": "text",
        "text": "N",
        "x": 22,
        "y": 5,
        "width": 144,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "N",
        "x": 374,
        "y": 5,
        "width": 144,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "rect",
        "x": 22,
        "y": 32,
        "width": 144,
        "height": 144,
        "style": {
          "fillOpacity": 0,
          "stroke": "#8191A3",
          "strokeWidth": 1.4
        }
      },
      {
        "kind": "line",
        "x": 94,
        "y": 32,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 144
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 22,
        "y": 104,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 144,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "text",
        "text": "R",
        "x": 22,
        "y": 52,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "S",
        "x": 94,
        "y": 52,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "Q",
        "x": 22,
        "y": 124,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "P",
        "x": 94,
        "y": 124,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "left-mark",
        "x": 38,
        "y": 48,
        "width": 40,
        "style": {
          "fillOpacity": 0,
          "stroke": "#B2945E",
          "strokeWidth": 3
        }
      },
      {
        "kind": "rect",
        "x": 374,
        "y": 32,
        "width": 144,
        "height": 144,
        "style": {
          "fillOpacity": 0,
          "stroke": "#8191A3",
          "strokeWidth": 1.4
        }
      },
      {
        "kind": "line",
        "x": 446,
        "y": 32,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 144
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 374,
        "y": 104,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 144,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$var": "mirrored"
          },
          "then": "S",
          "else": "R"
        },
        "x": 374,
        "y": 52,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$var": "mirrored"
          },
          "then": "R",
          "else": "S"
        },
        "x": 446,
        "y": 52,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$var": "mirrored"
          },
          "then": "P",
          "else": "Q"
        },
        "x": 374,
        "y": 124,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": {
          "$if": {
            "$var": "mirrored"
          },
          "then": "Q",
          "else": "P"
        },
        "x": 446,
        "y": 124,
        "width": 72,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "circle",
        "id": "right-mark",
        "x": {
          "$op": "add",
          "args": [
            390,
            {
              "$if": {
                "$var": "mirrored"
              },
              "then": 72,
              "else": 0
            }
          ]
        },
        "y": 48,
        "width": 40,
        "style": {
          "fillOpacity": 0,
          "stroke": "#B2945E",
          "strokeWidth": 3
        }
      },
      {
        "kind": "line",
        "x": 218,
        "y": 104,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 104,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "polyline",
        "x": 306,
        "y": 94,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 16,
            "y": 10
          },
          {
            "x": 0,
            "y": 20
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "text",
        "text": "Исходный план",
        "x": 0,
        "y": 188,
        "width": 188,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "Преобразованный план",
        "x": 350,
        "y": 188,
        "width": 188,
        "style": {
          "fontSize": 14,
          "padding": 0
        }
      }
    ]
  }
}
```

## Музыкальные интервалы

Нотный стан, ноты и подписи собираются в одном холсте из обычных векторных примитивов. Это не музыкальная нотация общего назначения.

```diagram
{
  "title": "Музыкальные интервалы",
  "caption": "Условные карточки интервалов C–D, C–E, C–F, C–G. Высота ноты задаётся геометрически; звукового воспроизведения нет.",
  "body": {
    "kind": "canvas",
    "width": 560,
    "height": 220,
    "children": [
      {
        "kind": "rect",
        "x": 4,
        "y": 2,
        "width": 132,
        "height": 208,
        "style": {
          "radius": 12,
          "fill": "#8191A3",
          "fillOpacity": 0.08,
          "stroke": "#8191A3",
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "text",
        "text": "A",
        "x": 4,
        "y": 12,
        "width": 132,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "path",
        "x": 19,
        "y": 61,
        "commands": [
          {
            "op": "M",
            "x": 0,
            "y": 0
          },
          {
            "op": "L",
            "x": 102,
            "y": 0
          },
          {
            "op": "M",
            "x": 0,
            "y": 12
          },
          {
            "op": "L",
            "x": 102,
            "y": 12
          },
          {
            "op": "M",
            "x": 0,
            "y": 24
          },
          {
            "op": "L",
            "x": 102,
            "y": 24
          },
          {
            "op": "M",
            "x": 0,
            "y": 36
          },
          {
            "op": "L",
            "x": 102,
            "y": 36
          },
          {
            "op": "M",
            "x": 0,
            "y": 48
          },
          {
            "op": "L",
            "x": 102,
            "y": 48
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 29,
        "y": 121,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 29,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "circle",
        "x": 35,
        "y": 116,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 43,
        "y": 82,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "circle",
        "x": 82,
        "y": 92,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 90,
        "y": 58,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "text",
        "text": "C–G",
        "x": 4,
        "y": 145,
        "width": 132,
        "style": {
          "fontSize": 19,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "N",
        "x": 4,
        "y": 177,
        "width": 132,
        "style": {
          "fontSize": 18,
          "padding": 0
        }
      },
      {
        "kind": "rect",
        "x": 143,
        "y": 2,
        "width": 132,
        "height": 208,
        "style": {
          "radius": 12,
          "fill": "#8191A3",
          "fillOpacity": 0.08,
          "stroke": "#8191A3",
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "text",
        "text": "B",
        "x": 143,
        "y": 12,
        "width": 132,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "path",
        "x": 158,
        "y": 61,
        "commands": [
          {
            "op": "M",
            "x": 0,
            "y": 0
          },
          {
            "op": "L",
            "x": 102,
            "y": 0
          },
          {
            "op": "M",
            "x": 0,
            "y": 12
          },
          {
            "op": "L",
            "x": 102,
            "y": 12
          },
          {
            "op": "M",
            "x": 0,
            "y": 24
          },
          {
            "op": "L",
            "x": 102,
            "y": 24
          },
          {
            "op": "M",
            "x": 0,
            "y": 36
          },
          {
            "op": "L",
            "x": 102,
            "y": 36
          },
          {
            "op": "M",
            "x": 0,
            "y": 48
          },
          {
            "op": "L",
            "x": 102,
            "y": 48
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 168,
        "y": 121,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 29,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "circle",
        "x": 174,
        "y": 116,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 182,
        "y": 82,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "circle",
        "x": 221,
        "y": 110,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 229,
        "y": 76,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "text",
        "text": "C–D",
        "x": 143,
        "y": 145,
        "width": 132,
        "style": {
          "fontSize": 19,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "E",
        "x": 143,
        "y": 177,
        "width": 132,
        "style": {
          "fontSize": 18,
          "padding": 0
        }
      },
      {
        "kind": "rect",
        "x": 282,
        "y": 2,
        "width": 132,
        "height": 208,
        "style": {
          "radius": 12,
          "fill": "#8191A3",
          "fillOpacity": 0.08,
          "stroke": "#8191A3",
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "text",
        "text": "C",
        "x": 282,
        "y": 12,
        "width": 132,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "path",
        "x": 297,
        "y": 61,
        "commands": [
          {
            "op": "M",
            "x": 0,
            "y": 0
          },
          {
            "op": "L",
            "x": 102,
            "y": 0
          },
          {
            "op": "M",
            "x": 0,
            "y": 12
          },
          {
            "op": "L",
            "x": 102,
            "y": 12
          },
          {
            "op": "M",
            "x": 0,
            "y": 24
          },
          {
            "op": "L",
            "x": 102,
            "y": 24
          },
          {
            "op": "M",
            "x": 0,
            "y": 36
          },
          {
            "op": "L",
            "x": 102,
            "y": 36
          },
          {
            "op": "M",
            "x": 0,
            "y": 48
          },
          {
            "op": "L",
            "x": 102,
            "y": 48
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 307,
        "y": 121,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 29,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "circle",
        "x": 313,
        "y": 116,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 321,
        "y": 82,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "circle",
        "x": 360,
        "y": 98,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 368,
        "y": 64,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "text",
        "text": "C–F",
        "x": 282,
        "y": 145,
        "width": 132,
        "style": {
          "fontSize": 19,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "S",
        "x": 282,
        "y": 177,
        "width": 132,
        "style": {
          "fontSize": 18,
          "padding": 0
        }
      },
      {
        "kind": "rect",
        "x": 421,
        "y": 2,
        "width": 132,
        "height": 208,
        "style": {
          "radius": 12,
          "fill": "#8191A3",
          "fillOpacity": 0.08,
          "stroke": "#8191A3",
          "strokeWidth": 1.2
        }
      },
      {
        "kind": "text",
        "text": "D",
        "x": 421,
        "y": 12,
        "width": 132,
        "style": {
          "fontSize": 20,
          "padding": 0
        }
      },
      {
        "kind": "path",
        "x": 436,
        "y": 61,
        "commands": [
          {
            "op": "M",
            "x": 0,
            "y": 0
          },
          {
            "op": "L",
            "x": 102,
            "y": 0
          },
          {
            "op": "M",
            "x": 0,
            "y": 12
          },
          {
            "op": "L",
            "x": 102,
            "y": 12
          },
          {
            "op": "M",
            "x": 0,
            "y": 24
          },
          {
            "op": "L",
            "x": 102,
            "y": 24
          },
          {
            "op": "M",
            "x": 0,
            "y": 36
          },
          {
            "op": "L",
            "x": 102,
            "y": 36
          },
          {
            "op": "M",
            "x": 0,
            "y": 48
          },
          {
            "op": "L",
            "x": 102,
            "y": 48
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "line",
        "x": 446,
        "y": 121,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 29,
            "y": 0
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 1
        }
      },
      {
        "kind": "circle",
        "x": 452,
        "y": 116,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 460,
        "y": 82,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "circle",
        "x": 499,
        "y": 104,
        "width": 10,
        "style": {
          "fill": "#8191A3",
          "fillOpacity": 1,
          "strokeWidth": 0
        }
      },
      {
        "kind": "line",
        "x": 507,
        "y": 70,
        "points": [
          {
            "x": 0,
            "y": 0
          },
          {
            "x": 0,
            "y": 39
          }
        ],
        "style": {
          "stroke": "#8191A3",
          "strokeWidth": 2
        }
      },
      {
        "kind": "text",
        "text": "C–E",
        "x": 421,
        "y": 145,
        "width": 132,
        "style": {
          "fontSize": 19,
          "padding": 0
        }
      },
      {
        "kind": "text",
        "text": "W",
        "x": 421,
        "y": 177,
        "width": 132,
        "style": {
          "fontSize": 18,
          "padding": 0
        }
      }
    ]
  }
}
```

## Где искать другие примеры

Разделы 3.4–3.6: редакторы, память и анимация. 3.7–3.9: состояние, компоненты и инспектор. 3.12–3.14: коллекции, архитектура, алгоритмы и деревья. 3.15–3.16: свободное размещение, Git-подобная история и соединения. 3.17–3.19: восемь типов графиков и встроенные изображения. Для интеграции вне Book используйте README пакета `@cvolo/visuals` и JSON Schema.
