# 3.12 Моделирование коллекций

Эти интерактивные модели используют одно и то же ограниченное состояние `list` и декларативные действия. Они показывают логическое поведение коллекций, а не конкретную реализацию или стратегию выделения памяти. Все четыре модели независимы. Лимит в шесть элементов выбран для наглядности; движок поддерживает до 128 скалярных элементов в списке.

## List

Add добавляет в конец; Insert вставляет по индексу (включая Count); «Заменить» меняет существующее значение; RemoveAt удаляет элемент. При недопустимом индексе соответствующая кнопка недоступна.

Щёлкните по ячейке, чтобы выбрать её и подставить текущее значение в поле «Значение». Измените его и нажмите «Заменить». Повторный щелчок снимает выделение (индекс −1); действия по индексу отключаются до нового выбора. Также работают Enter и пробел.

```diagram
{
  "title": "List",
  "width": 740,
  "controls": [
    {
      "kind": "list",
      "id": "items",
      "label": "Items",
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
      "min": -999,
      "max": 999,
      "default": 40
    },
    {
      "kind": "number",
      "id": "index",
      "label": "Индекс",
      "min": -1,
      "max": 5,
      "default": 1
    }
  ],
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
      ]
    }
  },
  "actions": [
    {
      "id": "add",
      "label": "Add",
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
      "id": "insert",
      "label": "Insert",
      "enabledWhen": {
        "$op": "and",
        "args": [
          {
            "$op": "gte",
            "args": [
              {
                "$var": "index"
              },
              0
            ]
          },
          {
            "$op": "and",
            "args": [
              {
                "$op": "lt",
                "args": [
                  {
                    "$ref": "count"
                  },
                  6
                ]
              },
              {
                "$op": "lte",
                "args": [
                  {
                    "$var": "index"
                  },
                  {
                    "$ref": "count"
                  }
                ]
              }
            ]
          }
        ]
      },
      "updates": [
        {
          "target": "items",
          "op": "append",
          "value": {
            "$var": "value"
          }
        },
        {
          "target": "items",
          "op": "set",
          "value": {
            "$map": {
              "$var": "items"
            },
            "as": "entry",
            "index": "position",
            "template": {
              "$if": {
                "$op": "lt",
                "args": [
                  {
                    "$var": "position"
                  },
                  {
                    "$var": "index"
                  }
                ]
              },
              "then": {
                "$var": "entry"
              },
              "else": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    {
                      "$var": "index"
                    }
                  ]
                },
                "then": {
                  "$var": "value"
                },
                "else": {
                  "$op": "at",
                  "args": [
                    {
                      "$var": "items"
                    },
                    {
                      "$op": "sub",
                      "args": [
                        {
                          "$var": "position"
                        },
                        1
                      ]
                    }
                  ]
                }
              }
            }
          }
        }
      ]
    },
    {
      "id": "replace",
      "label": "Заменить",
      "enabledWhen": {
        "$op": "and",
        "args": [
          {
            "$op": "gte",
            "args": [
              {
                "$var": "index"
              },
              0
            ]
          },
          {
            "$op": "lt",
            "args": [
              {
                "$var": "index"
              },
              {
                "$ref": "count"
              }
            ]
          }
        ]
      },
      "updates": [
        {
          "target": "items",
          "op": "set",
          "value": {
            "$map": {
              "$var": "items"
            },
            "as": "entry",
            "index": "position",
            "template": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$var": "position"
                  },
                  {
                    "$var": "index"
                  }
                ]
              },
              "then": {
                "$var": "value"
              },
              "else": {
                "$var": "entry"
              }
            }
          }
        }
      ]
    },
    {
      "id": "remove",
      "label": "RemoveAt",
      "enabledWhen": {
        "$op": "and",
        "args": [
          {
            "$op": "gte",
            "args": [
              {
                "$var": "index"
              },
              0
            ]
          },
          {
            "$op": "lt",
            "args": [
              {
                "$var": "index"
              },
              {
                "$ref": "count"
              }
            ]
          }
        ]
      },
      "updates": [
        {
          "target": "items",
          "op": "remove",
          "index": {
            "$var": "index"
          }
        }
      ]
    },
    {
      "id": "clear",
      "label": "Clear",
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
          "op": "set",
          "value": []
        },
        {
          "target": "index",
          "op": "set",
          "value": -1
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
        },
        {
          "target": "index",
          "op": "reset"
        }
      ]
    },
    {
      "id": "select-0",
      "label": "Выбрать ячейку 0",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          0,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                0
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                0
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                0
              ]
            },
            "then": -1,
            "else": 0
          }
        }
      ]
    },
    {
      "id": "select-1",
      "label": "Выбрать ячейку 1",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          1,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                1
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                1
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                1
              ]
            },
            "then": -1,
            "else": 1
          }
        }
      ]
    },
    {
      "id": "select-2",
      "label": "Выбрать ячейку 2",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          2,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                2
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                2
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                2
              ]
            },
            "then": -1,
            "else": 2
          }
        }
      ]
    },
    {
      "id": "select-3",
      "label": "Выбрать ячейку 3",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          3,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                3
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                3
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                3
              ]
            },
            "then": -1,
            "else": 3
          }
        }
      ]
    },
    {
      "id": "select-4",
      "label": "Выбрать ячейку 4",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          4,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                4
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                4
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                4
              ]
            },
            "then": -1,
            "else": 4
          }
        }
      ]
    },
    {
      "id": "select-5",
      "label": "Выбрать ячейку 5",
      "toolbar": false,
      "enabledWhen": {
        "$op": "lt",
        "args": [
          5,
          {
            "$ref": "count"
          }
        ]
      },
      "updates": [
        {
          "target": "value",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                5
              ]
            },
            "then": {
              "$var": "value"
            },
            "else": {
              "$op": "at",
              "args": [
                {
                  "$var": "items"
                },
                5
              ]
            }
          }
        },
        {
          "target": "index",
          "op": "set",
          "value": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$var": "index"
                },
                5
              ]
            },
            "then": -1,
            "else": 5
          }
        }
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 14,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Количество",
            "code": {
              "$format": "number",
              "value": {
                "$ref": "count"
              }
            },
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Лимит",
            "code": "6",
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "По индексу",
            "code": {
              "$if": {
                "$op": "and",
                "args": [
                  {
                    "$op": "gte",
                    "args": [
                      {
                        "$var": "index"
                      },
                      0
                    ]
                  },
                  {
                    "$op": "lt",
                    "args": [
                      {
                        "$var": "index"
                      },
                      {
                        "$ref": "count"
                      }
                    ]
                  }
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
                      "$var": "index"
                    }
                  ]
                }
              },
              "else": "—"
            },
            "width": 145
          }
        ]
      },
      {
        "kind": "text",
        "text": "Элементы по индексам"
      },
      {
        "kind": "row",
        "gap": 6,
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
                  "slot-",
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
                "$concat": [
                  "[",
                  {
                    "$var": "position"
                  },
                  "]"
                ]
              },
              "width": 88,
              "tone": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    {
                      "$var": "index"
                    }
                  ]
                },
                "then": "owner",
                "else": "read"
              },
              "action": {
                "$concat": [
                  "select-",
                  {
                    "$var": "position"
                  }
                ]
              },
              "pressed": {
                "$op": "eq",
                "args": [
                  {
                    "$var": "position"
                  },
                  {
                    "$var": "index"
                  }
                ]
              }
            }
          },
          "else": [
            {
              "kind": "node",
              "title": "Пустая коллекция",
              "width": 250
            }
          ]
        }
      }
    ]
  },
  "caption": "Целые значения; в этом примере не более шести элементов. Лимит не является ёмкостью реализации."
}
```

## Stack (LIFO)

Push добавляет в конец; Pop удаляет последний элемент. Top показывает вершину без удаления.

```diagram
{
  "title": "Stack (LIFO)",
  "width": 740,
  "controls": [
    {
      "kind": "list",
      "id": "items",
      "label": "Items",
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
      "min": -999,
      "max": 999,
      "default": 40
    }
  ],
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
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
      "id": "clear",
      "label": "Clear",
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
          "op": "set",
          "value": []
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
    "gap": 14,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Количество",
            "code": {
              "$format": "number",
              "value": {
                "$ref": "count"
              }
            },
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Лимит",
            "code": "6",
            "width": 145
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
                      "$op": "sub",
                      "args": [
                        {
                          "$ref": "count"
                        },
                        1
                      ]
                    }
                  ]
                }
              },
              "else": "—"
            },
            "width": 145
          }
        ]
      },
      {
        "kind": "text",
        "text": "Дно → вершина"
      },
      {
        "kind": "row",
        "gap": 6,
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
                  "slot-",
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
                "$concat": [
                  "[",
                  {
                    "$var": "position"
                  },
                  "]"
                ]
              },
              "width": 88,
              "tone": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    {
                      "$op": "sub",
                      "args": [
                        {
                          "$ref": "count"
                        },
                        1
                      ]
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
              "title": "Пустая коллекция",
              "width": 250
            }
          ]
        }
      }
    ]
  },
  "caption": "Целые значения; в этом примере не более шести элементов. Лимит не является ёмкостью реализации."
}
```

## Queue (FIFO)

Enqueue добавляет в конец; Dequeue удаляет первый элемент. Front показывает следующий удаляемый элемент.

```diagram
{
  "title": "Queue (FIFO)",
  "width": 740,
  "controls": [
    {
      "kind": "list",
      "id": "items",
      "label": "Items",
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
      "min": -999,
      "max": 999,
      "default": 40
    },
    {
      "kind": "number",
      "id": "head",
      "label": "Идентификатор начала",
      "min": 0,
      "max": 999999,
      "default": 0,
      "visibleWhen": false
    }
  ],
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
      ]
    }
  },
  "actions": [
    {
      "id": "enqueue",
      "label": "Enqueue",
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
      "id": "dequeue",
      "label": "Dequeue",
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
          "op": "remove",
          "index": 0
        },
        {
          "target": "head",
          "op": "set",
          "value": {
            "$op": "mod",
            "args": [
              {
                "$op": "add",
                "args": [
                  {
                    "$var": "head"
                  },
                  1
                ]
              },
              1000000
            ]
          }
        }
      ]
    },
    {
      "id": "clear",
      "label": "Clear",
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
          "target": "head",
          "op": "set",
          "value": {
            "$op": "mod",
            "args": [
              {
                "$op": "add",
                "args": [
                  {
                    "$var": "head"
                  },
                  {
                    "$ref": "count"
                  }
                ]
              },
              1000000
            ]
          }
        },
        {
          "target": "items",
          "op": "set",
          "value": []
        }
      ]
    },
    {
      "id": "reset",
      "label": "Сбросить",
      "updates": [
        {
          "target": "head",
          "op": "set",
          "value": {
            "$op": "mod",
            "args": [
              {
                "$op": "add",
                "args": [
                  {
                    "$var": "head"
                  },
                  {
                    "$ref": "count"
                  }
                ]
              },
              1000000
            ]
          }
        },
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
    "gap": 14,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Количество",
            "code": {
              "$format": "number",
              "value": {
                "$ref": "count"
              }
            },
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Лимит",
            "code": "6",
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Front",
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
                    0
                  ]
                }
              },
              "else": "—"
            },
            "width": 145
          }
        ]
      },
      {
        "kind": "text",
        "text": "Начало → конец"
      },
      {
        "kind": "row",
        "gap": 6,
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
                  "queue-",
                  {
                    "$op": "mod",
                    "args": [
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$var": "head"
                          },
                          {
                            "$var": "position"
                          }
                        ]
                      },
                      1000000
                    ]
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
                "$concat": [
                  "[",
                  {
                    "$var": "position"
                  },
                  "]"
                ]
              },
              "width": 88,
              "tone": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    0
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
              "title": "Пустая коллекция",
              "width": 250
            }
          ]
        }
      }
    ]
  },
  "caption": "Целые значения; в этом примере не более шести элементов. Лимит не является ёмкостью реализации."
}
```

## Deque

Добавление и удаление доступны с обоих концов. Front и Back показывают текущие значения.

```diagram
{
  "title": "Deque",
  "width": 740,
  "controls": [
    {
      "kind": "list",
      "id": "items",
      "label": "Items",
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
      "min": -999,
      "max": 999,
      "default": 40
    }
  ],
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "items"
        }
      ]
    }
  },
  "actions": [
    {
      "id": "pushFront",
      "label": "PushFront",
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
        },
        {
          "target": "items",
          "op": "set",
          "value": {
            "$map": {
              "$var": "items"
            },
            "as": "entry",
            "index": "position",
            "template": {
              "$if": {
                "$op": "lt",
                "args": [
                  {
                    "$var": "position"
                  },
                  0
                ]
              },
              "then": {
                "$var": "entry"
              },
              "else": {
                "$if": {
                  "$op": "eq",
                  "args": [
                    {
                      "$var": "position"
                    },
                    0
                  ]
                },
                "then": {
                  "$var": "value"
                },
                "else": {
                  "$op": "at",
                  "args": [
                    {
                      "$var": "items"
                    },
                    {
                      "$op": "sub",
                      "args": [
                        {
                          "$var": "position"
                        },
                        1
                      ]
                    }
                  ]
                }
              }
            }
          }
        }
      ]
    },
    {
      "id": "pushBack",
      "label": "PushBack",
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
      "id": "popFront",
      "label": "PopFront",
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
          "op": "remove",
          "index": 0
        }
      ]
    },
    {
      "id": "popBack",
      "label": "PopBack",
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
      "id": "clear",
      "label": "Clear",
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
          "op": "set",
          "value": []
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
    "gap": 14,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Количество",
            "code": {
              "$format": "number",
              "value": {
                "$ref": "count"
              }
            },
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Лимит",
            "code": "6",
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Front",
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
                    0
                  ]
                }
              },
              "else": "—"
            },
            "width": 145
          },
          {
            "kind": "metric",
            "id": "metric-4",
            "title": "Back",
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
                      "$op": "sub",
                      "args": [
                        {
                          "$ref": "count"
                        },
                        1
                      ]
                    }
                  ]
                }
              },
              "else": "—"
            },
            "width": 145
          }
        ]
      },
      {
        "kind": "text",
        "text": "Начало → конец"
      },
      {
        "kind": "row",
        "gap": 6,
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
                  "slot-",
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
                "$concat": [
                  "[",
                  {
                    "$var": "position"
                  },
                  "]"
                ]
              },
              "width": 88,
              "tone": {
                "$if": {
                  "$op": "or",
                  "args": [
                    {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "position"
                        },
                        0
                      ]
                    },
                    {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "position"
                        },
                        {
                          "$op": "sub",
                          "args": [
                            {
                              "$ref": "count"
                            },
                            1
                          ]
                        }
                      ]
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
              "title": "Пустая коллекция",
              "width": 250
            }
          ]
        }
      }
    ]
  },
  "caption": "Целые значения; в этом примере не более шести элементов. Лимит не является ёмкостью реализации."
}
```

## Как это устроено

Все действия составлены из `append`, `remove`, `set` и `reset`. Замена по индексу использует `$map` и `$if`. Вставка сначала добавляет элемент, затем перестраивает список через `$map`; обе операции атомарны. ID списка и дека обозначают позиции. FIFO использует скрытый счётчик начала очереди, чтобы сохранять идентичность оставшихся элементов даже при совпадении значений. Модели не претендуют на реализацию типов стандартной библиотеки Cvolo, гарантий сложности, роста ёмкости или физического кольцевого буфера.

## Идентичность элементов

В FIFO выше идентификаторы сохраняются благодаря счётчику начала очереди; далее показан перенос между отдельными областями. Для демонстрации реального перемещения можно задать состояния со стабильными идентификаторами запросов, даже если их значения совпадают.

```diagram
{
  "title": "FIFO: идентичность запросов",
  "width": 680,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Шаг",
      "options": [
        {
          "label": "В очереди",
          "value": 0
        },
        {
          "label": "Первый запрос обработан",
          "value": 1
        }
      ],
      "default": 0
    }
  ],
  "motion": {
    "$switch": "step",
    "cases": {
      "0": [
        {
          "kind": "move",
          "from": "processed-a",
          "to": "request-a"
        }
      ],
      "1": [
        {
          "kind": "move",
          "from": "request-a",
          "to": "processed-a"
        }
      ]
    }
  },
  "body": {
    "kind": "column",
    "gap": 34,
    "children": [
      {
        "kind": "group",
        "title": "Очередь · начало слева",
        "width": 580,
        "children": [
          {
            "kind": "row",
            "gap": 10,
            "children": {
              "$switch": "step",
              "cases": {
                "0": [
                  {
                    "kind": "node",
                    "id": "request-a",
                    "title": "A: 7",
                    "width": 114,
                    "height": 52,
                    "tone": "read"
                  },
                  {
                    "kind": "node",
                    "id": "request-b",
                    "title": "B: 7",
                    "width": 114,
                    "height": 52,
                    "tone": "read"
                  },
                  {
                    "kind": "node",
                    "id": "request-c",
                    "title": "C: 9",
                    "width": 114,
                    "height": 52,
                    "tone": "read"
                  }
                ],
                "1": [
                  {
                    "kind": "node",
                    "id": "request-b",
                    "title": "B: 7",
                    "width": 114,
                    "height": 52,
                    "tone": "read"
                  },
                  {
                    "kind": "node",
                    "id": "request-c",
                    "title": "C: 9",
                    "width": 114,
                    "height": 52,
                    "tone": "read"
                  },
                  {
                    "kind": "space",
                    "width": 114,
                    "height": 52
                  }
                ]
              }
            }
          }
        ]
      },
      {
        "kind": "group",
        "title": "Обработано",
        "width": 580,
        "children": [
          {
            "$switch": "step",
            "cases": {
              "0": {
                "kind": "node",
                "title": "Нет запросов",
                "width": 114,
                "height": 52
              },
              "1": {
                "kind": "node",
                "id": "processed-a",
                "title": "A: 7",
                "width": 114,
                "height": 52,
                "tone": "success"
              }
            }
          }
        ]
      }
    ]
  },
  "caption": "A и B имеют одинаковое значение 7, но различную идентичность. Уходит именно A; B и C сохраняют свои ID."
}
```

