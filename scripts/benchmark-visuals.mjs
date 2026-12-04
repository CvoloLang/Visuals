import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cpus, platform, release, arch } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { extractVisualBlocks } from './lib/visual-fences.ts';
import { prepareDiagram } from './lib/prepare-diagram.ts';
import { getControls, getState, getVariants } from '../packages/visuals/src/index.ts';
import { buildDiagramViews } from '../packages/visuals/src/render/document.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const guide = new URL('../src/content/main/en/authoring/03-visuals/', import.meta.url);
const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--baseline')) {
  throw new Error('Usage: npm run visuals:benchmark -- [--baseline /path/to/checkout]');
}
const baselineDir = args.length ? resolve(args[1]) : undefined;
const revision = directory => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: directory, encoding: 'utf8' }).trim();
const samples = 5;
const repeats = 3;

// Prepare the authored sources once, outside the timed portion. Both
// engines receive exactly the same canonical JSON and state overrides.
async function corpus(articles) {
  const cases = [];
  for (const article of articles) {
    const markdown = await readFile(new URL(article + '.md', guide), 'utf8');
    const blocks = extractVisualBlocks(markdown).filter(block => block.kind === 'diagram');
    assert.ok(blocks.length, 'missing benchmark diagrams in ' + article);
    for (const [index, block] of blocks.entries()) {
      const source = await prepareDiagram(block.source, block.format);
      const initial = getState(getControls(source));
      const variants = getVariants(source);
      const states = [initial, variants.at(-1)];
      const seen = new Set();
      for (const state of states) {
        const key = JSON.stringify(state);
        if (seen.has(key)) continue;
        seen.add(key);
        cases.push({ name: article + '/' + (index + 1) + '/' + seen.size, source, state });
      }
    }
  }
  return cases;
}

const common = await corpus(['3-7-state-and-actions', '3-12-collection-simulations', '3-13-layout-recipes', '3-14-algorithm-traces']);
const extended = await corpus(['3-15-coordinate-geometry', '3-16-connection-geometry', '3-17-cartesian-charts',
  '3-18-radial-interval-charts', '3-19-embedded-images', '3-20-visual-gallery']);

// Dense but valid graph, using only the pre-extension primitives.
const children = Array.from({ length: 36 }, (_, index) => ({
  kind: 'node', id: 'n' + index, title: 'Node ' + index, width: 96, height: 48
}));
const edges = children.flatMap((node, index) => index % 6 === 5 ? [] :
  [{ from: node.id, to: 'n' + (index + 1), fromSide: 'right', toSide: 'left' }]);
common.push({ name: 'stress/36-nodes-30-edges', state: {},
  source: JSON.stringify({ body: { kind: 'grid', columns: 6, gap: 28, children }, edges }) });

// A redraw builds the embedded view and both portable themes, as client.ts
// does. Exclude DOM, downloads, CSS, host parsing and highlighter startup.
function render(engine, item) {
  const { embedded, portable } = engine(item.source, item.state);
  return [embedded.svg('book'), portable.svg('light'), portable.svg('dark')];
}

function verify(engine, cases) {
  return cases.map(item => {
    const outputs = render(engine, item);
    for (const svg of outputs) {
      assert.ok(svg.startsWith('<svg'), item.name);
      assert.doesNotMatch(svg, /(?:NaN|Infinity)/, item.name);
    }
    return outputs;
  });
}

function time(engine, cases) {
  const durations = [];
  let bytes = 0;
  for (let repeat = 0; repeat < repeats; repeat++) {
    for (const item of cases) {
      const start = performance.now();
      const views = render(engine, item);
      durations.push(performance.now() - start);
      bytes += views.reduce((sum, view) => sum + Buffer.byteLength(view), 0);
    }
  }
  return { durations, bytes };
}

function quantile(values, fraction) {
  const sorted = [...values].sort((a,b) => a-b);
  return sorted[Math.ceil(sorted.length * fraction) - 1];
}
// Durations are recorded in corpus order on every pass. Attribute slow
// redraws to individual cases without adding work to the timed render.
function summarizeCases(runs, cases) {
  return cases.map((item, index) => {
    const durations = runs.flatMap(run => run.durations.filter((_, position) => position % cases.length === index));
    return { name: item.name, redraws: durations.length, medianMs: quantile(durations, .5),
      p95Ms: quantile(durations, .95), maxMs: Math.max(...durations) };
  });
}

function summarize(runs) {
  const means = runs.map(run => run.durations.reduce((sum, value) => sum + value, 0) / run.durations.length);
  const durations = runs.flatMap(run => run.durations);
  return { redraws: durations.length, medianSampleMeanMs: quantile(means,.5),
    p95RedrawMs: quantile(durations,.95), sampleMeanMs: means, outputBytesPerSample: runs[0].bytes };
}

const currentCommon = verify(buildDiagramViews, common);
verify(buildDiagramViews, extended);
const baseline = baselineDir ? (await import(pathToFileURL(join(baselineDir,'packages/visuals/src/render/document.ts')).href)).buildDiagramViews : undefined;
const before = baseline ? verify(baseline, common) : undefined;
const currentRuns = [], baselineRuns = [], extendedRuns = [];
for (let i = 0; i < samples; i++) {
  // Alternate order so one engine is not always measured first.
  if (baseline && i % 2 === 0) baselineRuns.push(time(baseline, common));
  currentRuns.push(time(buildDiagramViews, common));
  if (baseline && i % 2 !== 0) baselineRuns.push(time(baseline, common));
  extendedRuns.push(time(buildDiagramViews, extended));
}
const current = summarize(currentRuns);
const comparison = baseline ? summarize(baselineRuns) : undefined;
const baselineCases = baseline ? summarizeCases(baselineRuns, common) : undefined;
const commonCases = summarizeCases(currentRuns, common).map((item, index) => {
  const previous = baselineCases?.[index];
  return { name: item.name, current: item, baseline: previous ?? null,
    medianRatio: previous && previous.medianMs > 0 ? item.medianMs / previous.medianMs : null,
    p95DeltaMs: previous ? item.p95Ms - previous.p95Ms : null };
});
const report = {
  environment: { node: process.version, platform: platform(), release: release(), arch: arch(), cpu: cpus()[0]?.model, logicalCpus: cpus().length },
  revision: revision(root),
  baselineRevision: baselineDir ? revision(baselineDir) : null,
  method: { samples, repeats, viewsPerRedraw: 3, warmup: 'one verification pass per engine and corpus', unit: 'milliseconds per redraw' },
  common: { cases: common.map(item => item.name), current, baseline: comparison ?? null,
    ratio: comparison ? current.medianSampleMeanMs / comparison.medianSampleMeanMs : null,
    identicalOutputCases: before ? currentCommon.filter((views, index) => views.every((svg, theme) => svg === before[index][theme])).length : null,
    caseTimings: commonCases },
  extended: { cases: extended.map(item => item.name), current: summarize(extendedRuns),
    caseTimings: summarizeCases(extendedRuns, extended) }
};
process.stdout.write(JSON.stringify(report,null,2) + '\n');
