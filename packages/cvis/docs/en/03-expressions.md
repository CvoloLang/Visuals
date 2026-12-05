# 3. Expressions

## 3.1. Evaluation model

An expression describes a value. The compiler lowers it into the authored Visuals model rather than executing arbitrary source code. The renderer evaluates that model against the current state. Expressions are pure: changing a control or invoking an action is separate from computing a value.

```cvis
diagram "Distance"
{
    slider speed = 4 in 0..20;
    slider duration = 3 in 0..10;
    val distance = speed * duration;

    metric "Distance"
    {
        code = formatNumber(distance, 2);
    }
}
```

The initial result is 12.00. Changing speed to 5 produces 15.00. A named value is not a snapshot of the initial state. References are resolved in the diagram and evaluation uses the current state. Cyclic data references are rejected when evaluated.

## 3.2. Operators and precedence

From strongest to weakest binding:

| Level | Operators | Association |
| --- | --- | --- |
| Postfix | indexing, field access, map | Left to right |
| Unary | -, ! | Right to left |
| Multiplicative | *, /, % | Left to right |
| Additive | +, - | Left to right |
| Comparison | <, <=, >, >= | Left to right |
| Equality | ==, != | Left to right |
| Logical AND | && | Left to right |
| Logical OR | \|\| | Left to right |
| Conditional | condition ? yes : no | Right-nested |

Parentheses override precedence. Arithmetic and ordering require numbers. Equality compares scalar values without coercion; different scalar types are not equal. Logical operations require booleans. Addition is numeric; use concat for text. Division by zero and non-finite or out-of-range numeric results are errors. The remainder operator follows the engine's signed numeric remainder semantics, not mathematical modulo.

## 3.3. Conditional evaluation

```cvis
diagram "Safe division"
{
    slider divisor = 0 in 0..10;
    val result = divisor != 0 ? 100 / divisor : 0;

    metric "Result"
    {
        code = formatNumber(result);
    }
}
```

Only the selected conditional branch is evaluated. Logical AND and OR also short-circuit. The condition must evaluate to a boolean. An invalid expression in an unselected branch need not produce a runtime error, but its syntax and referenced names must still be accepted by the compiler. Finite control variants are checked during compilation; arbitrary future continuous or collection states are not exhaustively proved valid.

## 3.4. Arrays and indexing

Use brackets for zero-based access. Indexing lowers to the same bounded operation as at. The index must be an integer within the array; negative indices and out-of-bounds indices are errors. Indexing may be chained for nested arrays. Indexing is not assignment to an array slot. Use dot notation for read-only access to named object fields; see [Data types](04-data-types.md).

```cvis
diagram "Index"
{
    val samplesMatrix = [[10, 20], [30, 40]];
    metric "Element"
    {
        code = formatNumber(samplesMatrix[1][0]);
    }
}
```

The result is 30.

## 3.5. Collection transformations and scope

map produces a new array by evaluating its body for every input item. It does not mutate the source. The optional second parameter is the zero-based index. The item and index are local to the body, not the source expression. An input array may contain at most 128 items.

```cvis
diagram "Scaled values"
{
    list values: number = [10, 20, 30];
    slider factor = 2 in 1..5;

    component Scaled(items, multiplier)
    {
        row
        {
            children = items.map((item, position) => {
                kind = "node";
                title = concat(position, ": ", item * multiplier);
            });
        }
    }

    use Scaled result(values, factor);
}
```

At the initial state the labels are 0: 20, 1: 40 and 2: 60. Component arguments remain expressions, so changes to factor and values propagate to the result. A local map parameter may shadow a component parameter or computed name. It cannot duplicate the other map parameter, shadow a control, or shadow an enclosing active map parameter. The compiler checks these conflicts even if the source array is empty. Component arguments are substituted before runtime evaluation; the restriction on control shadowing prevents accidental capture of their state references.

## 3.6. Built-in functions

Functions represent bounded engine operations. For example, sum adds numeric array items; length returns the length of an array or string; slice copies a half-open range; linspace produces 2–64 evenly spaced samples; sin and cos use radians. User-defined functions and arbitrary host calls are not supported.

formatNumber(value) rounds the displayed number to two decimal places without mandatory trailing zeros. formatNumber(value, digits) uses fixed decimal precision from 0 to 6, specified as a literal integer or substituted literal argument. concat joins scalar values as text without a separator.

Bitwise functions take an explicit width of 1–32 bits: bitAnd, bitOr, bitXor, bitNot, shiftLeft and shiftRight. Their operands must be unsigned integers fitting that width. Left shifts discard overflowing bits; shifting by the entire width yields zero. There is no implicit signed bitwise conversion.

## 3.7. Limits and diagnostics

Expression evaluation is bounded by the engine's depth and expansion budget (40 levels and 16,000 visited values per evaluation context). Large nested transformations can therefore fail even if each individual map has a valid length. The final diagram has its own layout and source limits.

Errors can originate from parsing, name resolution or runtime evaluation. The current compiler reports source positions for many syntax and semantic failures, while engine errors describe the violated model contract. Use conditional expressions and action conditions to keep all reachable states valid.

[Previous chapter](02-fundamentals.md) · [Contents](README.md)
