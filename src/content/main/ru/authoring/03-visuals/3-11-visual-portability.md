# 3.11 Переносимость визуализаций

Переносимость означает, что схему можно использовать за пределами Book: как самостоятельный SVG или интерактивный HTML-файл, без сервера документации. JSON и TOML — равноправные форматы авторинга одной модели. TOML использует таблицы, массивы таблиц и inline-таблицы; ключи выражений с `$` заключаются в кавычки. Даты, бесконечности и другие значения, которые нельзя точно представить в JSON-модели, не поддерживаются.

## JSON и TOML

Оба примера ниже используют одинаковые контролы и действия.

```diagram json
{
  "title": "Счётчик",
  "controls": [
    {
      "kind": "number",
      "id": "count",
      "label": "Значение",
      "min": 0,
      "max": 5,
      "default": 1
    }
  ],
  "actions": [
    {
      "id": "next",
      "label": "+1",
      "enabledWhen": {
        "$op": "lt",
        "args": [
          {
            "$var": "count"
          },
          5
        ]
      },
      "updates": [
        {
          "target": "count",
          "op": "increment",
          "value": 1
        }
      ]
    }
  ],
  "body": {
    "kind": "metric",
    "title": "Count",
    "code": {
      "$format": "number",
      "value": {
        "$var": "count"
      }
    }
  }
}
```

```diagram toml
title = "Счётчик"
[[controls]]
kind = "number"
id = "count"
label = "Значение"
min = 0
max = 5
default = 1

[[actions]]
id = "next"
label = "+1"
enabledWhen = { "$op" = "lt", args = [{ "$var" = "count" }, 5] }

[[actions.updates]]
target = "count"
op = "increment"
value = 1

[body]
kind = "metric"
title = "Count"
code = { "$format" = "number", value = { "$var" = "count" } }
```

## Экспорт

CLI принимает Markdown, `.json` и `.toml`. Запускайте из корня Book, где находится `config/visuals`. SVG содержит выбранное состояние и конкретную тему. Аргумент `all` перебирает конечные варианты контролов, а не все возможные действия и значения редакторов.

```bash
npm run diagrams:export -- diagram.toml out both all
npm run diagrams:export -- diagram.json out dark
npm run diagrams:html -- article.md out/visuals.html en
```

HTML объединяет подготовленные диаграммы, общий клиентский runtime и CSS в одном файле. Из Markdown также включаются блоки с явным `visual-id`, в исходном порядке. Это сохраняет связь инспектора со строками кода. Прочие части статьи не экспортируются. Исходный формат сохраняется при просмотре и копировании, а библиотеки стилей и токены подсветки встраиваются при генерации. В Book используется Bits UI, автономный HTML использует доступные нативные элементы управления; это различие интерфейса, не модели состояния.
