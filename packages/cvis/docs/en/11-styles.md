# 11. Styles

## 11.1. Presentation and data

A style describes reusable visual appearance. It does not create an element or change control state. Semantic tones (neutral, owner, read, write, success, error) supply the renderer's default appearance. Explicit style properties refine that appearance. A named style is declared using style followed by its identifier and property block; an element applies it using a colon and the name.

```cvis
diagram "Cards"
{
    style Card
    {
        width = 140;
        radius = 8;
        stroke = "#64748b";
    }

    row
    {
        node "A": Card;
        node "B": Card;
    }
}
```

Names belong to the style namespace, separately from control and data names. Forward references are allowed.

## 11.2. Paint properties

| Property | Accepted values |
| --- | --- |
| color, fill, stroke, textColor | Hex colors, 3, 4, 6 or 8 digits |
| fillOpacity, strokeOpacity | 0–1 |
| strokeWidth | 0–8 |
| radius | 0–80 |
| fontSize | 10–32 |
| valueSize | 10–40 |
| padding | 0–80 |
| dashed | Boolean |
| textAlign | start, center, end |

The actual effect depends on the element kind. Images and other specialized elements may accept only a subset of these properties. Raw CSS, selectors, URLs and arbitrary SVG markup are not style values.

## 11.3. Dimensions and inline overrides

CVIS additionally accepts width and height in named styles as element dimension defaults. The compiler separates them from paint properties when exporting. Explicit dimensions on an element, including named or positional geometry arguments, take precedence. Inline paint is declared with the style property containing an object. Its fields override the corresponding named paint fields; unspecified fields remain inherited.

## 11.4. Inheritance

A derived style names one base after a colon. It receives all base paint and dimension properties, replacing only those it explicitly declares.

```cvis
diagram "Style composition"
{
    toggle selected = false;

    style Card
    {
        width = 140;
        height = 64;
        radius = 8;
        stroke = "#64748b";
        fill = "#94a3b8";
        fillOpacity = 0.12;
    }

    style ActiveCard: Card
    {
        stroke = "#0d9488";
        fill = "#0d9488";
        fillOpacity = selected ? 0.24 : 0.08;
    }

    row
    {
        node "Default": Card;
        node "Active": ActiveCard;
        node "Override": ActiveCard
        {
            style = { radius = 2; };
        }
    }
}
```

ActiveCard inherits dimensions and radius from Card. The third node overrides only its own radius. Inheritance is resolved at compile time; the emitted styles are flattened, while computed expressions remain unevaluated. Multiple inheritance is not supported. Unknown bases and direct or indirect cycles are errors, even when styles are unused. The engine permits at most 64 named styles.

## 11.5. Computed appearance

Style values can reference diagram controls and computed data. The example evaluates fillOpacity from selected. A named style is shared as a definition, not as mutable state. Each materialization evaluates its expressions against current state. Derived styles preserve inherited expressions unless overridden. Component parameters are not in scope inside diagram-level style declarations.

## 11.6. Precedence and validation

For dimensions the order is explicit element property or argument, then the most derived style default, then inherited defaults, then automatic layout. For paint the order is inline fields, derived named fields, inherited named fields, then renderer defaults. Duplicate fields within one declaration are errors; overriding a base field is intentional. Final values must satisfy the renderer's style and element contracts in every reachable state. A successful initial render does not prove every continuous control state valid.

## 11.7. Portability

CVIS exports ordinary named styles and explicit element dimensions to JSON or TOML. No new runtime inheritance mechanism is required. External style libraries may be merged by a host using the Visuals API, but CVIS has no import statement for them yet. Theme-dependent defaults are provided by the renderer; explicit colors should be chosen with both light and dark backgrounds in mind.

[Example](../../examples/style-composition.cvis) · [Previous chapter](10-components.md) · [Contents](README.md)
