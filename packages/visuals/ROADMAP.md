# Cvolo Visuals 1.0 — final release plan

Visuals exists to explain systems programming concepts in Book. Version 1.0 must be a complete, independently maintainable release. No later version, additional contributor, or ongoing assistant support is assumed.

## Scope freeze

The existing capabilities plus the finite standalone-library extension below are the release scope. Do not add anything outside that scope unless it resolves a specific defect that prevents acceptance. Fix root causes with minimal changes. Do not introduce a general UI framework, rewrite functioning modules, or optimize without measurements. Keep one validated model, renderer and runtime for Book and portable HTML. Preserve existing Markdown compatibility and prohibit author-supplied executable scripts.

## Standalone-library extension (approved December 2026)

Complete these milestones before final release acceptance. Each uses the existing bounded expression engine, validation, SVG layout, styling, interaction and export contracts.

| Milestone | Scope | Completion |
| --- | --- | --- |
| A. Distribution | Native ESM, declarations, CSS and schema exports, independent installation test | Accepted: CI 47342943171 passed, including tarball smoke test; no Book runtime dependency |
| B. Geometry | Coordinate canvas, overlapping placement, rect/circle, line/polyline/polygon, bounded structured paths and arcs | Accepted: CI 47344762991 passed; bilingual coordinate examples, exports and vector motion |
| C. Connections | Straight, rounded orthogonal and cubic links; retain automatic orthogonal defaults | Accepted: CI 47347159078 passed; connection examples and curved motion |
| D. Data | Shared numeric/category scales; line, area, bar, scatter, pie/donut and interval timelines | Accepted: CI 47348754294 passed; eight chart types, bilingual examples and browser interactions |
| E. Images | Bounded embedded raster resources, aspect fitting and portable exports | Accepted: CI 47350453786 passed; validated PNG/JPEG and offline HTML/SVG |
| F. Integration | Bilingual gallery, schema and API docs, state/actions and animation acceptance | Accepted: CI 47351741258 passed; bilingual gallery, combined interaction tests and packaged API reference |

After F, finish the seven release gates once. Specialized instruments (including gnomons), physics, 3D, arbitrary scripts, a visual editor and a new language remain excluded. No separate future release is assumed.

## Release gates

Complete each gate once, in order. Reopen a completed gate only for a concrete regression. A test failure is investigated before changing assertions; tests must not be weakened merely to obtain a passing build.

| Gate | Work | Exit criteria | Status |
| --- | --- | --- | --- |
| 1. Visual acceptance | Existing authored corpus, actual SVG bounds, internal labels, contiguous memory geometry, representative light/dark and mobile/desktop views | Geometry checks and existing screenshot regressions pass; review reported defects; no known blocking clipping or unintended overlaps | Accepted: CI 47351741258 |
| 2. Motion | Resize, nested frames, movement, semantic effects, disappearing edges, interruption, reduced motion | Intermediate-frame tests pass in Chromium, Firefox and WebKit; no known stale geometry or discontinuities in supported scenarios | Accepted: CI 47351741258 |
| 3. Interaction and portability | Controls, shared state, selection, cell editing, keyboard, playback, viewport, offline HTML, SVG export, teardown | Existing browser and CLI regression suites pass; exported state is correct; no known blocking interaction defects | Accepted: CI 47351741258 |
| 4. Performance | Reproducible benchmark, complex valid diagrams, repeated updates, detached DOM cleanup | Record environment, corpus, render times and comparison with baseline; investigate measured material regressions and retained runtime resources; document limits | Comparative CI recorded; tail latency investigation pending |
| 5. Security | Input validation, resource limits, SVG escaping, dependency audit | No unresolved critical/high dependency vulnerability without a documented affected-path assessment and explicit maintainer acceptance; malformed inputs rejected safely | Pending |
| 6. Maintainability | Public API and schema reference, architecture and algorithm notes, diagnostics, build/test/export instructions, known limitations | A new maintainer can build, test, author, debug and extend using repository documentation; no unfinished advertised features or mandatory follow-up work | Pending |
| 7. Release | Review final diff, version and changelog, clean CI, generated documentation | All prior gates complete; exact release commit has green production build and all three browser jobs; maintainer explicitly approves integration and release | Pending |

### Acceptance evidence

Baseline for final acceptance: commit `f9b61cc6e3630603024201bac0a05556a87fc3ac`, [CI 47351741258](https://github.com/CvoloLang/book/actions/runs/47351741258). All 156 Node tests, TypeScript checks, documentation verification, isolated package installation and production build passed. Browser jobs: Chromium 49 passed, Firefox 45 passed, WebKit 45 passed.

- Gate 1: actual SVG bounds and internal keyed-label geometry passed in both locales and the two representative light desktop / dark mobile viewports in all three engines. The four Chromium visual baselines passed. No blocking visual defect is known in the agreed corpus; intentionally overlapping canvas compositions and arbitrary author layouts are not automatically proven readable.
- Gate 2: existing intermediate-frame motion, interruption, semantic effects, reduced motion, curved connection and vector motion tests passed in all three engines. Path and pixel morphing remain outside the contract.
- Gate 3: gallery state transitions, synchronized charts, native controls, actions, selection, keyboard, playback, viewport, current-state SVG, offline HTML with embedded raster decoding, and detached/remounted runtime cleanup passed. This verifies the supported interactions, not arbitrary host frameworks.
- Gate 4: [CI 47352757028](https://github.com/CvoloLang/book/actions/runs/47352757028), commit `928ec28c4a5a736d445e9adfe846729f49b27bfe`, compared the pre-extension commit `a560871568f7fe0c0befd233eef4c79c5960b361` on Linux x64, Node 22.23.5, AMD EPYC 9V74, four logical CPUs. All 22 common cases produced identical embedded/light/dark SVGs. Median sample mean: 1.278 ms before, 1.125 ms after (ratio 0.880); p95: 4.115 ms before, 6.084 ms after, 330 redraws per engine. The 26 extended cases measured 0.306 ms median sample mean and 0.686 ms p95 across 390 redraws. The average improved but the observed tail increase needs attribution and repeatability checks; do not infer a sustained regression from one shared runner. Commit `dc23d0de94925dc86a83116bbe133b82a1c685e5` adds per-case median, p95, maximum and baseline differences to the report without changing the timed path. Each case has 15 observations, so nearest-rank p95 is the maximum; use it for localization, not a precise population quantile. Browser lifecycle tests are evidence of cancellation and teardown, not a heap-retention measurement. Gate 4 remains open.
- Gate 5: the same audit reports two high findings (SvelteKit and Vite), one moderate (adapter-static) and one low (cookie), zero critical. The package has no runtime npm dependencies; the Book host still needs its own affected-path review. Security is not accepted yet.

### Acceptance policy

- A blocking defect is incorrect behavior, loss of data/state, a security problem, a broken documented contract, or an unreadable supported example. Fix these before release.
- Minor cosmetic preferences and unsupported cases are documented, not converted into new mandatory features. Known limitations must be explicit and must not contradict advertised functionality.
- Use the existing authored corpus and bounded representative state transitions. Exhaustive testing of arbitrary graphs, all fonts, all browser versions and every possible state is not promised.
- Keep a short evidence record for each completed gate: commit, CI run, tests performed, findings and accepted limitations. Do not mark work complete before verification.
- No new dependencies unless essential. Update existing vulnerable dependencies with the smallest compatible change and verify the lockfile.
- Do not create PRs, merge, tag, or publish without explicit maintainer approval. Push focused Conventional Commits without scope to the existing feature branch.

## Implemented capability inventory

### State engine

Implemented; final acceptance is governed by the release gates below.

- Typed scalar controls and bounded lists, validated through the existing state model.
- Arithmetic, comparison, boolean, bitwise and collection expressions; lazy conditional branching and bounded mapping.
- Transactional actions (`set`, `increment`, `toggle`, `append`, `remove`, `reset`) with a boolean enable condition.
- Explicit article-local sharing of compatible scalar/list state; local by default.
- Examples: stack with linked summary, bitwise operations, conditional view.

### Component completion

Implemented; final acceptance is governed by the release gates below.

- Reusable number/text/boolean inputs and action buttons, including bounded numeric steppers.
- Common control visibility and disabled conditions; validate on both rendering and interaction.
- Legend and status indicators using existing primitives where possible; a small, safe icon set.
- Code representation with line numbers and highlighting; reuse the existing Book highlighter through an adapter, not a separate syntax grammar.
- Tree layout for AST and hierarchy examples. No general graph editor.

Acceptance: stack/queue, constraints, and an AST can be described without a dedicated new editor.

### Interaction

Implemented, including portable Markdown source linking.

- Structured inspector properties, links, hover/focus details and nested expansion.
- Link diagram elements with separate Markdown code blocks by explicit block ID and line range; support both directions.
- Complete stable-ID transitions: move, resize, fade, color, cancel interrupted motion and respect reduced motion. Interpolate compatible edge paths or cross-fade when incompatible.
- Extend steps with optional play/pause, seek, first/last and speed. No second animation scripting system.

Acceptance: ownership, layout optimization, a sorting sequence, and a source-to-AST example work with existing state machinery.

### Authoring and styles

Named JSON/TOML styles, local overrides, shared property validation, layout padding, nested element diagnostics and an authoring JSON Schema are implemented. Static schema/runtime parity tests and the authored Markdown corpus are covered by CI. Expression results and cross-document or state-dependent constraints remain runtime checks. Typography and visual acceptance are covered by gate 1.

- Add named styles and local overrides; no CSS-like inheritance or arbitrary CSS.
- Support JSON and TOML for complete diagram documents and optional external style libraries. Book/CLI resolve the TOML to the same canonical style map before validation and rendering. The core and standalone runtime need not parse TOML. Avoid remote includes and arbitrary file paths.
- Normalize semantic tones, hex/alpha, opacity, borders, typography, gaps, padding, alignment and theme behavior.
- Add JSON Schema and property-path diagnostics, with parity between schema and runtime validation.

Acceptance: two diagrams can reuse the same style library, both themes export without external style files, and invalid properties identify their source location.

### Portability

Implemented; final acceptance is governed by the release gates below.

- Standalone light/dark SVG, standalone interactive HTML, export current state and finite variants, Markdown source viewer and copy.
- CLI and Book accept JSON and TOML diagram documents and style libraries through one preparation pipeline. Standalone HTML preserves explicitly linked Markdown code blocks in source order.
- One runtime for Book and HTML, no separate implementation. Keep current-state SVG truthful and dependency-free.

PNG export is deferred unless documentation actually needs it.


### Additional implemented capabilities

- Semantic move/copy/swap/reveal/flow effects; stable-ID geometry and interrupted motion; bounded edge routing.
- Zoom/pan, native fullscreen and keyboard controls; delegated node actions with selection and editing.
- Indexed lists, stacks, queues, deques, ring buffer, linear-probing hash table, call-stack and BFS traces in bilingual chapter 3.
- Chromium, Firefox and WebKit CI; production build, dependency audit artifact, browser lifecycle tests and Chromium screenshot baselines.
- Shared measurement and portable routing; bounded authored-source cache; benchmark history in ARCHITECTURE.md.

## Excluded from this release

Playground, compiler/WASM integration, arbitrary Cvolo execution, WYSIWYG/graph editor, visualization families outside the approved extension, new markup language, arbitrary scripts, 3D, HTML Canvas, PNG export, public npm publication and speculative optimizations. These are not promised future work. No version 1.1 is required.

## Completion

The release is complete when all seven gates have recorded evidence and a maintainer can use and support the existing engine independently. Stop feature work at that point.
