# 3.22 Галерея математических формул

Набор визуальных тестов настоящего элемента `math` библиотеки Visuals, а не скриншоты или отдельный LaTeX-рендерер. Примеры охватывают диапазон от арифметики до вложенных дробей, дифференциальных уравнений и тензорных индексов. Через меню схемы можно посмотреть исходник, экспортировать SVG в обеих темах или открыть схему в Playground. Меняйте тему сайта и ширину браузера для проверки отображения.

Факт успешного рендеринга не гарантирует правильную математическую типографику. В частности, текущая ограниченная реализация TeX размещает пределы рядом с большими операторами и не масштабирует скобки `\\left`/`\\right` по высоте содержимого. Последние группы специально выявляют эти ограничения.

## Арифметика и элементарная алгебра

```diagram
{
  "title": "Арифметика и элементарная алгебра",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Сложение",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-sum",
        "title": "Сложение",
        "latex": "2+3=5",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Приоритет операций",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-precedence",
        "title": "Приоритет операций",
        "latex": "(a+b)\\times(c-d)=ac-ad+bc-bd",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Теорема Пифагора",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-pythagoras",
        "title": "Теорема Пифагора",
        "latex": "a^2+b^2=c^2",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Тождество Эйлера",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-euler",
        "title": "Тождество Эйлера",
        "latex": "e^{i\\pi}+1=0",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Неравенства и знаки",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-inequality",
        "title": "Неравенства и знаки",
        "latex": "-1\\leq\\sin(\\theta)\\leq1",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      }
    ]
  }
}
```

## Индексы, степени и греческие буквы

```diagram
{
  "title": "Индексы, степени и греческие буквы",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Парные индексы",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-indexed",
        "title": "Парные индексы",
        "latex": "x_i^2+y_j^2=r^2",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Вложенные степени",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-exponent",
        "title": "Вложенные степени",
        "latex": "a^{b^{c^d}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Вложенные индексы",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-subscript",
        "title": "Вложенные индексы",
        "latex": "x_{i_{j_k}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Греческие буквы",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-greek",
        "title": "Греческие буквы",
        "latex": "\\alpha+\\beta+\\gamma+\\delta+\\epsilon+\\theta+\\lambda+\\mu+\\pi+\\rho+\\sigma+\\tau+\\phi+\\omega",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Тензорные индексы",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-tensor",
        "title": "Тензорные индексы",
        "latex": "T^{\\mu\\nu}_{\\alpha\\beta}=g^{\\mu\\rho}g^{\\nu\\sigma}T_{\\rho\\sigma\\alpha\\beta}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      }
    ]
  }
}
```

## Дроби и цепные дроби

```diagram
{
  "title": "Дроби и цепные дроби",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Простая дробь",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-fraction",
        "title": "Простая дробь",
        "latex": "\\frac{1}{2}+\\frac{1}{3}=\\frac{5}{6}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Рациональная функция",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-rational",
        "title": "Рациональная функция",
        "latex": "f(x)=\\frac{x^3-2x+1}{x^2+1}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Разностное отношение",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-difference",
        "title": "Разностное отношение",
        "latex": "\\frac{f(x+h)-f(x)}{h}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Вложенные числитель и знаменатель",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-nested",
        "title": "Вложенные числитель и знаменатель",
        "latex": "\\frac{\\frac{a+b}{c-d}}{\\frac{e+f}{g-h}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Цепная дробь",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-continued",
        "title": "Цепная дробь",
        "latex": "x=1+\\frac{1}{2+\\frac{1}{2+\\frac{1}{2+\\frac{1}{2}}}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      }
    ]
  }
}
```

## Корни и комбинированные выражения

```diagram
{
  "title": "Корни и комбинированные выражения",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Квадратный корень",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-root",
        "title": "Квадратный корень",
        "latex": "\\sqrt{a^2+b^2}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Формула корней квадратного уравнения",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-quadratic",
        "title": "Формула корней квадратного уравнения",
        "latex": "x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Период маятника",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-pendulum",
        "title": "Период маятника",
        "latex": "T\\approx 2\\pi\\sqrt{\\frac{L}{g}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Комбинированная неопределённость",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-measurement",
        "title": "Комбинированная неопределённость",
        "latex": "u_d=\\sqrt{u_A^2+u_B^2}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Вложенные корни",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-nested-root",
        "title": "Вложенные корни",
        "latex": "\\sqrt{1+\\sqrt{2+\\sqrt{3+\\sqrt{4}}}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      }
    ]
  }
}
```

## Математический анализ и бесконечные ряды

```diagram
{
  "title": "Математический анализ и бесконечные ряды",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Производная",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-derivative",
        "title": "Производная",
        "latex": "\\frac{d}{dx}\\sin(x)=\\cos(x)",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Вторая частная производная",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-partial",
        "title": "Вторая частная производная",
        "latex": "\\frac{\\partial^2 u}{\\partial t^2}=c^2\\frac{\\partial^2 u}{\\partial x^2}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Определённый интеграл",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-integral",
        "title": "Определённый интеграл",
        "latex": "\\int_0^1 x^2\\,dx=\\frac{1}{3}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Геометрический ряд",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-series",
        "title": "Геометрический ряд",
        "latex": "\\sum_{n=0}^{\\infty}r^n=\\frac{1}{1-r},\\;|r|<1",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Конечное произведение",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-product",
        "title": "Конечное произведение",
        "latex": "n!=\\prod_{k=1}^n k",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      }
    ]
  }
}
```

## Физика и вероятность

```diagram
{
  "title": "Физика и вероятность",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Эквивалентность массы и энергии",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-energy",
        "title": "Эквивалентность массы и энергии",
        "latex": "E=mc^2",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Гравитация",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-gravity",
        "title": "Гравитация",
        "latex": "F=G\\frac{m_1m_2}{r^2}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Фактор Лоренца",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-lorentz",
        "title": "Фактор Лоренца",
        "latex": "\\gamma=\\frac{1}{\\sqrt{1-\\frac{v^2}{c^2}}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Плотность нормального распределения",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-gaussian",
        "title": "Плотность нормального распределения",
        "latex": "p(x)=\\frac{1}{\\sigma\\sqrt{2\\pi}}\\exp\\left(-\\frac{(x-\\mu)^2}{2\\sigma^2}\\right)",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Волновое уравнение",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-wave",
        "title": "Волновое уравнение",
        "latex": "\\nabla^2\\phi-\\frac{1}{c^2}\\frac{\\partial^2\\phi}{\\partial t^2}=0",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      }
    ]
  }
}
```

## Сложные уравнения

```diagram
{
  "title": "Сложные уравнения",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Коэффициенты Фурье",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-fourier",
        "title": "Коэффициенты Фурье",
        "latex": "c_n=\\frac{1}{2\\pi}\\int_{-\\pi}^{\\pi}f(x)e^{-inx}\\,dx",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Уравнение теплопроводности в трёх измерениях",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-heat",
        "title": "Уравнение теплопроводности в трёх измерениях",
        "latex": "\\frac{\\partial u}{\\partial t}=\\alpha\\left(\\frac{\\partial^2 u}{\\partial x^2}+\\frac{\\partial^2 u}{\\partial y^2}+\\frac{\\partial^2 u}{\\partial z^2}\\right)",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Уравнение Эйнштейна",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-einstein",
        "title": "Уравнение Эйнштейна",
        "latex": "R_{\\mu\\nu}-\\frac{1}{2}Rg_{\\mu\\nu}+\\Lambda g_{\\mu\\nu}=\\frac{8\\pi G}{c^4}T_{\\mu\\nu}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Нестационарное уравнение Шрёдингера",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-schrodinger",
        "title": "Нестационарное уравнение Шрёдингера",
        "latex": "iℏ\\frac{\\partial\\psi}{\\partial t}=-\\frac{ℏ^2}{2m}\\nabla^2\\psi+V\\psi",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Повторный интеграл",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-double-integral",
        "title": "Повторный интеграл",
        "latex": "\\int_0^1\\int_0^x\\frac{y^2}{\\sqrt{1+x^2+y^2}}\\,dy\\,dx",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      }
    ]
  }
}
```

## Стресс-тесты математической вёрстки

```diagram
{
  "title": "Стресс-тесты математической вёрстки",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Высокие дроби внутри корней",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-tall",
        "title": "Высокие дроби внутри корней",
        "latex": "\\sqrt{\\frac{1+\\frac{a^2}{b^2}}{1+\\frac{c^2}{d^2}}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Скобки вокруг высоких выражений",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-delimiters",
        "title": "Скобки вокруг высоких выражений",
        "latex": "\\left(\\frac{\\frac{a}{b}}{\\frac{c}{d}}\\right)^2",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Дроби в индексах и степенях",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-script-fraction",
        "title": "Дроби в индексах и степенях",
        "latex": "x_{\\frac{a}{b}}^{\\frac{c+d}{e-f}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Смешанные вложенные дроби и корни",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-repeated",
        "title": "Смешанные вложенные дроби и корни",
        "latex": "\\frac{\\sqrt{1+\\frac{x^2}{1+x^2}}}{\\sqrt{1-\\frac{y^2}{1+y^2}}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Составное выражение для стресс-теста",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-compound",
        "title": "Составное выражение для стресс-теста",
        "latex": "F_{\\alpha\\beta}^{\\mu\\nu}=\\frac{\\sum_{k=1}^{n}\\frac{x_k^2}{1+\\sqrt{1+x_k^2}}}{\\sqrt{\\frac{1}{n}\\sum_{j=1}^{n}(y_j-\\mu)^2}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      }
    ]
  }
}
```

## Размер и выравнивание

Изменяйте размер шрифта и горизонтальное выравнивание. Обе формулы используют одно состояние; размеры должны перестраиваться без обрезки.

```diagram
{
  "title": "Размер и выравнивание",
  "width": 620,
  "controls": [
    {
      "kind": "slider",
      "id": "size",
      "label": "Размер шрифта",
      "min": 10,
      "max": 32,
      "default": 24
    },
    {
      "kind": "select",
      "id": "alignment",
      "label": "Выравнивание",
      "default": "center",
      "options": [
        {
          "value": "start",
          "label": "Слева"
        },
        {
          "value": "center",
          "label": "По центру"
        },
        {
          "value": "end",
          "label": "Справа"
        }
      ]
    }
  ],
  "body": {
    "kind": "column",
    "gap": 10,
    "children": [
      {
        "kind": "math",
        "id": "math-size",
        "latex": "T=\\frac{2\\pi}{\\sqrt{\\frac{g}{L}}}",
        "width": 500,
        "style": {
          "fontSize": {
            "$var": "size"
          },
          "textAlign": {
            "$var": "alignment"
          },
          "padding": 10
        }
      },
      {
        "kind": "math",
        "id": "math-size-2",
        "latex": "\\sum_{i=1}^{n}\\frac{a_i^2}{b_i^2}",
        "width": 500,
        "style": {
          "fontSize": {
            "$var": "size"
          },
          "textAlign": {
            "$var": "alignment"
          },
          "padding": 10
        }
      }
    ]
  }
}
```

## Живой тест LaTeX

Вставьте любую формулу в поле ввода. Здесь используется настоящий runtime, Monaco не требуется. Некорректный синтаксис показывает диагностику и сохраняет последний корректный SVG; экспорт недоступен до исправления. Поле ввода ограничено 256 символами (сам элемент math принимает до 512).

```diagram
{
  "title": "Живой тест LaTeX",
  "width": 620,
  "controls": [
    {
      "kind": "text",
      "id": "latex",
      "label": "Исходник LaTeX",
      "maxLength": 256,
      "default": "u_d=\\sqrt{u_A^2+u_B^2}"
    },
    {
      "kind": "slider",
      "id": "size",
      "label": "Размер шрифта",
      "min": 10,
      "max": 32,
      "default": 24
    }
  ],
  "actions": [
    {
      "id": "reset",
      "label": "Сбросить",
      "updates": [
        {
          "target": "latex",
          "op": "reset"
        },
        {
          "target": "size",
          "op": "reset"
        }
      ]
    }
  ],
  "body": {
    "kind": "math",
    "id": "math-live",
    "latex": {
      "$var": "latex"
    },
    "style": {
      "fontSize": {
        "$var": "size"
      },
      "padding": 12
    }
  }
}
```

## Неподдерживаемый TeX: негативные тесты

Эти корректные LaTeX-выражения пока не поддерживаются текущим ограниченным рендерером. Скопируйте любое в поле живого теста выше, чтобы проверить понятную ошибку вместо сломанной схемы. Они намеренно не оформлены как исполняемые diagram-блоки, чтобы не ломать сборку документации.

**Матрица**

```latex
\begin{pmatrix}a&b\\c&d\end{pmatrix}
```

**Выровненные уравнения**

```latex
\begin{aligned}x+y&=3\\x-y&=1\end{aligned}
```

**Кусочная функция**

```latex
f(x)=\begin{cases}x^2&x\geq0\\-x&x<0\end{cases}
```

**Корень произвольной степени**

```latex
\sqrt[3]{x}
```

**Пределы**

```latex
\lim_{x\to0}\frac{\sin(x)}{x}=1
```

**Векторное обозначение**

```latex
\vec{F}=m\vec{a}
```

**Биномиальный коэффициент**

```latex
\binom{n}{k}=\frac{n!}{k!(n-k)!}
```

**Двойные штрихи**

```latex
\mathbb{R}
```

## Чек-лист визуальной проверки

- Дробная черта должна покрывать числитель и знаменатель, не касаясь их.
- Крюк и черта корня должны соединяться; черта покрывает всё подкоренное выражение.
- Вложенные индексы не должны пересекаться с основанием и друг с другом.
- Между операторами нужны читаемые интервалы; длинные выражения должны помещаться в SVG.
- Сравните SVG-экспорт в светлой и тёмной темах, размеры шрифта 10 и 32, узкое и широкое окно браузера.
- Неподдерживаемые команды должны выдавать диагностику, а не исчезать без предупреждения.
