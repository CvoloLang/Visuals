# 10. Components

## 10.1. Reusable declarations

A component describes a reusable visual subtree. Declare it with component and instantiate it with use. The declaration does not render anything by itself. Each instance expands its own subtree and binds the supplied expressions to the parameters.

```cvis
diagram "Reusable pipeline"
{
    slider count = 10 in 0..20;

    component Pipeline(value)
    {
        row
        {
            node input "Input"
            {
                code = formatNumber(value);
            }

            node output "Output"
            {
                code = formatNumber(value * 2);
            }

            input.right -> output.left;
        }
    }

    column
    {
        use Pipeline first(count);
        use Pipeline second(count + 5);
    }
}
```

The two pipelines share a definition but have separate visual identities. Their values depend on the same slider. Components do not allocate independent mutable control state; controls belong to the diagram.

## 10.2. Parameters

Parameters are untyped expression bindings. Arguments may be positional or named, but the two forms cannot be mixed in one instance. Named arguments use `parameter: expression` and may appear in any order. Every parameter must be supplied exactly once; unknown, repeated or missing names are rejected. Duplicate parameter names are rejected. Arguments are compiled in the caller's scope before substitution into the component body. They remain authored expressions, so changes in controls propagate to the expanded elements. A component parameter may shadow a diagram-level computed value or control. A collection lambda introduces its own local parameters subject to the collection scope restrictions.

```cvis
diagram "Named arguments"
{
    component Card(value, factor)
    {
        node
        {
            code = formatNumber(value * factor);
        }
    }

    use Card result(factor: 3, value: 4);
}
```

## 10.3. Local visual names

The component root must be anonymous: its ID is supplied by the instance declaration. Named descendants and nested instances share one local visual namespace within a component. Names must be unique in that namespace, regardless of their containing layout. The compiler qualifies them with the instance ID. In the example, the four nodes become first.input, first.output, second.input and second.output. These qualified identifiers are model identities, not expression variables. Anonymous descendants remain permitted.

An explicit id property on an ordinary element within a component is forbidden. Dynamic children computed as objects must still obey the final model's global uniqueness requirements; their IDs are not automatically qualified by this static declaration mechanism.

## 10.4. Internal connections

An internal connection refers to a named descendant or nested instance in the same component, using its local name and one of the four supported sides. Forward references are allowed. The compiler resolves both endpoints into qualified model identifiers, preserving each instance's independent connections. Connection properties can use component arguments. References to names outside the component or to undeclared local names are rejected even when the component is unused.

Qualified endpoint paths traverse nested component instances, for example `first.output.right -> second.input.left;`. Each intermediate segment names an instance, not an ordinary layout element. The last segment identifies the target. Paths inside a component are relative to that component; diagram-level paths are relative to the diagram.

## 10.5. Composition

Components may instantiate other components. For example:

```cvis
diagram "Composition"
{
    component Value(amount)
    {
        metric
        {
            code = formatNumber(amount);
        }
    }

    component Pair(amount)
    {
        row
        {
            use Value first(amount);
            use Value second(amount * 2);
        }
    }

    use Pair result(10);
}
```

Nested IDs are qualified recursively. Component references can precede their declarations. Direct and indirect recursion are rejected, including unused declarations. Expansion is bounded to 60 declared elements; the renderer independently validates materialized elements and nesting.

## 10.6. Layout and contracts

A component inherits its placement context. A root intended for a canvas must supply valid coordinates; ordinary layout roots must not supply x and y. A root kind that forbids an ID cannot be instantiated through the current use form. Styles and expressions continue to use the existing model contracts. Component expansion is not a mechanism for bypassing validation.

## 10.7. Current limitations

There are no default component arguments, component-local mutable controls, generic type parameters, or recursive component execution. Component-specific editor navigation is not yet complete. Static local visual IDs do not automatically scope arbitrary strings in object expressions.

[Example](../../examples/reusable-pipeline.cvis) · [Previous chapter](09-geometry.md) · [Contents](README.md)
