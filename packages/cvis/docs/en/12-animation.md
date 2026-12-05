# 12. Animation

## 12.1. State and presentation

An animation presents a transition between materialized states. It does not execute an algorithm or replace an action. A diagram defines data, controls and geometry; the browser runtime compares successive renders and presents supported motion. SVG export is a static snapshot.

Stable element IDs allow the runtime to associate shapes across updates. Reusing an ID for unrelated content may produce misleading transitions. Use meaningful record identifiers rather than array positions when items move.

## 12.2. Continuous playback

A slider with rate provides a clock-like control. The rate is measured in units per second, within 0.001–1000. The runtime advances the ordinary slider value using elapsed time, snaps to the declared step and stops at the upper bound. Playback is not a separate simulation state.

```cvis
diagram "Moving shape"
{
    slider progress = 0 in 0..100 step 1 rate 25;

    canvas(width: 240, height: 100)
    {
        circle marker(x: progress * 1.5, y: 30, width: 40);
    }
}
```

The marker moves as progress changes. Manual input or unavailable controls can stop playback. Starting at the maximum restarts the range. The runtime may skip intermediate values when frames are delayed.

## 12.3. Discrete playback

A steps control enumerates ordered named states. Set playback to true for a default interval of 1000 milliseconds, or supply an object with interval from 400 to 10000 milliseconds. The player supports seeking, pausing and playback speeds of 0.5, 1 and 2. The control value always represents an ordinary validated choice.

```cvis
diagram "Data flow"
{
    control phase: steps
    {
        options = [
            { label = "Ready"; value = "ready"; },
            { label = "Transfer"; value = "transfer"; },
            { label = "Complete"; value = "complete"; }
        ];
        default = "ready";
        playback = { interval = 1000; };
    }

    motion = phase == "transfer" ? [
        { kind = "flow"; from = "source"; to = "target"; }
    ] : [];

    row
    {
        gap = 60;

        node source "Source"
        {
            code = "42";
        }

        node target "Target"
        {
            code = phase == "complete" ? "42" : "Empty";
        }

        source.right -> target.left;
    }
}
```

Each option value identifies a state, not a timestamp. The last step stops automatic playback. Starting playback at the last step returns to the first.

## 12.4. Explicit arrival effects

A diagram-level motion declaration evaluates to an array of effect objects for the currently materialized state. At most eight effects are permitted. Each contains kind, from and to. The identifiers must be distinct. The supported effects are:

| Kind | Contract |
| --- | --- |
| move | Source disappears from the new state; target has visible keyed shapes |
| copy | Source remains visible; target has visible keyed shapes |
| swap | Both keyed elements remain visible |
| reveal | Source remains visible; target has visible keyed shapes |
| flow | Exactly one directed edge connects source to target |

Only flow accepts delay, an integer from 0 to 400 milliseconds. Other effects have engine-defined timing. A move cannot consume the same source twice. Effects cannot conflict on affected targets, and duplicate flow pairs are rejected.

## 12.5. State-dependent motion

The declaration in the Data flow example emits an effect only in the transfer state. Use conditional expressions to omit effects in states where their targets are not present. An empty array means no explicit arrival effects. Effects describe arrival in the current state, not an unconditional command to start a timer. The engine does not reconstruct missing preceding states.

A visible keyed target must satisfy the underlying renderer's motion contract; not every container or chart has an independently animated shape. Component-local IDs are qualified in the model and can be referenced by string identifiers where appropriate.

## 12.6. Interaction and timing

An action can change a step control or a slider. The resulting state follows the same validation and rendering pipeline as ordinary input. Playback intervals govern when states change, not the duration or easing of individual visual transitions. Those remain runtime-defined. Respect reduced-motion preferences; never rely on animation alone to communicate an essential state.

## 12.7. Validation and portability

CVIS lowers motion directly to the Visuals model's motion property. Expressions and finite state variants are checked by the existing renderer. Duplicate motion declarations are rejected. JSON and TOML exports preserve the authored effects, while static SVG does not play them. There is no arbitrary JavaScript, custom easing, keyframe timeline or user-defined animation scheduler in this version.

[Example](../../examples/data-flow.cvis) · [Previous chapter](11-styles.md) · [Contents](README.md)
