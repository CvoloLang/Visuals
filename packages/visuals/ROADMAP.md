# Cvolo Visuals 1.0 — release scope

Visuals exists to explain systems programming concepts in Book. Prefer composable features that remove repeated authoring work over specialized demos or a general UI framework.

## Engineering principles

- Keep one validated document model, expression evaluator, layout engine and browser runtime.
- Keep the package independent of Book, Svelte, Bits UI and the Cvolo compiler.
- Prefer explicit configuration, bounded operations, meaningful names, readable formatting and small focused modules.
- Preserve compatibility with existing Markdown examples. Do not execute author-supplied JavaScript.
- Keep localized articles localized; neutral repository examples and package documentation use English.
- Separate commits by responsibility, using `feat:`, `refactor:`, `test:`, `docs:` or `fix:` without scope.
- Add focused tests with each feature; perform comprehensive browser and visual acceptance after the feature set is complete.

## 1. State engine

Implementation in feature branch; full browser acceptance remains pending.

- Typed scalar controls and bounded lists, validated through the existing state model.
- Arithmetic, comparison, boolean, bitwise and collection expressions; lazy conditional branching and bounded mapping.
- Transactional actions (`set`, `increment`, `toggle`, `append`, `remove`, `reset`) with a boolean enable condition.
- Explicit article-local sharing of compatible scalar/list state; local by default.
- Examples: stack with linked summary, bitwise operations, conditional view.

## 2. Component completion

Implementation in feature branch; full browser and Shiki integration acceptance remains pending.

- Reusable number/text/boolean inputs and action buttons, including bounded numeric steppers.
- Common control visibility and disabled conditions; validate on both rendering and interaction.
- Legend and status indicators using existing primitives where possible; a small, safe icon set.
- Code representation with line numbers and highlighting; reuse the existing Book highlighter through an adapter, not a separate syntax grammar.
- Tree layout for AST and hierarchy examples. No general graph editor.

Acceptance: stack/queue, constraints, and an AST can be described without a dedicated new editor.

## 3. Interaction

Implementation in feature branch; browser acceptance remains pending. Portable Markdown source linking is implemented in stage 5.

- Structured inspector properties, links, hover/focus details and nested expansion.
- Link diagram elements with separate Markdown code blocks by explicit block ID and line range; support both directions.
- Complete stable-ID transitions: move, resize, fade, color, cancel interrupted motion and respect reduced motion. Interpolate compatible edge paths or cross-fade when incompatible.
- Extend steps with optional play/pause, seek, first/last and speed. No second animation scripting system.

Acceptance: ownership, layout optimization, a sorting sequence, and a source-to-AST example work with existing state machinery.

## 4. Authoring and styles

Named JSON/TOML styles, local overrides, shared property validation, layout padding, nested element diagnostics and an authoring JSON Schema are implemented. Static schema/runtime parity tests and the authored Markdown corpus are covered by CI. Expression results and cross-document or state-dependent constraints remain runtime checks. Typography and visual acceptance still need verification.

- Add named styles and local overrides; no CSS-like inheritance or arbitrary CSS.
- Support JSON and TOML for complete diagram documents and optional external style libraries. Book/CLI resolve the TOML to the same canonical style map before validation and rendering. The core and standalone runtime need not parse TOML. Avoid remote includes and arbitrary file paths.
- Normalize semantic tones, hex/alpha, opacity, borders, typography, gaps, padding, alignment and theme behavior.
- Add JSON Schema and property-path diagnostics, with parity between schema and runtime validation.

Acceptance: two diagrams can reuse the same style library, both themes export without external style files, and invalid properties identify their source location.

## 5. Portability

Implemented in the feature branch; full npm build, offline browser acceptance and CLI end-to-end verification remain pending.

- Standalone light/dark SVG, standalone interactive HTML, export current state and finite variants, Markdown source viewer and copy.
- CLI and Book accept JSON and TOML diagram documents and style libraries through one preparation pipeline. Standalone HTML preserves explicitly linked Markdown code blocks in source order.
- One runtime for Book and HTML, no separate implementation. Keep current-state SVG truthful and dependency-free.

PNG export is deferred unless documentation actually needs it.

## 6. Acceptance and stabilization

- Full TypeScript and Svelte checks, unit tests, document build/verification and production build in CI. Dependency audit results are retained as an artifact; review findings before release.
- Browser tests (Playwright matrix for Chromium, Firefox and WebKit) configured in CI: controls, shared state, actions, editor drag-and-drop, playback, selection/focus, mobile navigation, export, reduced motion and hydration. Intermediate-frame animation tests now cover resize, field movement, color/opacity, bar width, interruption and edge cleanup. Lifecycle regression covers detached figures, playback, selection, viewport state and remount. Engine-specific acceptance depends on the matrix results; complex-group coverage remains expandable.
- Visual regression implemented in Chromium CI: four reviewed baseline images for architecture and stack diagrams in light/dark themes and representative mobile/desktop widths. Expand coverage for other diagram types as needed.
- Semantic motion implemented: explicit move/copy/swap/reveal/flow effects with bilingual examples, state-independent SVG export and browser intermediate-frame tests.
- Rendering optimization implemented: bounded authored-document cache, shared measurement across viewports and shared routing for portable themes. Verified byte-for-byte SVG equivalence across the authored corpus; benchmark documented in ARCHITECTURE.md.
- Opt-in viewport exploration: bounded zoom, drag and keyboard panning, native fullscreen, preserving simulation state and export geometry.
- Verify large data windows, bounds, security, keyboard behavior, reduced motion, listener cleanup, and portable HTML.
- Verify generated English SVG gallery against source.

The authoring guide is organized as a dedicated Visuals chapter (3). Section 3.12 adds indexed list, LIFO stack, FIFO queue and deque acceptance scenarios using existing state operations, with boundary and transition tests.

Section 3.14 adds an interactive fixed-capacity ring buffer and linear-probing hash table, plus explicit call-stack and BFS traces using the same primitives and state engine. These are educational models, not library or ABI implementations.

Reference scenarios: stack/heap, array/slice, structure layout and optimization, ownership, generic specialization, AoS/SoA, bitwise operations, endianness, fixed-block allocator, stack/queue, sorting, AST, constraints, matrix multiplication, diagnostics. Implement examples using general primitives; do not make one new engine per scenario.

## 7. Release

Freeze and document the authoring format and public package API. Finish localized guides and examples. Merge only after acceptance; no PR/MR or publication is implied by this roadmap.

## Explicitly deferred

Visuals Playground, Cvolo Tooling/WASM, automatic compiler-derived layouts, arbitrary Cvolo execution, WYSIWYG/graph editor, a new markup language, 3D/canvas, arbitrary scripts, public npm publication.

The release is complete when authors can write a real technical chapter about types, memory and algorithms without modifying the visual engine.
