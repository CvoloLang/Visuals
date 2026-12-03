# 3.14 Буферы, хеш-таблицы и трассировки алгоритмов

Примеры используют обычные элементы компоновки, выражения и действия. Кольцевой буфер и хеш-таблица выполняют ограниченные операции над состоянием; стек вызовов и BFS — явно заданные учебные трассировки. Они не являются реализациями стандартной библиотеки или компилятора Cvolo.

## Кольцевой буфер

Заполните буфер через Enqueue, затем выполните Dequeue и снова Enqueue. Физические позиции неподвижны; меняются Head, Tail и содержимое ячеек. Значения ограничены диапазоном 0–99, поэтому −1 служит внутренним признаком пустой ячейки.

```diagram
{
  "title": "Кольцевой буфер · фиксированная ёмкость",
  "width": 680,
  "controls": [
    {
      "kind": "number",
      "id": "value",
      "label": "Значение",
      "min": 0,
      "max": 99,
      "default": 40
    },
    {
      "kind": "list",
      "id": "slots",
      "label": "Slots",
      "itemType": "number",
      "maxLength": 6,
      "default": [
        10,
        20,
        30,
        -1,
        -1,
        -1
      ],
      "visibleWhen": false
    },
    {
      "kind": "number",
      "id": "head",
      "label": "Head",
      "min": 0,
      "max": 5,
      "default": 0,
      "visibleWhen": false
    },
    {
      "kind": "number",
      "id": "count",
      "label": "Count",
      "min": 0,
      "max": 6,
      "default": 3,
      "visibleWhen": false
    }
  ],
  "data": {
    "tail": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$var": "head"
            },
            {
              "$var": "count"
            }
          ]
        },
        6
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
            "$var": "count"
          },
          6
        ]
      },
      "updates": [
        {
          "target": "slots",
          "op": "set",
          "value": {
            "$map": {
              "$var": "slots"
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
                    "$ref": "tail"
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
        },
        {
          "target": "count",
          "op": "increment"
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
            "$var": "count"
          },
          0
        ]
      },
      "updates": [
        {
          "target": "slots",
          "op": "set",
          "value": {
            "$map": {
              "$var": "slots"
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
                    "$var": "head"
                  }
                ]
              },
              "then": -1,
              "else": {
                "$var": "entry"
              }
            }
          }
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
              6
            ]
          }
        },
        {
          "target": "count",
          "op": "increment",
          "value": -1
        }
      ]
    },
    {
      "id": "reset",
      "label": "Сброс",
      "updates": [
        {
          "target": "slots",
          "op": "reset"
        },
        {
          "target": "head",
          "op": "reset"
        },
        {
          "target": "count",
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
    "gap": 24,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "head-value",
            "title": "Head",
            "code": {
              "$concat": [
                {
                  "$var": "head"
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "tail-value",
            "title": "Tail",
            "code": {
              "$concat": [
                {
                  "$ref": "tail"
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "count-value",
            "title": "Count",
            "code": {
              "$concat": [
                {
                  "$var": "count"
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "capacity-value",
            "title": "Ёмкость",
            "code": {
              "$concat": [
                6
              ]
            },
            "width": 128
          }
        ]
      },
      {
        "kind": "group",
        "title": "Физические ячейки · по часовой стрелке",
        "gap": 68,
        "children": [
          {
            "kind": "row",
            "gap": 42,
            "children": [
              {
                "kind": "node",
                "id": "ring-0",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          0
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          0
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    0,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              0
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              0
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            0
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              0
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          0
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        0
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            0
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              },
              {
                "kind": "node",
                "id": "ring-1",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          1
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          1
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    1,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              1
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              1
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            1
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              1
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          1
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        1
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            1
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              },
              {
                "kind": "node",
                "id": "ring-2",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          2
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          2
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    2,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              2
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              2
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            2
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              2
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          2
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        2
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            2
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              }
            ]
          },
          {
            "kind": "row",
            "gap": 42,
            "children": [
              {
                "kind": "node",
                "id": "ring-5",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          5
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          5
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    5,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              5
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              5
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            5
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              5
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          5
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        5
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            5
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              },
              {
                "kind": "node",
                "id": "ring-4",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          4
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          4
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    4,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              4
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              4
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            4
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              4
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          4
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        4
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            4
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              },
              {
                "kind": "node",
                "id": "ring-3",
                "title": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          3
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$concat": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          3
                        ]
                      }
                    ]
                  }
                },
                "width": 132,
                "height": 84,
                "text": {
                  "$concat": [
                    "[",
                    3,
                    "] ",
                    {
                      "$if": {
                        "$op": "and",
                        "args": [
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$var": "head"
                              },
                              3
                            ]
                          },
                          {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              3
                            ]
                          }
                        ]
                      },
                      "then": "H / T",
                      "else": {
                        "$if": {
                          "$op": "eq",
                          "args": [
                            {
                              "$var": "head"
                            },
                            3
                          ]
                        },
                        "then": "H",
                        "else": {
                          "$if": {
                            "$op": "eq",
                            "args": [
                              {
                                "$ref": "tail"
                              },
                              3
                            ]
                          },
                          "then": "T",
                          "else": " "
                        }
                      }
                    }
                  ]
                },
                "tone": {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "slots"
                          },
                          3
                        ]
                      },
                      -1
                    ]
                  },
                  "then": "neutral",
                  "else": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$var": "head"
                        },
                        3
                      ]
                    },
                    "then": "owner",
                    "else": "read"
                  }
                },
                "style": {
                  "fillOpacity": {
                    "$if": {
                      "$op": "eq",
                      "args": [
                        {
                          "$op": "at",
                          "args": [
                            {
                              "$var": "slots"
                            },
                            3
                          ]
                        },
                        -1
                      ]
                    },
                    "then": 0.035,
                    "else": 0.14
                  }
                }
              }
            ]
          }
        ]
      }
    ]
  },
  "edges": [
    {
      "from": "ring-0",
      "to": "ring-1",
      "fromSide": "right",
      "toSide": "left",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    },
    {
      "from": "ring-1",
      "to": "ring-2",
      "fromSide": "right",
      "toSide": "left",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    },
    {
      "from": "ring-2",
      "to": "ring-3",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    },
    {
      "from": "ring-3",
      "to": "ring-4",
      "fromSide": "left",
      "toSide": "right",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    },
    {
      "from": "ring-4",
      "to": "ring-5",
      "fromSide": "left",
      "toSide": "right",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    },
    {
      "from": "ring-5",
      "to": "ring-0",
      "fromSide": "top",
      "toSide": "bottom",
      "tone": "neutral",
      "style": {
        "strokeWidth": 1.3,
        "strokeOpacity": 0.7
      }
    }
  ],
  "caption": "H — следующее чтение, T — следующая запись. Совпадение индексов означает пустой или полный буфер; различие задаёт Count. Пустая ячейка обозначена —."
}
```

## Хеш-таблица

Ключи 0 и 5 конфликтуют. При вставке 10 проверяются первые две ячейки и используется третья. Попробуйте уже существующий ключ, затем заполните таблицу. Поиск останавливается на первой пустой ячейке или совпадении, либо после пяти проб. Удаление намеренно отсутствует, поэтому специальные маркеры удалённых записей не нужны.

```diagram
{
  "title": "Хеш-таблица · линейное пробирование",
  "width": 750,
  "controls": [
    {
      "kind": "number",
      "id": "key",
      "label": "Ключ",
      "min": 0,
      "max": 99,
      "default": 10
    },
    {
      "kind": "list",
      "id": "table",
      "label": "Table",
      "itemType": "number",
      "maxLength": 5,
      "default": [
        0,
        5,
        -1,
        -1,
        -1
      ],
      "visibleWhen": false
    }
  ],
  "data": {
    "start": {
      "$op": "mod",
      "args": [
        {
          "$var": "key"
        },
        5
      ]
    },
    "probe0": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$ref": "start"
            },
            0
          ]
        },
        5
      ]
    },
    "probe1": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$ref": "start"
            },
            1
          ]
        },
        5
      ]
    },
    "probe2": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$ref": "start"
            },
            2
          ]
        },
        5
      ]
    },
    "probe3": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$ref": "start"
            },
            3
          ]
        },
        5
      ]
    },
    "probe4": {
      "$op": "mod",
      "args": [
        {
          "$op": "add",
          "args": [
            {
              "$ref": "start"
            },
            4
          ]
        },
        5
      ]
    },
    "result": {
      "$if": {
        "$op": "or",
        "args": [
          {
            "$op": "eq",
            "args": [
              {
                "$op": "at",
                "args": [
                  {
                    "$var": "table"
                  },
                  {
                    "$ref": "probe0"
                  }
                ]
              },
              -1
            ]
          },
          {
            "$op": "eq",
            "args": [
              {
                "$op": "at",
                "args": [
                  {
                    "$var": "table"
                  },
                  {
                    "$ref": "probe0"
                  }
                ]
              },
              {
                "$var": "key"
              }
            ]
          }
        ]
      },
      "then": {
        "$ref": "probe0"
      },
      "else": {
        "$if": {
          "$op": "or",
          "args": [
            {
              "$op": "eq",
              "args": [
                {
                  "$op": "at",
                  "args": [
                    {
                      "$var": "table"
                    },
                    {
                      "$ref": "probe1"
                    }
                  ]
                },
                -1
              ]
            },
            {
              "$op": "eq",
              "args": [
                {
                  "$op": "at",
                  "args": [
                    {
                      "$var": "table"
                    },
                    {
                      "$ref": "probe1"
                    }
                  ]
                },
                {
                  "$var": "key"
                }
              ]
            }
          ]
        },
        "then": {
          "$ref": "probe1"
        },
        "else": {
          "$if": {
            "$op": "or",
            "args": [
              {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      {
                        "$ref": "probe2"
                      }
                    ]
                  },
                  -1
                ]
              },
              {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      {
                        "$ref": "probe2"
                      }
                    ]
                  },
                  {
                    "$var": "key"
                  }
                ]
              }
            ]
          },
          "then": {
            "$ref": "probe2"
          },
          "else": {
            "$if": {
              "$op": "or",
              "args": [
                {
                  "$op": "eq",
                  "args": [
                    {
                      "$op": "at",
                      "args": [
                        {
                          "$var": "table"
                        },
                        {
                          "$ref": "probe3"
                        }
                      ]
                    },
                    -1
                  ]
                },
                {
                  "$op": "eq",
                  "args": [
                    {
                      "$op": "at",
                      "args": [
                        {
                          "$var": "table"
                        },
                        {
                          "$ref": "probe3"
                        }
                      ]
                    },
                    {
                      "$var": "key"
                    }
                  ]
                }
              ]
            },
            "then": {
              "$ref": "probe3"
            },
            "else": {
              "$if": {
                "$op": "or",
                "args": [
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "table"
                          },
                          {
                            "$ref": "probe4"
                          }
                        ]
                      },
                      -1
                    ]
                  },
                  {
                    "$op": "eq",
                    "args": [
                      {
                        "$op": "at",
                        "args": [
                          {
                            "$var": "table"
                          },
                          {
                            "$ref": "probe4"
                          }
                        ]
                      },
                      {
                        "$var": "key"
                      }
                    ]
                  }
                ]
              },
              "then": {
                "$ref": "probe4"
              },
              "else": -1
            }
          }
        }
      }
    },
    "found": {
      "$if": {
        "$op": "gte",
        "args": [
          {
            "$ref": "result"
          },
          0
        ]
      },
      "then": {
        "$op": "eq",
        "args": [
          {
            "$op": "at",
            "args": [
              {
                "$var": "table"
              },
              {
                "$ref": "result"
              }
            ]
          },
          {
            "$var": "key"
          }
        ]
      },
      "else": false
    },
    "probes": {
      "$if": {
        "$op": "eq",
        "args": [
          {
            "$ref": "result"
          },
          -1
        ]
      },
      "then": 5,
      "else": {
        "$op": "add",
        "args": [
          {
            "$op": "mod",
            "args": [
              {
                "$op": "add",
                "args": [
                  {
                    "$op": "sub",
                    "args": [
                      {
                        "$ref": "result"
                      },
                      {
                        "$ref": "start"
                      }
                    ]
                  },
                  5
                ]
              },
              5
            ]
          },
          1
        ]
      }
    }
  },
  "actions": [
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
                "$ref": "result"
              },
              0
            ]
          },
          {
            "$op": "not",
            "args": [
              {
                "$ref": "found"
              }
            ]
          }
        ]
      },
      "updates": [
        {
          "target": "table",
          "op": "set",
          "value": {
            "$map": {
              "$var": "table"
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
                    "$ref": "result"
                  }
                ]
              },
              "then": {
                "$var": "key"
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
      "id": "reset",
      "label": "Сброс",
      "updates": [
        {
          "target": "table",
          "op": "reset"
        },
        {
          "target": "key",
          "op": "reset"
        }
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 20,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "hash-value",
            "title": "h(key)",
            "code": {
              "$concat": [
                {
                  "$ref": "start"
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "probe-count",
            "title": "Проверки",
            "code": {
              "$concat": [
                {
                  "$ref": "probes"
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "result-index",
            "title": "Индекс",
            "code": {
              "$concat": [
                {
                  "$if": {
                    "$op": "eq",
                    "args": [
                      {
                        "$ref": "result"
                      },
                      -1
                    ]
                  },
                  "then": "—",
                  "else": {
                    "$ref": "result"
                  }
                }
              ]
            },
            "width": 128
          }
        ]
      },
      {
        "kind": "node",
        "id": "lookup-status",
        "title": {
          "$if": {
            "$ref": "found"
          },
          "then": "Ключ найден",
          "else": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$ref": "result"
                },
                -1
              ]
            },
            "then": "Таблица заполнена",
            "else": "Свободная ячейка найдена"
          }
        },
        "tone": {
          "$if": {
            "$ref": "found"
          },
          "then": "success",
          "else": {
            "$if": {
              "$op": "eq",
              "args": [
                {
                  "$ref": "result"
                },
                -1
              ]
            },
            "then": "error",
            "else": "owner"
          }
        },
        "width": 340
      },
      {
        "kind": "row",
        "gap": 10,
        "children": [
          {
            "kind": "node",
            "id": "bucket-0",
            "title": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      0
                    ]
                  },
                  -1
                ]
              },
              "then": "—",
              "else": {
                "$concat": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      0
                    ]
                  }
                ]
              }
            },
            "width": 118,
            "height": 86,
            "text": {
              "$concat": [
                "[",
                0,
                "] ",
                {
                  "$if": {
                    "$op": "lt",
                    "args": [
                      {
                        "$op": "mod",
                        "args": [
                          {
                            "$op": "add",
                            "args": [
                              {
                                "$op": "sub",
                                "args": [
                                  0,
                                  {
                                    "$ref": "start"
                                  }
                                ]
                              },
                              5
                            ]
                          },
                          5
                        ]
                      },
                      {
                        "$ref": "probes"
                      }
                    ]
                  },
                  "then": {
                    "$concat": [
                      "#",
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$op": "mod",
                            "args": [
                              {
                                "$op": "add",
                                "args": [
                                  {
                                    "$op": "sub",
                                    "args": [
                                      0,
                                      {
                                        "$ref": "start"
                                      }
                                    ]
                                  },
                                  5
                                ]
                              },
                              5
                            ]
                          },
                          1
                        ]
                      }
                    ]
                  },
                  "else": " "
                }
              ]
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$ref": "result"
                  },
                  0
                ]
              },
              "then": {
                "$if": {
                  "$ref": "found"
                },
                "then": "success",
                "else": "owner"
              },
              "else": {
                "$if": {
                  "$op": "lt",
                  "args": [
                    {
                      "$op": "mod",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            {
                              "$op": "sub",
                              "args": [
                                0,
                                {
                                  "$ref": "start"
                                }
                              ]
                            },
                            5
                          ]
                        },
                        5
                      ]
                    },
                    {
                      "$ref": "probes"
                    }
                  ]
                },
                "then": "write",
                "else": "neutral"
              }
            }
          },
          {
            "kind": "node",
            "id": "bucket-1",
            "title": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      1
                    ]
                  },
                  -1
                ]
              },
              "then": "—",
              "else": {
                "$concat": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      1
                    ]
                  }
                ]
              }
            },
            "width": 118,
            "height": 86,
            "text": {
              "$concat": [
                "[",
                1,
                "] ",
                {
                  "$if": {
                    "$op": "lt",
                    "args": [
                      {
                        "$op": "mod",
                        "args": [
                          {
                            "$op": "add",
                            "args": [
                              {
                                "$op": "sub",
                                "args": [
                                  1,
                                  {
                                    "$ref": "start"
                                  }
                                ]
                              },
                              5
                            ]
                          },
                          5
                        ]
                      },
                      {
                        "$ref": "probes"
                      }
                    ]
                  },
                  "then": {
                    "$concat": [
                      "#",
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$op": "mod",
                            "args": [
                              {
                                "$op": "add",
                                "args": [
                                  {
                                    "$op": "sub",
                                    "args": [
                                      1,
                                      {
                                        "$ref": "start"
                                      }
                                    ]
                                  },
                                  5
                                ]
                              },
                              5
                            ]
                          },
                          1
                        ]
                      }
                    ]
                  },
                  "else": " "
                }
              ]
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$ref": "result"
                  },
                  1
                ]
              },
              "then": {
                "$if": {
                  "$ref": "found"
                },
                "then": "success",
                "else": "owner"
              },
              "else": {
                "$if": {
                  "$op": "lt",
                  "args": [
                    {
                      "$op": "mod",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            {
                              "$op": "sub",
                              "args": [
                                1,
                                {
                                  "$ref": "start"
                                }
                              ]
                            },
                            5
                          ]
                        },
                        5
                      ]
                    },
                    {
                      "$ref": "probes"
                    }
                  ]
                },
                "then": "write",
                "else": "neutral"
              }
            }
          },
          {
            "kind": "node",
            "id": "bucket-2",
            "title": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      2
                    ]
                  },
                  -1
                ]
              },
              "then": "—",
              "else": {
                "$concat": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      2
                    ]
                  }
                ]
              }
            },
            "width": 118,
            "height": 86,
            "text": {
              "$concat": [
                "[",
                2,
                "] ",
                {
                  "$if": {
                    "$op": "lt",
                    "args": [
                      {
                        "$op": "mod",
                        "args": [
                          {
                            "$op": "add",
                            "args": [
                              {
                                "$op": "sub",
                                "args": [
                                  2,
                                  {
                                    "$ref": "start"
                                  }
                                ]
                              },
                              5
                            ]
                          },
                          5
                        ]
                      },
                      {
                        "$ref": "probes"
                      }
                    ]
                  },
                  "then": {
                    "$concat": [
                      "#",
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$op": "mod",
                            "args": [
                              {
                                "$op": "add",
                                "args": [
                                  {
                                    "$op": "sub",
                                    "args": [
                                      2,
                                      {
                                        "$ref": "start"
                                      }
                                    ]
                                  },
                                  5
                                ]
                              },
                              5
                            ]
                          },
                          1
                        ]
                      }
                    ]
                  },
                  "else": " "
                }
              ]
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$ref": "result"
                  },
                  2
                ]
              },
              "then": {
                "$if": {
                  "$ref": "found"
                },
                "then": "success",
                "else": "owner"
              },
              "else": {
                "$if": {
                  "$op": "lt",
                  "args": [
                    {
                      "$op": "mod",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            {
                              "$op": "sub",
                              "args": [
                                2,
                                {
                                  "$ref": "start"
                                }
                              ]
                            },
                            5
                          ]
                        },
                        5
                      ]
                    },
                    {
                      "$ref": "probes"
                    }
                  ]
                },
                "then": "write",
                "else": "neutral"
              }
            }
          },
          {
            "kind": "node",
            "id": "bucket-3",
            "title": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      3
                    ]
                  },
                  -1
                ]
              },
              "then": "—",
              "else": {
                "$concat": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      3
                    ]
                  }
                ]
              }
            },
            "width": 118,
            "height": 86,
            "text": {
              "$concat": [
                "[",
                3,
                "] ",
                {
                  "$if": {
                    "$op": "lt",
                    "args": [
                      {
                        "$op": "mod",
                        "args": [
                          {
                            "$op": "add",
                            "args": [
                              {
                                "$op": "sub",
                                "args": [
                                  3,
                                  {
                                    "$ref": "start"
                                  }
                                ]
                              },
                              5
                            ]
                          },
                          5
                        ]
                      },
                      {
                        "$ref": "probes"
                      }
                    ]
                  },
                  "then": {
                    "$concat": [
                      "#",
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$op": "mod",
                            "args": [
                              {
                                "$op": "add",
                                "args": [
                                  {
                                    "$op": "sub",
                                    "args": [
                                      3,
                                      {
                                        "$ref": "start"
                                      }
                                    ]
                                  },
                                  5
                                ]
                              },
                              5
                            ]
                          },
                          1
                        ]
                      }
                    ]
                  },
                  "else": " "
                }
              ]
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$ref": "result"
                  },
                  3
                ]
              },
              "then": {
                "$if": {
                  "$ref": "found"
                },
                "then": "success",
                "else": "owner"
              },
              "else": {
                "$if": {
                  "$op": "lt",
                  "args": [
                    {
                      "$op": "mod",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            {
                              "$op": "sub",
                              "args": [
                                3,
                                {
                                  "$ref": "start"
                                }
                              ]
                            },
                            5
                          ]
                        },
                        5
                      ]
                    },
                    {
                      "$ref": "probes"
                    }
                  ]
                },
                "then": "write",
                "else": "neutral"
              }
            }
          },
          {
            "kind": "node",
            "id": "bucket-4",
            "title": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      4
                    ]
                  },
                  -1
                ]
              },
              "then": "—",
              "else": {
                "$concat": [
                  {
                    "$op": "at",
                    "args": [
                      {
                        "$var": "table"
                      },
                      4
                    ]
                  }
                ]
              }
            },
            "width": 118,
            "height": 86,
            "text": {
              "$concat": [
                "[",
                4,
                "] ",
                {
                  "$if": {
                    "$op": "lt",
                    "args": [
                      {
                        "$op": "mod",
                        "args": [
                          {
                            "$op": "add",
                            "args": [
                              {
                                "$op": "sub",
                                "args": [
                                  4,
                                  {
                                    "$ref": "start"
                                  }
                                ]
                              },
                              5
                            ]
                          },
                          5
                        ]
                      },
                      {
                        "$ref": "probes"
                      }
                    ]
                  },
                  "then": {
                    "$concat": [
                      "#",
                      {
                        "$op": "add",
                        "args": [
                          {
                            "$op": "mod",
                            "args": [
                              {
                                "$op": "add",
                                "args": [
                                  {
                                    "$op": "sub",
                                    "args": [
                                      4,
                                      {
                                        "$ref": "start"
                                      }
                                    ]
                                  },
                                  5
                                ]
                              },
                              5
                            ]
                          },
                          1
                        ]
                      }
                    ]
                  },
                  "else": " "
                }
              ]
            },
            "tone": {
              "$if": {
                "$op": "eq",
                "args": [
                  {
                    "$ref": "result"
                  },
                  4
                ]
              },
              "then": {
                "$if": {
                  "$ref": "found"
                },
                "then": "success",
                "else": "owner"
              },
              "else": {
                "$if": {
                  "$op": "lt",
                  "args": [
                    {
                      "$op": "mod",
                      "args": [
                        {
                          "$op": "add",
                          "args": [
                            {
                              "$op": "sub",
                              "args": [
                                4,
                                {
                                  "$ref": "start"
                                }
                              ]
                            },
                            5
                          ]
                        },
                        5
                      ]
                    },
                    {
                      "$ref": "probes"
                    }
                  ]
                },
                "then": "write",
                "else": "neutral"
              }
            }
          }
        ]
      }
    ]
  },
  "caption": "h(k) = k mod 5. #1, #2, … обозначают порядок проб, включая переход через конец. Найденный ключ повторно не вставляется. Удаление и расширение в этой модели отсутствуют."
}
```

## Стек вызовов

Проследите вложенные вызовы и возвраты. При приостановке кадр сохраняет ID; последний добавленный кадр находится сверху.

```diagram
{
  "title": "Стек вызовов · условные кадры",
  "width": 620,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Шаг",
      "options": [
        {
          "label": "Вход в Main",
          "value": 0
        },
        {
          "label": "Вызов Process",
          "value": 1
        },
        {
          "label": "Вызов Read",
          "value": 2
        },
        {
          "label": "Возврат из Read",
          "value": 3
        },
        {
          "label": "Возврат из Process",
          "value": 4
        }
      ],
      "default": 0,
      "playback": {
        "interval": 1100
      }
    }
  ],
  "body": {
    "kind": "column",
    "gap": 22,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "depth",
            "title": "Глубина",
            "code": {
              "$concat": [
                {
                  "$switch": "step",
                  "cases": {
                    "0": 1,
                    "1": 2,
                    "2": 3,
                    "3": 2,
                    "4": 1
                  }
                }
              ]
            },
            "width": 128
          },
          {
            "kind": "metric",
            "id": "active-frame",
            "title": "Активный",
            "code": {
              "$concat": [
                {
                  "$switch": "step",
                  "cases": {
                    "0": "Main",
                    "1": "Process",
                    "2": "Read",
                    "3": "Process",
                    "4": "Main"
                  }
                }
              ]
            },
            "width": 128
          }
        ]
      },
      {
        "kind": "group",
        "id": "call-stack-frame",
        "title": "Вершина → основание",
        "gap": 10,
        "children": {
          "$switch": "step",
          "cases": {
            "0": [
              {
                "kind": "node",
                "id": "main",
                "title": "Main()",
                "width": 330,
                "height": 66,
                "text": "точка входа",
                "tone": "owner"
              }
            ],
            "1": [
              {
                "kind": "node",
                "id": "process",
                "title": "Process()",
                "width": 330,
                "height": 66,
                "text": "локальная: count = 3",
                "tone": "owner"
              },
              {
                "kind": "node",
                "id": "main",
                "title": "Main()",
                "width": 330,
                "height": 66,
                "text": "точка входа",
                "tone": "neutral"
              }
            ],
            "2": [
              {
                "kind": "node",
                "id": "read",
                "title": "Read()",
                "width": 330,
                "height": 66,
                "text": "локальная: byte = 42",
                "tone": "owner"
              },
              {
                "kind": "node",
                "id": "process",
                "title": "Process()",
                "width": 330,
                "height": 66,
                "text": "локальная: count = 3",
                "tone": "neutral"
              },
              {
                "kind": "node",
                "id": "main",
                "title": "Main()",
                "width": 330,
                "height": 66,
                "text": "точка входа",
                "tone": "neutral"
              }
            ],
            "3": [
              {
                "kind": "node",
                "id": "process",
                "title": "Process()",
                "width": 330,
                "height": 66,
                "text": "локальная: count = 3",
                "tone": "owner"
              },
              {
                "kind": "node",
                "id": "main",
                "title": "Main()",
                "width": 330,
                "height": 66,
                "text": "точка входа",
                "tone": "neutral"
              }
            ],
            "4": [
              {
                "kind": "node",
                "id": "main",
                "title": "Main()",
                "width": 330,
                "height": 66,
                "text": "точка входа",
                "tone": "owner"
              }
            ]
          }
        }
      }
    ]
  },
  "caption": "Вызовы добавляют кадры, возвраты снимают их. Содержимое и глубина условны: это не ABI Cvolo и не точная физическая раскладка стека."
}
```

## Поиск в ширину

В этом ориентированном графе к F ведут два пути. Очередь следует порядку FIFO; вершина отмечается при обнаружении до постановки в очередь, поэтому второй путь не добавляет F повторно. Маркеры потока показывают связи, по которым обнаружены новые вершины.

```diagram
{
  "title": "Обход графа · поиск в ширину",
  "width": 650,
  "controls": [
    {
      "kind": "steps",
      "id": "step",
      "label": "Шаг",
      "options": [
        {
          "label": "Начало",
          "value": 0
        },
        {
          "label": "Посетить A",
          "value": 1
        },
        {
          "label": "Посетить B",
          "value": 2
        },
        {
          "label": "Посетить C",
          "value": 3
        },
        {
          "label": "Посетить D",
          "value": 4
        },
        {
          "label": "Посетить E",
          "value": 5
        },
        {
          "label": "Посетить F",
          "value": 6
        }
      ],
      "default": 0,
      "playback": {
        "interval": 1100
      }
    }
  ],
  "motion": {
    "$switch": "step",
    "cases": {
      "0": [],
      "1": [
        {
          "kind": "flow",
          "from": "vertex-A",
          "to": "vertex-B"
        },
        {
          "kind": "flow",
          "from": "vertex-A",
          "to": "vertex-C"
        }
      ],
      "2": [
        {
          "kind": "flow",
          "from": "vertex-B",
          "to": "vertex-D"
        }
      ],
      "3": [
        {
          "kind": "flow",
          "from": "vertex-C",
          "to": "vertex-E"
        }
      ],
      "4": [
        {
          "kind": "flow",
          "from": "vertex-D",
          "to": "vertex-F"
        }
      ],
      "5": [],
      "6": []
    }
  },
  "body": {
    "kind": "column",
    "gap": 20,
    "children": [
      {
        "kind": "group",
        "title": "Ориентированный граф",
        "gap": 50,
        "children": [
          {
            "kind": "row",
            "gap": 12,
            "children": [
              {
                "kind": "node",
                "id": "vertex-A",
                "title": "A",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "owner",
                    "1": "success",
                    "2": "success",
                    "3": "success",
                    "4": "success",
                    "5": "success",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              }
            ]
          },
          {
            "kind": "row",
            "gap": 100,
            "children": [
              {
                "kind": "node",
                "id": "vertex-B",
                "title": "B",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "neutral",
                    "1": "owner",
                    "2": "success",
                    "3": "success",
                    "4": "success",
                    "5": "success",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              },
              {
                "kind": "node",
                "id": "vertex-C",
                "title": "C",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "neutral",
                    "1": "owner",
                    "2": "owner",
                    "3": "success",
                    "4": "success",
                    "5": "success",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              }
            ]
          },
          {
            "kind": "row",
            "gap": 100,
            "children": [
              {
                "kind": "node",
                "id": "vertex-D",
                "title": "D",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "neutral",
                    "1": "neutral",
                    "2": "owner",
                    "3": "owner",
                    "4": "success",
                    "5": "success",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              },
              {
                "kind": "node",
                "id": "vertex-E",
                "title": "E",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "neutral",
                    "1": "neutral",
                    "2": "neutral",
                    "3": "owner",
                    "4": "owner",
                    "5": "success",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              }
            ]
          },
          {
            "kind": "row",
            "gap": 12,
            "children": [
              {
                "kind": "node",
                "id": "vertex-F",
                "title": "F",
                "width": 96,
                "height": 58,
                "tone": {
                  "$switch": "step",
                  "cases": {
                    "0": "neutral",
                    "1": "neutral",
                    "2": "neutral",
                    "3": "neutral",
                    "4": "owner",
                    "5": "owner",
                    "6": "success"
                  }
                },
                "style": {
                  "fillOpacity": 0.15
                }
              }
            ]
          }
        ]
      },
      {
        "kind": "row",
        "gap": 16,
        "children": [
          {
            "kind": "node",
            "id": "frontier",
            "title": "Очередь",
            "code": {
              "$switch": "step",
              "cases": {
                "0": "A",
                "1": "B C",
                "2": "C D",
                "3": "D E",
                "4": "E F",
                "5": "F",
                "6": "—"
              }
            },
            "width": 230,
            "tone": "owner"
          },
          {
            "kind": "node",
            "id": "visited",
            "title": "Посещены",
            "code": {
              "$switch": "step",
              "cases": {
                "0": "—",
                "1": "A",
                "2": "A B",
                "3": "A B C",
                "4": "A B C D",
                "5": "A B C D E",
                "6": "A B C D E F"
              }
            },
            "width": 280,
            "tone": "success"
          }
        ]
      }
    ]
  },
  "edges": [
    {
      "from": "vertex-A",
      "to": "vertex-B",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    },
    {
      "from": "vertex-A",
      "to": "vertex-C",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    },
    {
      "from": "vertex-B",
      "to": "vertex-D",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    },
    {
      "from": "vertex-C",
      "to": "vertex-E",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    },
    {
      "from": "vertex-D",
      "to": "vertex-F",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    },
    {
      "from": "vertex-E",
      "to": "vertex-F",
      "fromSide": "bottom",
      "toSide": "top",
      "tone": "neutral"
    }
  ],
  "caption": "Вершина помещается в очередь один раз при обнаружении. Синий — в очереди, зелёный — обработана. У F две входящие связи, но она обрабатывается один раз. Каждый шаг — явно заданное состояние BFS."
}
```
