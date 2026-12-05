# 7. Actions

## 7.1. State transitions

An action describes a named, bounded state transition. It does not run when declared. The reader invokes it through the toolbar or an interactive visual element, or a host invokes it through the public Visuals API. Expressions themselves remain read-only.

```cvis
diagram "Counter"
{
    slider count = 5 in 0..10;

    action increase "Increase" when count < 10
    {
        count += 1;
    }

    metric "Count"
    {
        code = formatNumber(count);
    }
}
```

The action identifier is increase; its user-facing label is Increase. The initial count is 5. Invoking the action once changes it to 6.

## 7.2. Conditions

The optional when clause must evaluate to a boolean. It is evaluated against the state before an action starts. If false, invocation is rejected. Omitting the clause makes the action available independently of a condition, but its updates must still satisfy their control contracts.

A condition is not a proof that every update is valid. For example, count > 0 is insufficient before subtracting 2. Use count >= 2 instead. Conditions on control visibility and availability are separate from action conditions.

## 7.3. Updates

| Form | Meaning |
| --- | --- |
| count = 3; | Replace a control value |
| count += 2; | Add a number |
| count -= 2; | Subtract a number |
| toggle enabled; | Invert a boolean |
| append values(10); | Append to a list |
| remove values(0); | Remove a list item at an index |
| remove values; | Remove the last item |
| reset count; | Restore the declared default |

Targets must be declared controls, not val declarations or component parameters. Assignment and reset are available for generic action targets; arithmetic requires a numeric control, toggle requires a boolean control, and append/remove require lists. Subtraction is compiled into an increment with a negated operand, preserving the existing model contract. List indices are zero-based and removal from an empty list fails.

## 7.4. Transactional execution

Updates execute in declaration order and later expressions observe earlier updates. Each intermediate state is validated. If any update fails, the original state remains unchanged; no partially applied update is returned.

```cvis
diagram "Transaction"
{
    slider count = 5 in 0..10;
    list values: number = [1] capacity 2;

    action change "Change" when count >= 2 && length(values) < 2
    {
        count -= 2;
        append values(count);
    }

    metric "Count"
    {
        code = formatNumber(count);
    }
}
```

The first invocation changes count to 3 and values to [1, 3]. The second invocation is disabled because the list is full. If the condition were absent, a failed append would reject the entire transaction, including the subtraction.

## 7.5. Visual action triggers

A keyed node or shape without inspection can reference an action by its string identifier using the action property. The optional hidden modifier removes an action from the toolbar; it does not disable invocation or hide the visual element. The when condition still applies.

```cvis
diagram "Button"
{
    slider count = 5 in 0..10;

    action decrease "Decrease" hidden when count > 0
    {
        count -= 1;
    }

    node minus "Minus"
    {
        action = "decrease";
        code = formatNumber(count);
    }
}
```

See [counter-buttons.cvis](../../examples/counter-buttons.cvis) for a complete example with two visual triggers and a toolbar reset.

## 7.6. Limits and errors

At most 12 actions may be declared, each with 1–8 updates. Action names are unique within the action namespace. The model validates target kinds and required operands. Complex editor controls (array, matrix, bits, blocks, fields) are not generic action targets yet.

The action system does not provide loops, recursion, arbitrary code execution or external side effects. Runtime validation is still required for states not exhaustively checked by the compiler. SVG export is static; interactive invocation requires the Visuals runtime.

[Previous chapter](06-collections.md) · [Contents](README.md)
