# 3.22 Mathematical formula gallery

A visual test corpus for the actual Visuals `math` element, not screenshots or a separate LaTeX renderer. The examples below range from arithmetic to nested fractions, differential equations and tensor indices. Use the figure menu to inspect the original source, export SVG in both themes, or open a figure in Playground. Switch the site theme and resize the browser to inspect the same formulas under different conditions.

A rendered formula is not proof of correct mathematical typography. In particular, the current bounded TeX subset places limits beside large operators and does not scale `\\left`/`\\right` delimiters to tall content. The last groups intentionally expose these limitations.

## Arithmetic and elementary algebra

```diagram
{
  "title": "Arithmetic and elementary algebra",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Addition",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-sum",
        "title": "Addition",
        "latex": "2+3=5",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Operator precedence",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-precedence",
        "title": "Operator precedence",
        "latex": "(a+b)\\times(c-d)=ac-ad+bc-bd",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Pythagorean theorem",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-pythagoras",
        "title": "Pythagorean theorem",
        "latex": "a^2+b^2=c^2",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Euler identity",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-euler",
        "title": "Euler identity",
        "latex": "e^{i\\pi}+1=0",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Inequalities and signs",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-inequality",
        "title": "Inequalities and signs",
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

## Indices, powers and Greek letters

```diagram
{
  "title": "Indices, powers and Greek letters",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Paired scripts",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-indexed",
        "title": "Paired scripts",
        "latex": "x_i^2+y_j^2=r^2",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Nested powers",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-exponent",
        "title": "Nested powers",
        "latex": "a^{b^{c^d}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Nested subscripts",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-subscript",
        "title": "Nested subscripts",
        "latex": "x_{i_{j_k}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Greek alphabet",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-greek",
        "title": "Greek alphabet",
        "latex": "\\alpha+\\beta+\\gamma+\\delta+\\epsilon+\\theta+\\lambda+\\mu+\\pi+\\rho+\\sigma+\\tau+\\phi+\\omega",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Tensor indices",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-tensor",
        "title": "Tensor indices",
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

## Fractions and continued fractions

```diagram
{
  "title": "Fractions and continued fractions",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Simple fraction",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-fraction",
        "title": "Simple fraction",
        "latex": "\\frac{1}{2}+\\frac{1}{3}=\\frac{5}{6}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Rational function",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-rational",
        "title": "Rational function",
        "latex": "f(x)=\\frac{x^3-2x+1}{x^2+1}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Difference quotient",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-difference",
        "title": "Difference quotient",
        "latex": "\\frac{f(x+h)-f(x)}{h}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Nested numerator and denominator",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-nested",
        "title": "Nested numerator and denominator",
        "latex": "\\frac{\\frac{a+b}{c-d}}{\\frac{e+f}{g-h}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Continued fraction",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-continued",
        "title": "Continued fraction",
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

## Radicals and combinations

```diagram
{
  "title": "Radicals and combinations",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Square root",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-root",
        "title": "Square root",
        "latex": "\\sqrt{a^2+b^2}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Quadratic formula",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-quadratic",
        "title": "Quadratic formula",
        "latex": "x=\\frac{-b\\pm\\sqrt{b^2-4ac}}{2a}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Pendulum period",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-pendulum",
        "title": "Pendulum period",
        "latex": "T\\approx 2\\pi\\sqrt{\\frac{L}{g}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Combined uncertainty",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-measurement",
        "title": "Combined uncertainty",
        "latex": "u_d=\\sqrt{u_A^2+u_B^2}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Nested radicals",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-nested-root",
        "title": "Nested radicals",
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

## Calculus and infinite series

```diagram
{
  "title": "Calculus and infinite series",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Derivative",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-derivative",
        "title": "Derivative",
        "latex": "\\frac{d}{dx}\\sin(x)=\\cos(x)",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Second partial derivative",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-partial",
        "title": "Second partial derivative",
        "latex": "\\frac{\\partial^2 u}{\\partial t^2}=c^2\\frac{\\partial^2 u}{\\partial x^2}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Definite integral",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-integral",
        "title": "Definite integral",
        "latex": "\\int_0^1 x^2\\,dx=\\frac{1}{3}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Geometric series",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-series",
        "title": "Geometric series",
        "latex": "\\sum_{n=0}^{\\infty}r^n=\\frac{1}{1-r},\\;|r|<1",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Finite product",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-product",
        "title": "Finite product",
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

## Physics and probability

```diagram
{
  "title": "Physics and probability",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Mass–energy equivalence",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-energy",
        "title": "Mass–energy equivalence",
        "latex": "E=mc^2",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Gravitation",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-gravity",
        "title": "Gravitation",
        "latex": "F=G\\frac{m_1m_2}{r^2}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Lorentz factor",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-lorentz",
        "title": "Lorentz factor",
        "latex": "\\gamma=\\frac{1}{\\sqrt{1-\\frac{v^2}{c^2}}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Gaussian density",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-gaussian",
        "title": "Gaussian density",
        "latex": "p(x)=\\frac{1}{\\sigma\\sqrt{2\\pi}}\\exp\\left(-\\frac{(x-\\mu)^2}{2\\sigma^2}\\right)",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Wave equation",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-wave",
        "title": "Wave equation",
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

## Advanced equations

```diagram
{
  "title": "Advanced equations",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Fourier coefficients",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-fourier",
        "title": "Fourier coefficients",
        "latex": "c_n=\\frac{1}{2\\pi}\\int_{-\\pi}^{\\pi}f(x)e^{-inx}\\,dx",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Heat equation in three dimensions",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-heat",
        "title": "Heat equation in three dimensions",
        "latex": "\\frac{\\partial u}{\\partial t}=\\alpha\\left(\\frac{\\partial^2 u}{\\partial x^2}+\\frac{\\partial^2 u}{\\partial y^2}+\\frac{\\partial^2 u}{\\partial z^2}\\right)",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Einstein field equation",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-einstein",
        "title": "Einstein field equation",
        "latex": "R_{\\mu\\nu}-\\frac{1}{2}Rg_{\\mu\\nu}+\\Lambda g_{\\mu\\nu}=\\frac{8\\pi G}{c^4}T_{\\mu\\nu}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Time-dependent Schrödinger equation",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-schrodinger",
        "title": "Time-dependent Schrödinger equation",
        "latex": "iℏ\\frac{\\partial\\psi}{\\partial t}=-\\frac{ℏ^2}{2m}\\nabla^2\\psi+V\\psi",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Iterated integral",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-double-integral",
        "title": "Iterated integral",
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

## Typography stress cases

```diagram
{
  "title": "Typography stress cases",
  "width": 620,
  "body": {
    "kind": "column",
    "gap": 12,
    "children": [
      {
        "kind": "text",
        "text": "Tall fractions inside radicals",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-tall",
        "title": "Tall fractions inside radicals",
        "latex": "\\sqrt{\\frac{1+\\frac{a^2}{b^2}}{1+\\frac{c^2}{d^2}}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Delimiters around tall content",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-delimiters",
        "title": "Delimiters around tall content",
        "latex": "\\left(\\frac{\\frac{a}{b}}{\\frac{c}{d}}\\right)^2",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Fractions in indices and powers",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-script-fraction",
        "title": "Fractions in indices and powers",
        "latex": "x_{\\frac{a}{b}}^{\\frac{c+d}{e-f}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Mixed nested fractions and roots",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-repeated",
        "title": "Mixed nested fractions and roots",
        "latex": "\\frac{\\sqrt{1+\\frac{x^2}{1+x^2}}}{\\sqrt{1-\\frac{y^2}{1+y^2}}}",
        "style": {
          "fontSize": 24,
          "padding": 6
        }
      },
      {
        "kind": "text",
        "text": "Compound layout stress expression",
        "style": {
          "fontSize": 12,
          "padding": 0
        }
      },
      {
        "kind": "math",
        "id": "math-compound",
        "title": "Compound layout stress expression",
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

## Font size and alignment

Change font size and horizontal alignment. Both formulas use the same state; the measured layout should adapt without clipping.

```diagram
{
  "title": "Font size and alignment",
  "width": 620,
  "controls": [
    {
      "kind": "slider",
      "id": "size",
      "label": "Font size",
      "min": 10,
      "max": 32,
      "default": 24
    },
    {
      "kind": "select",
      "id": "alignment",
      "label": "Alignment",
      "default": "center",
      "options": [
        {
          "value": "start",
          "label": "Left"
        },
        {
          "value": "center",
          "label": "Center"
        },
        {
          "value": "end",
          "label": "Right"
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

## Live LaTeX test

Paste any formula into the input. This uses the real runtime and does not require Monaco. Invalid syntax shows a diagnostic and retains the last valid SVG; exports are disabled until the input is valid again. The input is limited to 256 characters (the math element itself accepts up to 512).

```diagram
{
  "title": "Live LaTeX test",
  "width": 620,
  "controls": [
    {
      "kind": "text",
      "id": "latex",
      "label": "LaTeX source",
      "maxLength": 256,
      "default": "u_d=\\sqrt{u_A^2+u_B^2}"
    },
    {
      "kind": "slider",
      "id": "size",
      "label": "Font size",
      "min": 10,
      "max": 32,
      "default": 24
    }
  ],
  "actions": [
    {
      "id": "reset",
      "label": "Reset",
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

## Unsupported TeX: negative test cases

These valid LaTeX expressions are not yet supported by the current bounded renderer. Copy one into the live input above to verify a clear error instead of broken output. They are deliberately not executable diagram fences so they cannot break the documentation build.

**Matrix**

```latex
\begin{pmatrix}a&b\\c&d\end{pmatrix}
```

**Aligned equations**

```latex
\begin{aligned}x+y&=3\\x-y&=1\end{aligned}
```

**Piecewise function**

```latex
f(x)=\begin{cases}x^2&x\geq0\\-x&x<0\end{cases}
```

**Indexed root**

```latex
\sqrt[3]{x}
```

**Limits**

```latex
\lim_{x\to0}\frac{\sin(x)}{x}=1
```

**Vector accent**

```latex
\vec{F}=m\vec{a}
```

**Binomial coefficient**

```latex
\binom{n}{k}=\frac{n!}{k!(n-k)!}
```

**Blackboard bold**

```latex
\mathbb{R}
```

## Visual acceptance checklist

- Fraction bars must cover the numerator and denominator without touching them.
- Radical hooks and overbars must connect; the bar must cover the whole radicand.
- Nested scripts must not overlap the base or each other.
- Adjacent operators need readable spacing; long expressions must remain inside their SVG viewport.
- Compare light and dark SVG exports, font sizes 10 and 32, and narrow and wide browser windows.
- Unsupported commands must produce diagnostics rather than disappear silently.
