# 4. Data types

## 4.1. Values and validation

CVIS describes data for the Visuals engine. Its values are numbers, strings, booleans, arrays and objects. It does not currently have user-defined nominal types, classes, pointers, nullable values or a static type checker. A declaration using val binds a computed expression; its result is validated when used. Control declarations additionally constrain their stored state.

The authored model may contain expressions rather than final values. A numeric field can, for example, refer to a slider. A successful initial render does not guarantee every future state satisfies every property contract.

## 4.2. Numbers

Numbers use the engine's JavaScript numeric representation, not separate signed and unsigned machine integer types. Decimal integer and fractional literals are accepted. Negative literals are expressed with unary minus. Numeric operations require finite values within the magnitude of Number.MAX_SAFE_INTEGER (9,007,199,254,740,991). Floating-point calculations can incur rounding error.

```cvis
diagram "Numbers"
{
    val radius = 2.5;
    val circleArea = 3.14159 * radius * radius;
    metric "Area"
    {
        code = formatNumber(circleArea, 2);
    }
}
```

The displayed area is 19.63. Formatting returns text; it does not change the underlying number. Integer-only contracts, such as array indices and bitwise widths, reject fractions. Bitwise functions use an explicit unsigned width between 1 and 32 bits.

## 4.3. Strings and booleans

Strings represent text, including Unicode. Use double quotes. concat combines scalar values into a string without an implicit separator. length on strings counts UTF-16 code units, not grapheme clusters. Indexing currently applies to arrays, not strings.

Booleans are true and false. They are distinct from numbers and strings. Logical conditions require boolean results; a nonzero number is not implicitly true. Scalar equality does not coerce types.

```cvis
diagram "Status"
{
    toggle enabled = true;
    node
    {
        title = enabled ? "Active" : "Inactive";
        text = concat("Enabled: ", enabled);
    }
}
```

## 4.4. Arrays

Arrays are ordered collections with zero-based integer indexing. Computed arrays may contain heterogeneous data and nested arrays or objects. map creates a new array; slice selects a half-open range. Neither mutates its source. A map input is limited to 128 items. Other model limits may be smaller.

Mutable list controls are different from computed arrays: a list declares a single scalar item type, has bounded capacity and accepts changes through actions. Lists of objects are not yet supported as mutable controls.

## 4.5. Objects

Objects consist of named fields. Each field is assigned an expression and terminated by a semicolon. Objects may contain nested data. Duplicate fields and reserved names constructor, prototype and __proto__ are rejected.

```cvis
diagram "Record"
{
    slider count = 2 in 0..10;

    val record = {
        id = "counter";
        payload = { value = count; };
    };

    node
    {
        id = record.id;
        title = formatNumber(record.payload.value);
    }
}
```

Dot notation reads an own data field. It can be chained with other field accesses or array indexing. Reading a missing field or a field of a non-object is an error. Arrays and strings are not treated as objects for this operation. Inherited properties, accessors and methods cannot be accessed through it. It is a read-only operation, not an assignment target.

## 4.6. Records and visual identity

```cvis
diagram "Records"
{
    val records = [
        { id = "first"; label = "Alpha"; },
        { id = "second"; label = "Beta"; }
    ];

    row
    {
        children = records.map(record => {
            kind = "node";
            id = record.id;
            title = record.label;
        });
    }
}
```

An ID identifies an element across renders; a position identifies where it appears in an array. Explicit unique record IDs are useful when computing reordered arrays. They do not automatically create persistent identities for arbitrary mutable scalar lists or resolve duplicate IDs. The renderer validates final element identifiers.

## 4.7. Type errors and limitations

There is no implicit numeric/string conversion for arithmetic, ordering or boolean conditions. Use concat or formatNumber for presentation. Object equality and general object mutation are not supported. The compiler checks syntax and name resolution, and the engine checks operation arguments, control values and visual properties. Invalid data in a lazy branch may remain unevaluated until that branch is selected.

[Previous chapter](03-expressions.md) · [Contents](README.md)
