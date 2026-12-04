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

## Где искать другие примеры

Разделы 3.4–3.6: редакторы, память и анимация. 3.7–3.9: состояние, компоненты и инспектор. 3.12–3.14: коллекции, архитектура, алгоритмы и деревья. 3.15–3.16: свободное размещение, Git-подобная история и соединения. 3.17–3.19: восемь типов графиков и встроенные изображения. Для интеграции вне Book используйте README пакета `@cvolo/visuals` и JSON Schema.
