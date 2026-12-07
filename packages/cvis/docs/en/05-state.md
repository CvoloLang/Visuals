# 5. State

## 5.1. State and computed data

A diagram is evaluated against a set of named control values. A control defines the allowed values and initial state; val defines a read-only computed expression. Neither declaration is an imperative instruction. State belongs to a diagram instance, and changing one control does not inherently change another. Computed values reflect the current state.

```cvis
diagram "State"
{
    slider count = 2 in 0..10;
    val doubled = count * 2;
    metric "Result"
    {
        code = formatNumber(doubled);
    }
}
```

The initial result is 4. A reader may change count; doubled cannot be an action target. Controls and computed values share the same name namespace.

## 5.2. Compact controls

slider defines a numeric range, inclusive endpoints, initial value and optional step. The default step is 1. Both endpoints and the initial value must align with the step relative to the minimum; the range must be increasing. At most one million steps are allowed. Optional rate defines playback in units per second, between 0.001 and 1000.

```cvis
diagram "Range"
{
    slider progress = 0 in 0..100 step 5 rate 10;
    toggle active = true;
    bar
    {
        value = active ? progress : 0;
        max = 100;
    }
}
```

toggle stores a boolean. list stores a bounded collection of one scalar type. Its capacity defaults to 32 and may be 1–128. Initial values and control constraints are literal model data, not expressions evaluated against other controls.

## 5.3. Explicit control declarations

The compact declarations are conveniences for common cases. The general form is control name followed by an optional quoted label, a colon, a control kind and a property block. The identifier, kind and label are supplied by the declaration and cannot be duplicated in the block.

```cvis
diagram "Modes"
{
    control mode "Mode": select
    {
        options = [
            { label = "Basic"; value = "basic"; },
            { label = "Advanced"; value = "advanced"; }
        ];
        default = "basic";
    }

    control count "Count": number
    {
        min = 0;
        max = 10;
        step = 0.5;
        default = 2;
        visibleWhen = mode == "advanced";
    }

    metric "Result"
    {
        code = concat(mode, ": ", count);
    }
}
```

Without a quoted label, the identifier is the visible label. Explicit declarations use the same renderer contracts as JSON and TOML. They are not a second state system.

## 5.4. Control kinds

| Kind | State | Main properties |
| --- | --- | --- |
| slider | Number | min, max, default, step, playbackRate |
| number | Number | min, max, default, step |
| toggle | Boolean | default |
| text | String | default, maxLength |
| list | Scalar array | default, itemType, maxLength |
| tabs, select, steps | String or number | options, default; steps also playback |
| array, matrix | Numeric grid | Editor-specific shape and value constraints |
| bits, blocks | Mask state | Editor-specific mask constraints |
| fields | Field rows | Editor-specific field constraints |

The last five editor kinds expose the existing model directly; consult the Visuals schema for their full properties. Not all editor projections have dedicated CVIS expressions yet. Choice controls accept 1–12 labeled options with unique values; the default must match an option exactly. Text length defaults to 120 and may be at most 256 UTF-16 code units.

## 5.5. Availability

visibleWhen and enabledWhen accept boolean expressions evaluated against current state. A hidden control retains its value. A disabled control prevents ordinary reader interaction, not explicit state updates by an action. Availability is distinct from an action's when condition, which controls invocation of that action.

In the Modes example, the count input is hidden in Basic mode, but the metric still reads its stored value. Switching back to Advanced reveals the retained value.

## 5.6. State transitions

Actions can assign or reset supported control values, increment numeric controls, toggle booleans and append/remove list elements. Updates are transactional and evaluated in order, so later updates see earlier ones. Invalid updates fail without committing a partial result. Complex editor controls (array, matrix, fields, bits, blocks) are not generic action targets in the current engine.

A host can also supply validated state overrides through the public Visuals API. SVG export from CVIS uses defaults. Interactive rendering requires the browser runtime.

## 5.7. Shared state

Declare a shared scope to synchronize selected control values between diagrams in the same host document.

```cvis
diagram "Shared counter"
{
    shared = { scope = "counter-example"; controls = ["count"]; };
    slider count = 2 in 0..10;
    metric { code = formatNumber(count); }
}
```

The scope and control IDs must be literal model data. Peer diagrams must use the same scope and compatible control definitions, including defaults and constraints. Labels and availability may differ. Each diagram retains its own unshared state; the host manages synchronization and scope lifetime. A shared declaration may appear only once.

## 5.8. Validation and limits

A diagram accepts at most 12 controls. Finite choices and toggles are enumerated during compilation, with at most 48 combinations; numeric ranges and editors retain defaults for that check. Runtime validation remains necessary for other states. Control definitions must be valid before state expressions can be evaluated. In particular, do not use a computed value as a numeric range endpoint or default in the current language.

[Previous chapter](04-data-types.md) · [Contents](README.md)
