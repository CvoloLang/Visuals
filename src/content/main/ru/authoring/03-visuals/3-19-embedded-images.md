# 3.19 Встроенные изображения

Примитив `image` размещает растровое изображение в обычной схеме. Он не загружает файлы или URL во время рендеринга: автор встраивает небольшую PNG- или JPEG-миниатюру в `src` как base64 data URL. `alt` описывает содержание изображения для доступности; `width` и `height` задают область размещения.

## Иллюстрированные карточки

Изображения сочетаются с обычными `group`, `row`, `column`, `grid` и `canvas`. Ниже две созданные для примера миниатюры. Нажмите на изображение или активируйте его клавишей Enter, чтобы увидеть описание.

```diagram
{
  "title": "Карточки с иллюстрациями",
  "body": {
    "kind": "row",
    "gap": 16,
    "children": [
      {
        "kind": "group",
        "title": "Лес",
        "width": 196,
        "children": [
          {
            "kind": "image",
            "id": "forest",
            "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAABEElEQVR42u3XvQ6CMBAA4PbiW7j5MgbewrAaV2Pi7m5cjW+hz8FsdHPxIYwDCalwvV6P/g12Agq9L9crBX1/f1RJDVRh7Q9ytVmySPPnqj9+LS4BMrQ+7oJoxqcSUKeRmdDwNpN3DfmaiGSgXRB7ssKvsrEmqg9kuYlnkr+HmCZihaNdMCUkx1Q1NRrYBoWohVw1NWoi0qbR3d5Lc9ocCE3fbudror0M1Q806BUuSDBZg0dssTkmCF46dFSn6aeGJmoebcu8k6inYN9DfA2dJwiSHi8NbYIsGkdR59KgSYJkdcM06eV+m32mzEWnZT+KzNeuwAQlaMwxoQSNObLHlMWjSFZZGg0XlEzDAqXUKKW+tC11xIRjtkYAAAAASUVORK5CYII=",
            "alt": "Лесной пейзаж",
            "description": "Встроенная иллюстрация PNG, 48 × 32 пикселя.",
            "width": 160,
            "height": 110,
            "fit": "cover"
          },
          {
            "kind": "text",
            "text": "PNG · 48 × 32",
            "style": {
              "fontSize": 12
            }
          }
        ]
      },
      {
        "kind": "group",
        "title": "Закат",
        "width": 196,
        "children": [
          {
            "kind": "image",
            "id": "sunset",
            "src": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCAAgADADASIAAhEBAxEB/8QAGwAAAgIDAQAAAAAAAAAAAAAAAAUGBwEDBAj/xAAwEAABAgMFBgUEAwAAAAAAAAABAgMABBEFBiExURIVQWOi4RQiMlJxByMkM2Ghwf/EABgBAAMBAQAAAAAAAAAAAAAAAAMEBgEC/8QAIBEAAQQABwEAAAAAAAAAAAAAAQACAxEEBRIUIVKhFf/aAAwDAQACEQMRAD8AuiCCFtp3hs2yJmWlpyZS25MGiR7R7laCuFf8BImQCeAqVMgCTQYmMqQpPqSR8iOqTQnZK6eatPiN60JcSUqGELun0uqkJ0tGktgggg6Kojey/UvZTbsnZziXp8EoUqlUsanQn+OBBrlQ1g44t5xTji1LWslSlKNSonMkwq31yOvtBvrkdfaKCLAvjFAJHfwdvCrOuJftVnKbsy03fxsEtPKP69EqPt0PD4yst2aU4nZA2Qc8c48zb65HX2iQSn1QtWTsVdlto0S2/t+dpHFINPih4Y04UVnyl73a2t5Wb7D3ZPhUxvlfqYbnDZ9kuKZ8O5916mKlpPpAPAEY65ZZu7q31l7wK8K+hMtOgVCNqqXcMSn+/LpxONKT31yOvtBvrkdfaDHLHFuml19CDt4V/9k=",
            "alt": "Закат над холмами",
            "description": "Встроенная иллюстрация JPEG, 48 × 32 пикселя.",
            "width": 160,
            "height": 110,
            "fit": "cover"
          },
          {
            "kind": "text",
            "text": "JPEG · 48 × 32",
            "style": {
              "fontSize": 12
            }
          }
        ]
      }
    ]
  }
}
```

## Режимы вписывания

- `contain` сохраняет пропорции и показывает всё изображение.
- `cover` сохраняет пропорции, заполняет область и обрезает края.
- `stretch` растягивает до заданных размеров.

Переключите режим в примере. Размер области остаётся прежним; меняется только способ вписывания.

```diagram
{
  "title": "Вписывание изображения",
  "controls": [
    {
      "kind": "steps",
      "id": "fit",
      "label": "Режим",
      "default": "contain",
      "options": [
        {
          "value": "contain",
          "label": "contain"
        },
        {
          "value": "cover",
          "label": "cover"
        },
        {
          "value": "stretch",
          "label": "stretch"
        }
      ]
    }
  ],
  "body": {
    "kind": "image",
    "id": "preview",
    "src": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAgCAIAAADbtmxLAAABEElEQVR42u3XvQ6CMBAA4PbiW7j5MgbewrAaV2Pi7m5cjW+hz8FsdHPxIYwDCalwvV6P/g12Agq9L9crBX1/f1RJDVRh7Q9ytVmySPPnqj9+LS4BMrQ+7oJoxqcSUKeRmdDwNpN3DfmaiGSgXRB7ssKvsrEmqg9kuYlnkr+HmCZihaNdMCUkx1Q1NRrYBoWohVw1NWoi0qbR3d5Lc9ocCE3fbudror0M1Q806BUuSDBZg0dssTkmCF46dFSn6aeGJmoebcu8k6inYN9DfA2dJwiSHi8NbYIsGkdR59KgSYJkdcM06eV+m32mzEWnZT+KzNeuwAQlaMwxoQSNObLHlMWjSFZZGg0XlEzDAqXUKKW+tC11xIRjtkYAAAAASUVORK5CYII=",
    "alt": "Лесной пейзаж",
    "description": "Исходное изображение 48 × 32. Размер области 240 × 240.",
    "width": 240,
    "height": 240,
    "fit": {
      "$var": "fit"
    }
  }
}
```

## Подготовка и ограничения

Сохраните небольшую миниатюру PNG или JPEG, удалите лишние метаданные и получите строку источника локально:

```sh
node -e "console.log('data:image/png;base64,' + require('node:fs').readFileSync('thumbnail.png').toString('base64'))"
```

Для JPEG замените MIME-тип и имя файла. Вставьте результат в `src`. Размер бинарного изображения — не более 12 000 байт, ширина и высота исходника — до 1024 пикселей. Действует также общий лимит материализованной схемы 32 000 символов. Поддерживаются статические PNG и baseline/progressive JPEG. Для PNG используются стандартные критические блоки и распространённые несжатые дополнительные блоки; произвольные метаданные, APNG и SVG не принимаются. Проверка контейнера не заменяет проверку сжатых пикселей браузером.

Стили изображения ограничены оформлением рамки. `id` сохраняет идентичность при перемещении и изменении размера; `description` включает инспектор. Вместо инспектора можно назначить существующее действие. Экспорт SVG и автономный HTML содержат те же встроенные байты и не требуют сетевого доступа. Данные источника не интерполируются как пиксели анимации.
