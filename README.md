# Visuals

Framework-independent declarative interactive 2D visualizations and CVIS, a language for authoring them.

## Packages

- [Visuals Engine](packages/visuals/README.md) — render diagrams, charts, geometry, formulas and interactive state to SVG and HTML.
- [CVIS](packages/cvis/README.md) — compiler, CLI, Langium language server and browser workers.
- [Examples](examples/diagrams/README.md) and [CVIS examples](packages/cvis/examples/).
- [English authoring guide](src/content/main/en/authoring/03-visuals/) and [Russian authoring guide](src/content/main/ru/authoring/03-visuals/).

## Development

Requires Node.js 22.12 or later.

```sh
npm ci
npm run language:setup
npm run check
npm run build
```

Compile a CVIS example:

```sh
npm --prefix packages/cvis run compile -- examples/network.cvis json
```

The renderer can be packed locally with `npm --prefix packages/visuals pack`.

The engine and compiler retain the source layout and filtered commit history from CvoloLang/book. The standalone Playground uses SvelteKit, Tailwind CSS and Monaco, with the same editor and renderer as Book. The engine remains dependency-free at runtime. Existing dependency locks and the private package status are retained until the release process is established.

## Playground

```sh
npm ci
npm run language:setup
npm run dev
```

Open the local URL printed by Vite. Use `npm run playground:build` to build the static site and `npm run preview` to serve it locally.

## GitHub Pages

Enable **Settings → Pages → Build and deployment → Source → GitHub Actions**. The Deploy Playground workflow publishes the static SvelteKit build after a successful Visuals CI run on main, or when dispatched manually. The Pages base path is supplied by configure-pages; no backend is required. Availability and access control depend on the repository visibility and organization plan. Do not deploy private content to a publicly accessible Pages site.
