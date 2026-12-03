# 3.4 Интерактивные редакторы

Меняйте типы и имена полей, добавляйте, удаляйте и переставляйте их. Размер, выравнивание, padding и объявление структуры пересчитываются автоматически. Переместите `Value` вверх: размер в этой модели изменится с 12 до 8 байт.

## Редактор структуры

```diagram
{
  "title": "Редактор расположения структуры в памяти",
  "width": 730,
  "caption": "Модель естественного выравнивания. Реальные правила ABI и компилятора могут отличаться.",
  "controls": [
    {
      "kind": "fields",
      "id": "fields",
      "label": "Поля структуры",
      "maxFields": 24,
      "types": [
        {
          "name": "byte",
          "size": 1,
          "alignment": 1,
          "color": "#3478cf"
        },
        {
          "name": "short",
          "size": 2,
          "alignment": 2,
          "color": "#0891b2"
        },
        {
          "name": "int",
          "size": 4,
          "alignment": 4,
          "color": "#188b40"
        },
        {
          "name": "long",
          "size": 8,
          "alignment": 8,
          "color": "#9333ea"
        },
        {
          "name": "Point",
          "size": 8,
          "alignment": 4,
          "color": "#0d9488"
        }
      ],
      "default": [
        {
          "name": "Kind",
          "type": "byte"
        },
        {
          "name": "Value",
          "type": "int"
        },
        {
          "name": "Flags",
          "type": "byte"
        }
      ]
    }
  ],
  "data": {
    "layoutFields": {
      "$fields": "fields"
    }
  },
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "size"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Alignment",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "alignment"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Padding",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "padding"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          }
        ]
      },
      {
        "kind": "divider",
        "width": 640
      },
      {
        "kind": "memory-layout",
        "id": "memory",
        "title": "Физическое расположение",
        "width": 640,
        "segments": {
          "$layout": {
            "$ref": "layoutFields"
          },
          "pick": "segments"
        }
      },
      {
        "kind": "divider",
        "width": 640
      },
      {
        "kind": "node",
        "title": "Объявление структуры",
        "width": 640,
        "code": {
          "$concat": [
            "struct Entry\n{\n",
            {
              "$fieldCode": "fields"
            },
            "\n}"
          ]
        },
        "style": {
          "textAlign": "start",
          "fillOpacity": 0.03,
          "fontSize": 15
        }
      }
    ]
  }
}
```

## Формат

Контрол `fields` объявляет `id`, `label`, `types`, `default` и необязательный `maxFields` (1–24, по умолчанию 24). Каждый тип задаёт `name`, `size`, `alignment` и необязательный HEX `color`. Начальный список содержит объекты `name` и `type`. Размеры типов задаются автором, а не определяются компилятором.

- `$fields` преобразует текущий список в поля с размером и выравниванием для `$layout`.
- `$fieldCode` генерирует строки объявлений полей.
- Упорядочивание по выравниванию — учебная эвристика, а не проход оптимизации компилятора.

SVG в меню экспортирует текущее состояние. Исходник Markdown сохраняет авторские начальные значения. CLI `all` использует начальный список, а явный JSON состояния позволяет экспортировать изменённый список.

Поля перетаскиваются за маркер слева. При управлении с клавиатуры используйте стрелки вверх и вниз на том же маркере. `Point` — пример пользовательского типа: размер 8 байт и выравнивание 4 заданы автором. Они не вычисляются по объявлению типа в компиляторе.

## Редактор массива

Меняйте длину и элементы. Размер рассчитан для 4-байтового `int`; сумма пересчитывается при редактировании.

```diagram
{
  "title": "Редактор массива",
  "width": 740,
  "caption": "При увеличении длины новые элементы равны нулю. Значения ограничены целыми числами от −9999 до 9999.",
  "controls": [
    {
      "kind": "array",
      "id": "a",
      "label": "Элементы массива",
      "maxColumns": 1024,
      "default": [
        [
          15,
          20,
          10,
          5
        ]
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "row",
        "gap": 10,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Length",
            "code": {
              "$format": "number",
              "value": {
                "$numbers": "a",
                "pick": "length"
              }
            },
            "width": 180,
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
                "$numbers": "a",
                "pick": "sum"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": {
                "$op": "mul",
                "args": [
                  {
                    "$numbers": "a",
                    "pick": "length"
                  },
                  4
                ]
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          }
        ]
      },
      {
        "$numbers": "a",
        "pick": "grid"
      }
    ]
  }
}
```

## Редактор матрицы

Изменяйте число строк, столбцов и значения. Внизу отображается транспонированная матрица.

```diagram
{
  "title": "Редактор матрицы",
  "width": 750,
  "caption": "Транспонирование меняет строки и столбцы местами. Это учебная числовая модель.",
  "controls": [
    {
      "kind": "matrix",
      "id": "m",
      "label": "Размерность и элементы",
      "maxRows": 32,
      "maxColumns": 32,
      "default": [
        [
          1,
          2,
          3
        ],
        [
          4,
          5,
          6
        ]
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "metric",
        "id": "metric-1",
        "title": "Размерность",
        "code": {
          "$concat": [
            {
              "$numbers": "m",
              "pick": "rows"
            },
            " × ",
            {
              "$numbers": "m",
              "pick": "columns"
            }
          ]
        },
        "width": 280,
        "style": {
          "valueSize": 23
        }
      },
      {
        "kind": "text",
        "title": "A"
      },
      {
        "$numbers": "m",
        "pick": "grid"
      },
      {
        "kind": "divider",
        "width": 500
      },
      {
        "kind": "text",
        "title": "Aᵀ"
      },
      {
        "$numbers": "m",
        "pick": "transpose"
      }
    ]
  }
}
```

## Редактор параметров типа

Параметры обобщённого типа можно связать с числовой моделью посредством обычных `tabs` и `$switch`.

```diagram
{
  "title": "Редактор параметров типа",
  "width": 730,
  "caption": "Пример модели inline-буфера без заголовка и дополнительных полей. Это не результат компиляции.",
  "controls": [
    {
      "kind": "tabs",
      "id": "type",
      "label": "T",
      "options": [
        {
          "label": "byte",
          "value": "byte"
        },
        {
          "label": "short",
          "value": "short"
        },
        {
          "label": "int",
          "value": "int"
        },
        {
          "label": "long",
          "value": "long"
        },
        {
          "label": "Point",
          "value": "Point"
        }
      ],
      "default": "int"
    },
    {
      "kind": "tabs",
      "id": "capacity",
      "label": "Capacity",
      "options": [
        {
          "label": "4",
          "value": 4
        },
        {
          "label": "8",
          "value": 8
        },
        {
          "label": "16",
          "value": 16
        }
      ],
      "default": 8
    }
  ],
  "data": {
    "elementSize": {
      "$switch": "type",
      "cases": {
        "byte": 1,
        "short": 2,
        "int": 4,
        "long": 8,
        "Point": 8
      }
    },
    "elementAlignment": {
      "$switch": "type",
      "cases": {
        "byte": 1,
        "short": 2,
        "int": 4,
        "long": 8,
        "Point": 4
      }
    }
  },
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "node",
        "code": {
          "$concat": [
            "Buffer<",
            {
              "$var": "type"
            },
            ", ",
            {
              "$var": "capacity"
            },
            ">"
          ]
        },
        "tone": "owner",
        "width": 560
      },
      {
        "kind": "row",
        "gap": 10,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Element",
            "code": {
              "$format": "bytes",
              "value": {
                "$ref": "elementSize"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Alignment",
            "code": {
              "$format": "bytes",
              "value": {
                "$ref": "elementAlignment"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": {
                "$op": "mul",
                "args": [
                  {
                    "$ref": "elementSize"
                  },
                  {
                    "$var": "capacity"
                  }
                ]
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          }
        ]
      },
      {
        "kind": "node",
        "code": {
          "$concat": [
            {
              "$var": "type"
            },
            "[",
            {
              "$var": "capacity"
            },
            "] Data;"
          ]
        },
        "width": 560
      }
    ]
  }
}
```

## Memory playground

Совместите редактор структуры со слайдером количества элементов. Модель считает только inline-хранение, без внешних аллокаций.

```diagram
{
  "title": "Расход памяти для массива структур",
  "width": 730,
  "caption": "Модель естественного выравнивания. Реальные правила ABI и компилятора могут отличаться.",
  "controls": [
    {
      "kind": "fields",
      "id": "fields",
      "label": "Поля структуры",
      "maxFields": 24,
      "types": [
        {
          "name": "byte",
          "size": 1,
          "alignment": 1,
          "color": "#3478cf"
        },
        {
          "name": "short",
          "size": 2,
          "alignment": 2,
          "color": "#0891b2"
        },
        {
          "name": "int",
          "size": 4,
          "alignment": 4,
          "color": "#188b40"
        },
        {
          "name": "long",
          "size": 8,
          "alignment": 8,
          "color": "#9333ea"
        },
        {
          "name": "Point",
          "size": 8,
          "alignment": 4,
          "color": "#0d9488"
        }
      ],
      "default": [
        {
          "name": "Kind",
          "type": "byte"
        },
        {
          "name": "Value",
          "type": "int"
        },
        {
          "name": "Flags",
          "type": "byte"
        }
      ]
    },
    {
      "kind": "slider",
      "id": "count",
      "label": "Количество элементов",
      "min": 100,
      "max": 1000000,
      "step": 100,
      "default": 100000
    }
  ],
  "data": {
    "layoutFields": {
      "$fields": "fields"
    }
  },
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "row",
        "gap": 10,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "size"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Padding",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "padding"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Total",
            "code": {
              "$format": "mib",
              "value": {
                "$op": "mul",
                "args": [
                  {
                    "$layout": {
                      "$ref": "layoutFields"
                    },
                    "pick": "size"
                  },
                  {
                    "$var": "count"
                  }
                ]
              }
            },
            "width": 180,
            "style": {
              "valueSize": 23
            }
          }
        ]
      },
      {
        "kind": "memory-layout",
        "id": "memory",
        "title": "Один элемент",
        "width": 640,
        "segments": {
          "$layout": {
            "$ref": "layoutFields"
          },
          "pick": "segments"
        }
      },
      {
        "kind": "node",
        "title": "Padding во всём массиве",
        "code": {
          "$format": "mib",
          "value": {
            "$op": "mul",
            "args": [
              {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "padding"
              },
              {
                "$var": "count"
              }
            ]
          }
        },
        "width": 640
      }
    ]
  }
}
```

## Code playground

Введите объявления полей и нажмите «Применить». Например, `Point Position;` и `byte Flags;`. Если объявление неверно, сохраняется последнее корректное расположение.

```diagram
{
  "title": "Редактирование объявлений",
  "width": 730,
  "caption": "Поддерживаются только объявления полей Type Name; из каталога. Никакой код не исполняется.",
  "controls": [
    {
      "kind": "fields",
      "id": "fields",
      "label": "Поля (Type Name;)",
      "maxFields": 24,
      "types": [
        {
          "name": "byte",
          "size": 1,
          "alignment": 1,
          "color": "#3478cf"
        },
        {
          "name": "short",
          "size": 2,
          "alignment": 2,
          "color": "#0891b2"
        },
        {
          "name": "int",
          "size": 4,
          "alignment": 4,
          "color": "#188b40"
        },
        {
          "name": "long",
          "size": 8,
          "alignment": 8,
          "color": "#9333ea"
        },
        {
          "name": "Point",
          "size": 8,
          "alignment": 4,
          "color": "#0d9488"
        }
      ],
      "default": [
        {
          "name": "Kind",
          "type": "byte"
        },
        {
          "name": "Value",
          "type": "int"
        },
        {
          "name": "Flags",
          "type": "byte"
        }
      ],
      "editor": "code"
    }
  ],
  "data": {
    "layoutFields": {
      "$fields": "fields"
    }
  },
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "id": "metric-1",
            "title": "Size",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "size"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          },
          {
            "kind": "metric",
            "id": "metric-2",
            "title": "Alignment",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "alignment"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          },
          {
            "kind": "metric",
            "id": "metric-3",
            "title": "Padding",
            "code": {
              "$format": "bytes",
              "value": {
                "$layout": {
                  "$ref": "layoutFields"
                },
                "pick": "padding"
              }
            },
            "width": 190,
            "style": {
              "valueSize": 25
            }
          }
        ]
      },
      {
        "kind": "divider",
        "width": 640
      },
      {
        "kind": "memory-layout",
        "id": "memory",
        "title": "Физическое расположение",
        "width": 640,
        "segments": {
          "$layout": {
            "$ref": "layoutFields"
          },
          "pick": "segments"
        }
      },
      {
        "kind": "divider",
        "width": 640
      },
      {
        "kind": "node",
        "title": "Объявление структуры",
        "width": 640,
        "code": {
          "$concat": [
            "struct Entry\n{\n",
            {
              "$fieldCode": "fields"
            },
            "\n}"
          ]
        },
        "style": {
          "textAlign": "start",
          "fillOpacity": 0.03,
          "fontSize": 15
        }
      }
    ]
  }
}
```

## Числовые редакторы

Контролы `array` и `matrix` принимают прямоугольный массив чисел `default`, `maxRows` и `maxColumns`. У массива одна строка. `$numbers` с `pick` поддерживает `grid`, `transpose`, `rows`, `columns`, `length`, `sum`. Для `fields` режим `"editor": "code"` заменяет список полей редактором деклараций. SVG отражает принятое состояние каждого редактора.

## Большие массивы и матрицы

Массив поддерживает до 1024 элементов, матрица — до 32 × 32. Значения редактируются постранично, без удаления скрытых элементов. Сумма, длина и размер относятся ко всем данным. По умолчанию SVG показывает первые 12 элементов массива или область 4 × 4 матрицы. Положение окна задаётся выражениями `columnOffset` и `rowOffset` в `$numbers`. Переключение страниц полей ввода обновляет окно SVG и экспорт. Явные `rowOffset` и `columnOffset` имеют приоритет. Уменьшение размерности отбрасывает выходящие за её пределы значения.
