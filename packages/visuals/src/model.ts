// Stable state and template API. The renderer consumes materialized diagrams only.
export { getControls, getState, getVariants } from './model/controls.ts';
export type { State, NumberWindows, Control, ControlConditions, ChoiceControl, RangeControl, Option } from './model/controls.ts';
export { computeMemoryLayout } from './model/memory-layout.ts';
export type { Field, Segment } from './model/memory-layout.ts';
export { evaluateExpression, getControlAvailability, materializeDiagram } from './model/template.ts';
export type { ControlAvailability } from './model/template.ts';
