# 14. Built-in functions

## 14.1. Evaluation contract

Built-in functions are pure, bounded operations on model data. They do not mutate inputs or perform I/O. Arguments are evaluated before the function; lazy conditional and logical expressions are separate language constructs. Numeric operands must be finite numbers within the safe magnitude of JavaScript's Number.MAX_SAFE_INTEGER. No implicit conversion from strings or booleans occurs. Floating-point results may be approximate.

## 14.2. Mathematics

| Function | Result |
| --- | --- |
| abs(x) | Absolute value |
| min(a, b), max(a, b) | Smaller or larger number |
| pow(a, b) | Power; result must be finite |
| sqrt(x) | Square root of a nonnegative value |
| sin(x), cos(x) | Trigonometric value; angle in radians |
| hypot(x, y) | Euclidean vector length |
| floor(x) | Integer toward negative infinity |
| ceil(x) | Integer toward positive infinity |
| round(x) | Nearest integer; ties toward positive infinity |
| trunc(x) | Integer toward zero |

For example, floor(-1.2) is -2, ceil(-1.2) is -1, and round(-1.5) is -1. These are numeric results rather than formatted text. Invalid domains or unsafe results are errors.

## 14.3. Bounds and interpolation

clamp(value, min, max) restricts a value to an inclusive interval. Bounds must be ordered; equal bounds are allowed. lerp(start, end, fraction) interpolates between endpoints with a fraction in [0, 1]. Endpoints may be increasing, decreasing or equal. Fractions outside this interval are rejected, not silently clamped.

```cvis
diagram "Interpolation"
{
    slider progress = 50 in 0..100 rate 25;
    val fraction = progress / 100;
    val position = lerp(10, 210, fraction);

    column
    {
        metric "Position"
        {
            code = formatNumber(position, 1);
        }

        canvas(width: 270, height: 80)
        {
            circle marker(x: position, y: 20, width: 40);
        }
    }
}
```

This example separates the normalized progress value from the actual geometry. A continuous slider can drive it without a custom scheduler.

## 14.4. Sequences

range(start, end) creates consecutive integers from start inclusive to end exclusive. Both arguments must be safe integers, end must not be smaller than start, and the result may contain at most 128 items. Equal endpoints produce an empty array.

linspace(start, end, count) creates 2–64 evenly spaced numeric samples including both endpoints. It requires strictly increasing bounds. Use range for indices and linspace for sampled continuous functions.

## 14.5. Collections

| Function | Contract |
| --- | --- |
| length(value) | Array length or UTF-16 string length |
| at(values, index) | Zero-based array access |
| slice(values, start, end) | Half-open subarray |
| sum(values) | Numeric sum; empty array returns zero |
| mean(values) | Arithmetic mean of 1–128 numbers |
| sort(values) | Ascending numeric copy, at most 128 items |
| reverse(values) | Reversed copy, at most 128 items |
| swap(values, first, second) | Copy with two positions exchanged, at most 128 items |

sort accepts only numbers, preserves duplicates and does not mutate the source. It is not a comparator-based or record-field sort. mean rejects an empty array. map and filter are postfix collection expressions rather than ordinary function calls; see chapter 6.

## 14.6. Bitwise operations

bitAnd(a, b, width), bitOr(a, b, width), bitXor(a, b, width), bitNot(value, width), shiftLeft(value, count, width) and shiftRight(value, count, width) use explicitly sized unsigned integers. Width is 1–32 and operands must fit. Shift count ranges from zero to width inclusive; shifting by the full width yields zero. Left shifts discard bits beyond the width. Right shifts are logical, not arithmetic.

## 14.7. Text and formatting

concat combines scalar values into a string without inserting separators. formatNumber(value) produces display text rounded to at most two decimal places; formatNumber(value, digits) accepts a literal precision from 0 to 6. Formatting does not change the original numeric value. Objects and arrays are not implicitly serialized by concat.

## 14.8. Mask editor projections

mask(control, projection) reads the current state of a bits or blocks control. The first argument must be a control identifier, not its numeric value; the second must be a string literal.

| Projection | Result |
| --- | --- |
| unsigned, signed | Unsigned value or signed two's complement interpretation |
| binary, hex | Padded text with 0b or 0x prefix |
| used, free, capacity | Byte counts derived from occupancy and block size |
| layout | Visual element describing bits or blocks |

```cvis
diagram "Byte"
{
    control flags: bits { count = 8; default = 182; }
    column
    {
        children = [
            mask(flags, "layout"),
            { kind = "metric"; title = "Signed"; code = formatNumber(mask(flags, "signed")); }
        ];
    }
}
```

The compiler lowers this call to the existing mask expression in the Visuals model; editor state is not copied or recomputed by CVIS.

## 14.9. Number editor projections

numbers(control, projection, rowOffset?, columnOffset?) reads the current array or matrix editor state. The first argument is a control identifier; the second is a string literal.

| Projection | Result |
| --- | --- |
| grid | Visual element of the current numeric grid |
| transpose | Visual element of the transposed grid |
| rows, columns | Grid dimensions |
| length | Total cell count |
| sum | Sum of all cells |

Optional row and column offsets are expressions that override the corresponding visual window offsets. When omitted, the renderer uses the editor's current window, including transposed orientation. Aggregates always use the full grid.

```cvis
diagram "Matrix"
{
    control values: matrix { default = [[1, 2], [3, 4]]; }
    column
    {
        children = [numbers(values, "grid"), numbers(values, "transpose")];
    }
}
```

## 14.10. Field editors and memory layout

fields(control) returns the current field descriptors, with sizes and alignments taken from the declared type catalog. fieldCode(control) returns the current declarations as text. Both require a fields control identifier.

layout(fields, projection) accepts an array of field descriptors, including literal arrays and the result of fields. Each descriptor requires name, size and alignment; id, tone and style are optional. The second argument is a string literal: size, alignment, padding or segments. The last projection includes internal and trailing padding. This is a natural-alignment model, not a compiler ABI guarantee.

```cvis
diagram "Structure"
{
    control members: fields
    {
        types = [{ name = "int"; size = 4; alignment = 4; }];
        default = [{ name = "value"; type = "int"; }];
    }
    val descriptors = fields(members);
    memoryLayout { segments = layout(descriptors, "segments"); }
}
```

## 14.11. Diagnostics

Functions validate arity, argument types, domain constraints and collection bounds. Unknown names are compiler errors. Invalid computed arguments fail when evaluated. Prefer explicit guards for potentially empty arrays or invalid mathematical domains. The language does not yet support user-defined functions, higher-order comparator arguments or an imported standard library.

[Example](../../examples/interpolation.cvis) · [Previous chapter](13-charts.md) · [Contents](README.md)
