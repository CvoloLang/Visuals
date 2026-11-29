# 3.8 Визуальные компоненты

Компоненты этого раздела дополняют существующие примитивы, а не заменяют их. Очередь использует обычный список и декларативные действия; дерево автоматически формирует связи между узлами.

## Очередь

```diagram
{
  "title": "Очередь FIFO",
  "width": 730,
  "controls": [
    {
      "kind": "list",
      "id": "queue",
      "label": "Очередь",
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
      "min": -100,
      "max": 100,
      "default": 40
    }
  ],
  "data": {
    "count": {
      "$op": "length",
      "args": [
        {
          "$var": "queue"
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
          "target": "queue",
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
          "target": "queue",
          "op": "remove",
          "index": 0
        }
      ]
    },
    {
      "id": "reset",
      "label": "Сбросить",
      "updates": [
        {
          "target": "queue",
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
    "gap": 16,
    "children": [
      {
        "kind": "text",
        "text": "Начало → конец"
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
              "$var": "queue"
            },
            "as": "entry",
            "index": "index",
            "template": {
              "kind": "node",
              "id": {
                "$concat": [
                  "item-",
                  {
                    "$var": "index"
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
                      "$var": "index"
                    },
                    0
                  ]
                },
                "then": "Front",
                "else": {
                  "$concat": [
                    "[",
                    {
                      "$var": "index"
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
                      "$var": "index"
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
              "title": "Пустая очередь",
              "width": 250
            }
          ]
        }
      },
      {
        "kind": "legend",
        "columns": 2,
        "items": [
          {
            "label": "Первый элемент",
            "tone": "owner"
          },
          {
            "label": "Ожидающие элементы",
            "tone": "read"
          }
        ]
      }
    ]
  }
}
```

## Зависимые контролы и ограничения

`visibleWhen` и `enabledWhen` — необязательные булевы выражения для любого контрола. Скрытый или недоступный контрол не принимает пользовательский ввод, но сохраняет значение. Явное действие может его изменить. При общих состояниях условия относятся к конкретной схеме, а не к разделяемому значению. Числовой контрол использует `min`, `max`, `step` и кнопки изменения значения.

```diagram
{
  "title": "Проверка ограничений",
  "width": 700,
  "controls": [
    {
      "kind": "toggle",
      "id": "advanced",
      "label": "Дополнительные параметры",
      "default": false
    },
    {
      "kind": "toggle",
      "id": "custom",
      "label": "Изменять предел",
      "default": true,
      "visibleWhen": {
        "$var": "advanced"
      }
    },
    {
      "kind": "number",
      "id": "size",
      "label": "Размер",
      "min": 1,
      "max": 64,
      "default": 16
    },
    {
      "kind": "number",
      "id": "limit",
      "label": "Предел",
      "min": 1,
      "max": 64,
      "default": 32,
      "visibleWhen": {
        "$var": "advanced"
      },
      "enabledWhen": {
        "$var": "custom"
      }
    }
  ],
  "data": {
    "effectiveLimit": {
      "$if": {
        "$var": "advanced"
      },
      "then": {
        "$var": "limit"
      },
      "else": 32
    },
    "valid": {
      "$op": "lte",
      "args": [
        {
          "$var": "size"
        },
        {
          "$ref": "effectiveLimit"
        }
      ]
    }
  },
  "body": {
    "kind": "column",
    "gap": 16,
    "children": [
      {
        "kind": "code",
        "language": "cvolo",
        "code": "// Illustrative size constraint\nsize <= limit",
        "highlightLines": [
          2
        ],
        "width": 420
      },
      {
        "kind": "row",
        "gap": 10,
        "children": [
          {
            "kind": "icon",
            "icon": {
              "$if": {
                "$ref": "valid"
              },
              "then": "check",
              "else": "cross"
            },
            "tone": {
              "$if": {
                "$ref": "valid"
              },
              "then": "success",
              "else": "error"
            },
            "width": 42,
            "height": 42
          },
          {
            "kind": "node",
            "title": {
              "$if": {
                "$ref": "valid"
              },
              "then": "Ограничение выполнено",
              "else": "Ограничение нарушено"
            },
            "text": {
              "$concat": [
                {
                  "$var": "size"
                },
                " / ",
                {
                  "$ref": "effectiveLimit"
                }
              ]
            },
            "tone": {
              "$if": {
                "$ref": "valid"
              },
              "then": "success",
              "else": "error"
            },
            "width": 360
          }
        ]
      },
      {
        "kind": "legend",
        "items": [
          {
            "label": "Допустимо",
            "icon": "check",
            "tone": "success"
          },
          {
            "label": "Недопустимо",
            "icon": "cross",
            "tone": "error"
          }
        ]
      }
    ]
  }
}
```

`icon` принимает имя из фиксированного набора: `check`, `cross`, `warning`, `info`, `lock`, `unlock`, `box`, `square`, `circle`, `arrow-right`. Используйте обычные `tone`, `width`, `height`, `style.color`. Произвольный SVG не принимается. `legend` принимает `items` (1–12), где каждый элемент имеет `label`, необязательные `tone`, HEX `color` и `icon`. `columns` — от 1 до 4, `gap` — промежуток между колонками.

## Код и деревья

```diagram
{
  "title": "Синтаксическое дерево",
  "width": 760,
  "caption": "Демонстрационное дерево выражения, заданное автором; это не результат компилятора.",
  "controls": [
    {
      "kind": "tabs",
      "id": "expression",
      "label": "Выражение",
      "options": [
        {
          "label": "a + b * c",
          "value": "multiply"
        },
        {
          "label": "(a + b) * c",
          "value": "group"
        }
      ],
      "default": "multiply"
    }
  ],
  "body": {
    "kind": "column",
    "gap": 16,
    "children": [
      {
        "$switch": "expression",
        "cases": {
          "multiply": {
            "kind": "code",
            "id": "source",
            "language": "cvolo",
            "code": "a + b * c",
            "width": 520
          },
          "group": {
            "kind": "code",
            "id": "source",
            "language": "cvolo",
            "code": "(a + b) * c",
            "width": 520
          }
        }
      },
      {
        "kind": "tree",
        "levelGap": 64,
        "siblingGap": 18,
        "root": {
          "$switch": "expression",
          "cases": {
            "multiply": {
              "node": {
                "kind": "node",
                "id": "add",
                "title": "Add (+)",
                "tone": "owner",
                "width": 125
              },
              "children": [
                {
                  "node": {
                    "kind": "node",
                    "id": "a",
                    "title": "Name: a",
                    "tone": "read",
                    "width": 125
                  }
                },
                {
                  "node": {
                    "kind": "node",
                    "id": "multiply",
                    "title": "Multiply (*)",
                    "tone": "owner",
                    "width": 125
                  },
                  "children": [
                    {
                      "node": {
                        "kind": "node",
                        "id": "b",
                        "title": "Name: b",
                        "tone": "read",
                        "width": 125
                      }
                    },
                    {
                      "node": {
                        "kind": "node",
                        "id": "c",
                        "title": "Name: c",
                        "tone": "read",
                        "width": 125
                      }
                    }
                  ]
                }
              ]
            },
            "group": {
              "node": {
                "kind": "node",
                "id": "multiply",
                "title": "Multiply (*)",
                "tone": "owner",
                "width": 125
              },
              "children": [
                {
                  "node": {
                    "kind": "node",
                    "id": "add",
                    "title": "Add (+)",
                    "tone": "owner",
                    "width": 125
                  },
                  "children": [
                    {
                      "node": {
                        "kind": "node",
                        "id": "a",
                        "title": "Name: a",
                        "tone": "read",
                        "width": 125
                      }
                    },
                    {
                      "node": {
                        "kind": "node",
                        "id": "b",
                        "title": "Name: b",
                        "tone": "read",
                        "width": 125
                      }
                    }
                  ]
                },
                {
                  "node": {
                    "kind": "node",
                    "id": "c",
                    "title": "Name: c",
                    "tone": "read",
                    "width": 125
                  }
                }
              ]
            }
          }
        }
      },
      {
        "kind": "legend",
        "items": [
          {
            "label": "Операция",
            "tone": "owner"
          },
          {
            "label": "Имя",
            "tone": "read"
          }
        ]
      }
    ]
  }
}
```

`code` — отдельный визуальный примитив: `code` содержит текст, `language` задаёт язык, `lineNumbers` по умолчанию включены, `highlightLines` содержит номера строк от 1. Табуляция отображается как четыре пробела. Book и CLI используют общий адаптер Shiki для литеральных блоков; динамически вычисленный код отображается как моноширинный текст без подсветки. Исходный Markdown не содержит генерируемые токены.

`tree` принимает `root` — ветвь с `node` (обычный узел с обязательным `id`) и необязательными `children` (вложенными ветвями). `levelGap` и `siblingGap` определяют расстояния. Дерево ограничено 18 узлами и пятью уровнями, общие ограничения SVG остаются в силе. Связи создаются автоматически, а дополнительные `edges` можно объявлять обычным способом. Узлы сохраняют ID при изменении состояния. Это компоновка дерева, а не универсальный редактор графов.
