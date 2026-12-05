# 1. Introduction to CVIS

CVIS is a declarative language for describing two-dimensional visualizations. Its source specifies the visual structure, the data it represents and the permitted state transitions. It is intended for technical illustrations, diagrams of algorithms and data structures, architectural diagrams, mathematical plots and interactive explanations.

## 1.1. The language and the engine

CVIS and Visuals have separate responsibilities. CVIS parses source text and translates it into the authored diagram model. Visuals validates that model, evaluates expressions, lays out elements and renders SVG. Its browser runtime implements controls, actions and supported transitions. CVIS does not execute JavaScript or Cvolo programs, and a diagram is not a simulation of a real machine unless the author explicitly models the relevant behavior.

The compilation pipeline is:

```text
.cvis source → compiler → authored diagram model → Visuals → SVG / interactive figure
```

JSON and TOML represent the authored model, including unevaluated expressions. SVG is a static representation of a selected state; the CVIS SVG exporter uses the default state. An interactive figure additionally needs the Visuals browser runtime and styles.

## 1.2. Your first diagram

Create a file named `hello.cvis`:

```cvis
diagram "Hello"
{
    node "Hello, CVIS!";
}
```

A document contains exactly one diagram declaration. Its quoted title identifies the diagram; the block contains one root visual element and optional declarations. Here the root is a labeled node. The semicolon terminates its declaration. A node is a visual element, not a variable or an executable statement.

To combine multiple elements, use a container as the root:

```cvis
diagram "Pipeline"
{
    row
    {
        node input "Input";
        node output "Output";

        input.right -> output.left;
    }
}
```

The identifiers `input` and `output` identify visual elements. The connection attaches their respective right and left sides. The engine determines the layout; the author does not need to calculate absolute positions.

## 1.3. State and computed values

```cvis
diagram "Counter"
{
    slider count = 2 in 0..10;
    val doubled = count * 2;

    metric "Doubled"
    {
        code = formatNumber(doubled);
    }
}
```

A slider declares mutable numeric state. Its initial value is 2, its inclusive range is 0–10, and the default step is 1. The computed value `doubled` is an expression, not a stored snapshot of the initial state. The compiler preserves that expression in the model. When the reader changes the slider, the runtime evaluates the expression with the current state and renders the result. The initial metric displays 4; at count 5 it displays 10.

## 1.4. Controlled changes

```cvis
diagram "Counter"
{
    slider count = 0 in 0..10;

    action increment "Increment" when count < 10
    {
        count += 1;
    }

    metric "Count"
    {
        code = formatNumber(count);
    }
}
```

Actions declare permitted state updates. The condition prevents invoking this action at the maximum value. The runtime validates updates transactionally: an invalid update does not commit a partially changed state. Expressions do not perform I/O or modify state themselves.

## 1.5. Compile and inspect

From a checkout of Visuals, install the root dependencies and initialize the language package:

```sh
npm ci
npm run language:setup
npm --prefix packages/cvis run generate
npm --prefix packages/cvis run compile -- examples/network.cvis json
npm --prefix packages/cvis run compile -- examples/network.cvis svg network.svg dark
```

The first compile command prints the model to standard output. The second writes a static dark SVG. Input and output paths are relative to the package command's working directory. The CLI exits unsuccessfully on invalid input. Start the standalone editor with `npm run dev` from the root.

## 1.6. Validation and limits

The compiler validates syntax and names, then uses the engine to validate the default state and finite control variants. It cannot prove that every continuously adjustable value or every future list state is valid. Runtime validation still applies. The current implementation limits source length to 64,000 characters, declared element expansion to 60, controls and actions to 12 each, and finite state combinations to 48. Other bounds depend on the component and operation. A rejected source or state is not executable fallback code.

The language is still pre-1.0. This book describes the implementation in the repository, which may be newer than the released package. Unsupported constructs are not implied by resemblance to C#, Cvolo or JavaScript.

[Contents](README.md)
