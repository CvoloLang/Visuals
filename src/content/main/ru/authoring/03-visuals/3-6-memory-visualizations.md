# 3.6 Биты и управление памятью

## Представление байта


```diagram
{
  "title": "Представление байта",
  "width": 760,
  "caption": "Знаковая интерпретация использует дополнительный код. Нажимай на биты.",
  "controls": [
    {
      "kind": "bits",
      "id": "byte",
      "label": "Биты",
      "count": 8,
      "default": 45
    }
  ],
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "$mask": "byte",
        "pick": "layout"
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "title": "Unsigned",
            "code": {
              "$format": "number",
              "value": {
                "$mask": "byte",
                "pick": "unsigned"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "title": "Signed",
            "code": {
              "$format": "number",
              "value": {
                "$mask": "byte",
                "pick": "signed"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "title": "Hex",
            "code": {
              "$mask": "byte",
              "pick": "hex"
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          }
        ]
      },
      {
        "kind": "node",
        "code": {
          "$mask": "byte",
          "pick": "binary"
        },
        "width": 600
      }
    ]
  }
}
```

Контрол `bits` поддерживает 1–16 бит. `$mask` предоставляет `unsigned`, `signed`, `hex`, `binary` и `layout`. Числовое состояние сохраняется при экспорте.

## Аллокатор

```diagram
{
  "title": "Аллокатор фиксированных блоков",
  "width": 740,
  "caption": "Учебная модель. Выделяется первый свободный блок; можно освободить конкретный занятый блок.",
  "controls": [
    {
      "kind": "blocks",
      "id": "heap",
      "label": "Блоки по 16 байт",
      "count": 8,
      "blockBytes": 16,
      "default": 37
    }
  ],
  "body": {
    "kind": "column",
    "gap": 15,
    "children": [
      {
        "$mask": "heap",
        "pick": "layout"
      },
      {
        "kind": "row",
        "gap": 12,
        "children": [
          {
            "kind": "metric",
            "title": "Capacity",
            "code": {
              "$format": "bytes",
              "value": {
                "$mask": "heap",
                "pick": "capacity"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "title": "Used",
            "code": {
              "$format": "bytes",
              "value": {
                "$mask": "heap",
                "pick": "used"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          },
          {
            "kind": "metric",
            "title": "Free",
            "code": {
              "$format": "bytes",
              "value": {
                "$mask": "heap",
                "pick": "free"
              }
            },
            "width": 180,
            "style": {
              "valueSize": 24
            }
          }
        ]
      }
    ]
  }
}
```

Контрол `blocks` поддерживает 1–24 блока по `blockBytes` байт. Нажатие на занятый блок освобождает его. Проекции `used`, `free`, `capacity` возвращают число байт. Это модель пула блоков фиксированной длины, не реализация системного аллокатора Cvolo.
