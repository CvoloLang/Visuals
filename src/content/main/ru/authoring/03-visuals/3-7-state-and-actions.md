# 3.7 Состояние и действия

Обычные контролы, редакторы и кнопки используют единую модель состояния. Данные автора не исполняются как JavaScript. Выражения вычисляются детерминированно, а каждое изменение проверяется по объявлению контрола.

## Стек и общая область состояния


```diagram
{
  "title": "Операции над стеком",
  "caption": "Элементы расположены снизу стека к вершине. Максимальная ёмкость этого учебного примера — 6.",
  "width": 700,
  "controls": [
    {
      "kind": "list",
      "id": "items",
      "label": "Элементы",
      "itemType": "number",
      "maxLength": 6,
      "default": [
        10,
        20,
        30
      ]
    },
    {
      "kind": "number",
      "id": "value",
      "label": "Значение",
      "min": -9999,
      "max": 9999,
      "step": 1,
      "default": 40
    }
  ],
  "shared": {
    "scope": "stack-example",
    "controls": [
      "items"
    ]
  },
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
      ]
    },
    "topIndex": {
      "$op": "sub",
      "args": [
        {
          "$ref": "count"
        },
        1
      ]
    }
  },
  "actions": [
    {
      "id": "push",
      "label": "Push",
      "enabledWhen": {
        "$op": "lt",
        "args": [
          {
            "$ref": "count"
          },
          6
        ]
      },
      "updates": [
        {
          "target": "items",
          "op": "append",
          "value": {
            "$var": "value"
          }
        }
      ]
    },
    {
      "id": "pop",
      "label": "Pop",
      "enabledWhen": {
        "$op": "gt",
        "args": [
          {
            "$ref": "count"
          },
          0
        ]
      },
      "updates": [
        {
          "target": "items",
          "op": "remove"
        }
      ]
    },
    {
      "id": "reset",
      "label": "Сбросить",
      "updates": [
        {
          "target": "items",
          "op": "reset"
        },
        {
          "target": "value",
          "op": "reset"
        }
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Дно → вершина"
      },
      {
        "kind": "row",
        "gap": 5,
        "children": {
          "$if": {
            "$op": "gt",
            "args": [
              {
                "$ref": "count"
              },
              0
            ]
          },
          "then": {
            "$map": {
              "$var": "items"
            },
            "as": "entry",
            "index": "position",
            "template": {
              "kind": "node",
              "id": {
                "$concat": [
                  "stack-",
                  {
                    "$var": "position"
                  }
                ]
              },
              "title": {
                "$format": "number",
                "value": {
                  "$var": "entry"
                }
              },
              "text": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    {
                      "$ref": "topIndex"
                    }
                  ]
                },
                "then": "Top",
                "else": {
                  "$concat": [
                    "[",
                    {
                      "$var": "position"
                    },
                    "]"
                  ]
                }
              },
              "width": 92,
              "tone": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    {
                      "$ref": "topIndex"
                    }
                  ]
                },
                "then": "owner",
                "else": "read"
              }
            }
          },
          "else": [
            {
              "kind": "node",
              "title": "Пустой стек",
              "width": 240
            }
          ]
        }
      }
    ]
  }
}
```

Следующая схема использует то же состояние стека. Изменения из первой схемы обновляют оба представления; значение поля ввода `value` остаётся локальным.

```diagram
{
  "title": "Состояние стека",
  "width": 700,
  "controls": [
    {
      "kind": "list",
      "id": "items",
      "label": "Элементы",
      "itemType": "number",
      "maxLength": 6,
      "default": [
        10,
        20,
        30
      ]
    }
  ],
  "shared": {
    "scope": "stack-example",
    "controls": [
      "items"
    ]
  },
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
      ]
    },
    "topIndex": {
      "$op": "sub",
      "args": [
        {
          "$ref": "count"
        },
        1
      ]
    }
  },
  "body": {
    "kind": "row",
    "gap": 12,
    "children": [
      {
        "kind": "metric",
        "id": "metric-1",
        "title": "Count",
        "code": {
          "$format": "number",
          "value": {
            "$ref": "count"
          }
        },
        "width": 170,
        "style": {
          "valueSize": 23
        }
      },
      {
        "kind": "metric",
        "id": "metric-2",
        "title": "Sum",
        "code": {
          "$format": "number",
          "value": {
            "$op": "sum",
            "args": [
              {
                "$var": "items"
              }
            ]
          }
        },
        "width": 170,
        "style": {
          "valueSize": 23
        }
      },
      {
        "kind": "metric",
        "id": "metric-3",
        "title": "Top",
        "code": {
          "$if": {
            "$op": "gt",
            "args": [
              {
                "$ref": "count"
              },
              0
            ]
          },
          "then": {
            "$format": "number",
            "value": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                {
                  "$ref": "topIndex"
                }
              ]
            }
          },
          "else": "—"
        },
        "width": 170,
        "style": {
          "valueSize": 23
        }
      }
    ]
  }
}
```

`list` — скрытая переменная с однородными скалярными элементами (`number`, `string` или `boolean`). `maxLength` задаёт ёмкость от 1 до 128; пустой список допустим. Контролы `number`, `text` и `toggle` предоставляют ввод чисел, строк и логических значений. У числового ввода значение принимается после завершения редактирования.

Действия объявляются массивом `actions`. Кнопка получает `id`, `label`, необязательное булево выражение `enabledWhen` и `updates` (1–8 операций). Операции выполняются по порядку: `set`, `increment` (по умолчанию +1), `toggle`, `append`, `remove` (по умолчанию последний элемент, либо `index`), `reset`. При ошибке изменение отклоняется целиком. Действия поддерживают скалярные контролы и `list`; специализированные редакторы пока управляют своим состоянием самостоятельно.

`shared.scope` задаёт именованную область в пределах одной статьи или автономного HTML. `shared.controls` перечисляет общие ID. Совпадающие общие контролы должны иметь одинаковые тип, начальные значения и ограничения; подписи могут различаться. Прочие значения остаются локальными. Общее состояние не сохраняется при переходе к другой статье. Экспорт отдельного SVG содержит текущее состояние только выбранной схемы.

## Вычисления и битовые операции

```diagram
{
  "title": "Битовые операции",
  "caption": "Операнды и результат — беззнаковые 8-битовые значения.",
  "width": 740,
  "controls": [
    {
      "kind": "bits",
      "id": "a",
      "label": "A",
      "count": 8,
      "default": 182
    },
    {
      "kind": "bits",
      "id": "b",
      "label": "B",
      "count": 8,
      "default": 108
    },
    {
      "kind": "tabs",
      "id": "operation",
      "label": "Операция",
      "options": [
        {
          "label": "AND",
          "value": "AND"
        },
        {
          "label": "OR",
          "value": "OR"
        },
        {
          "label": "XOR",
          "value": "XOR"
        }
      ],
      "default": "AND"
    }
  ],
  "data": {
    "result": {
      "$switch": "operation",
      "cases": {
        "AND": {
          "$op": "bitAnd",
          "args": [
            {
              "$var": "a"
            },
            {
              "$var": "b"
            },
            8
          ]
        },
        "OR": {
          "$op": "bitOr",
          "args": [
            {
              "$var": "a"
            },
            {
              "$var": "b"
            },
            8
          ]
        },
        "XOR": {
          "$op": "bitXor",
          "args": [
            {
              "$var": "a"
            },
            {
              "$var": "b"
            },
            8
          ]
        }
      }
    }
  },
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "A",
            "code": {
              "$format": "number",
              "value": {
                "$var": "a"
              }
            },
            "width": 170,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "B",
            "code": {
              "$format": "number",
              "value": {
                "$var": "b"
              }
            },
            "width": 170,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Result",
            "code": {
              "$format": "number",
              "value": {
                "$ref": "result"
              }
            },
            "width": 170,
            "style": {
              "valueSize": 23
            }
          }
        ]
      },
      {
        "kind": "row",
        "gap": 4,
        "children": {
          "$map": [
            7,
            6,
            5,
            4,
            3,
            2,
            1,
            0
          ],
          "as": "bit",
          "template": {
            "kind": "node",
            "id": {
              "$concat": [
                "result-",
                {
                  "$var": "bit"
                }
              ]
            },
            "width": 68,
            "title": {
              "$format": "number",
              "value": {
                "$op": "bitAnd",
                "args": [
                  {
                    "$op": "shiftRight",
                    "args": [
                      {
                        "$ref": "result"
                      },
                      {
                        "$var": "bit"
                      },
                      8
                    ]
                  },
                  1,
                  8
                ]
              }
            },
            "text": {
              "$format": "number",
              "value": {
                "$var": "bit"
              }
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "bitAnd",
                    "args": [
                      {
                        "$op": "shiftRight",
                        "args": [
                          {
                            "$ref": "result"
                          },
                          {
                            "$var": "bit"
                          },
                          8
                        ]
                      },
                      1,
                      8
                    ]
                  },
                  1
                ]
              },
              "then": "success",
              "else": "neutral"
            }
          }
        }
      }
    ]
  }
}
```

`$op` поддерживает `add`, `sub`, `mul`, `div`, `mod`, `min`, `max`, сравнения `eq`, `ne`, `lt`, `lte`, `gt`, `gte`, логические операции `and`, `or`, `not`, а также `length`, `at`, `slice`, `sum`. Сравнения не приводят типы автоматически. `at` и `slice` проверяют границы, `slice` принимает исключающую правую границу.

Битовые операции `bitAnd`, `bitOr`, `bitXor`, `bitNot`, `shiftLeft`, `shiftRight` используют явную разрядность от 1 до 32. Разрядность — последний аргумент. Операнды беззнаковые, сдвиги логические. Логические `and` и `or` проверяют оба операнда; для ленивого выбора используется `$if`.

`$map` принимает массив до 128 элементов, имена `as` и необязательное `index`, а также `template`. Локальные переменные доступны через `$var`; перекрытие существующих переменных запрещено. Это ограниченная генерация списка элементов, не язык сценариев.

## Условное представление

```diagram
{
  "title": "Условное представление",
  "controls": [
    {
      "kind": "text",
      "id": "name",
      "label": "Имя",
      "maxLength": 24,
      "default": "Entry"
    },
    {
      "kind": "toggle",
      "id": "details",
      "label": "Показать детали",
      "default": true
    }
  ],
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "node",
        "title": {
          "$concat": [
            "Type: ",
            {
              "$var": "name"
            }
          ]
        },
        "tone": "owner"
      },
      {
        "$if": {
          "$var": "details"
        },
        "then": {
          "kind": "node",
          "id": "details",
          "text": "Дополнительное пояснение",
          "tone": "read"
        },
        "else": {
          "kind": "space",
          "height": 8
        }
      }
    ]
  }
}
```

`$if` принимает булево выражение и ветви `then` / `else`; вычисляется только выбранная ветвь. `all` при экспорте перебирает конечные варианты `tabs`, `select`, `steps`, `toggle`, но не историю нажатий кнопок или произвольные списки. Для конкретного состояния используется JSON-переопределение или меню SVG в Book.
