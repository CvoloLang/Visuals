# 6. Collections

## 6.1. Computed arrays and mutable lists

Arrays are ordered values. A val declaration binds an expression and does not create mutable storage. Arrays can contain numbers, strings, booleans, records and nested arrays. A list control instead stores a mutable sequence of one scalar type. Its capacity is explicit or defaults to 32; the maximum is 128. Object-valued mutable lists are not implemented.

```cvis
diagram "Collection"
{
    list values: number = [10, 20] capacity 8;

    metric "Count"
    {
        code = formatNumber(length(values));
    }
}
```

The state starts with two elements. Actions may replace, append, remove or reset the list. All operations are validated against its type and capacity.

## 6.2. Access and ranges

Indices start at zero. Both values[0] and at(values, 0) read the first item. An empty array has no valid index. Guard accesses with a lazy conditional when a collection may be empty. slice(values, start, end) returns a new array with the half-open interval [start, end). Both bounds must be integers within the array length, with start <= end. Equal bounds produce an empty array.

length returns the number of array entries; sum requires numeric entries and returns zero for an empty array. These functions do not mutate data.

## 6.3. Projection

map evaluates an expression for each entry and returns the results in source order. The optional second parameter is the source index. Use distinct names for nested lambdas; local parameters cannot shadow controls or active outer lambda parameters.

```cvis
diagram "Projection"
{
    val values = [10, 20, 30];

    row
    {
        children = values.map((item, position) => {
            kind = "node";
            title = concat(position, ": ", item * 2);
        });
    }
}
```

## 6.4. Filtering

filter evaluates a boolean predicate for each source entry. Entries for which it returns true are retained unchanged and in their original order. The predicate index is the index in the input array, not the output. Nonboolean predicates fail; an empty input returns an empty array without evaluating the predicate. The same local scope and expansion limits apply as for map.

```cvis
diagram "Selection"
{
    slider minimum = 2 in 0..4;
    val selected = [1, 2, 3].filter(item => item >= minimum);

    metric "Selected"
    {
        code = formatNumber(length(selected));
    }
}
```

Transformations can be chained, including filter followed by map. Each stage receives the preceding stage's result.

## 6.5. Permutations

reverse(values) returns a reversed copy. swap(values, first, second) returns a copy with two positions exchanged. Both require arrays of at most 128 entries. Swap indices must be valid integers; swapping a position with itself is allowed. Neither operation changes its input.

To persist a permutation in a scalar list, assign the result in an action. For example:

```cvis
diagram "Reverse list"
{
    list values: number = [1, 2, 3];

    action flipOrder "Reverse"
    {
        values = reverse(values);
    }

    metric "First"
    {
        code = formatNumber(length(values) > 0 ? values[0] : 0);
    }
}
```

## 6.6. Identity and dynamic diagrams

Array indices identify positions; they do not identify objects. Use explicit record IDs when projecting records into visual nodes. Filtering, reversing and swapping retain the records and their IDs. A duplicate ID in the resulting diagram is invalid. A repeated scalar value is not a unique ID, and assigning an ID from an index does not preserve item identity across reordering.

See [filter-and-reorder.cvis](../../examples/filter-and-reorder.cvis) for a complete interactive example. It also handles an empty selection by rendering a placeholder. The availability of specific motion transitions depends on the Visuals runtime; keeping IDs stable is necessary for matching elements, not a guarantee of a particular animation.

## 6.7. Limits and diagnostics

map, filter, reverse and swap accept at most 128 source entries. Nested expressions consume the shared depth and expansion budget. Rendering has independent limits, and not every container accepts an empty child list. Use a conditional placeholder where necessary. A filter with a false predicate does not hide validation errors in that predicate, but its own short-circuited branches retain normal lazy semantics.

The current implementation has no general user-defined iterator, comparator-based sorting, mutable object list or automatic persistent identity allocation. These are not implied by the syntax of other languages.

[Previous chapter](05-state.md) · [Contents](README.md)
