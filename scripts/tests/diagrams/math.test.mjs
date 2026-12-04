import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractVisualBlocks } from '../../lib/visual-fences.ts';
import { layoutMath } from '../../../packages/visuals/src/render/math.ts';
import { renderDiagramSvg, renderDiagramFigure } from '../../../packages/visuals/src/index.ts';
import { normalizeDiagramDocument } from '../../lib/diagram-formats.ts';

const document = latex => JSON.stringify({ body: { kind: 'math', latex, title: 'Formula' } });

test('bounded TeX formulas measure nested fractions, roots and scripts and render in both themes', () => {
  const latex = '\\frac{a_i^2}{\\sqrt{b^2+c^2}} + \\pi';
  const box = layoutMath(latex, 22);
  assert.ok(box.width > 50 && box.ascent > 20 && box.descent > 5);
  assert.ok(box.glyphs.filter(g => g.kind === 'line').length >= 2);
  for (const theme of ['light', 'dark']) {
    const svg = renderDiagramSvg(document(latex), theme);
    assert.match(svg, /<g role="img" aria-label="Formula">/);
    assert.match(svg, /<line x1=/);
    assert.match(svg, />π<\/text>/);
    assert.doesNotMatch(svg, /foreignObject|<script|NaN|Infinity/);
  }
  const toml = "[body]\nkind = 'math'\nlatex = '\\frac{a}{b}'";
  assert.match(renderDiagramFigure(normalizeDiagramDocument(toml, 'toml'), 'en', 'formula', toml, 'toml'), /<line x1=/);
});

test('formula parsing rejects malformed and unsupported TeX and escapes literal text', () => {
  for (const latex of ['', '\\frac{a}', '\\sqrt{', 'a^', 'a^2^3', 'a}', '\\href{https://example.com}{x}',
    '\\htmlClass{a}{b}', '\\def\\a{b}', '\\input{file}', '\\begin{matrix}x\\end{matrix}',
    '{'.repeat(20)+'x'+'}'.repeat(20), 'a'.repeat(513)]) {
    assert.throws(() => renderDiagramSvg(document(latex)), /latex/i, latex);
  }
  const svg = renderDiagramSvg(document('<script>'));
  assert.doesNotMatch(svg, /<script>/);
  assert.match(svg, /&lt;/);
  assert.throws(() => renderDiagramSvg(JSON.stringify({ body: { kind: 'node', latex: 'x' } })), /latex requires/);
});

test('formula text may be computed from validated control state', () => {
  const source = JSON.stringify({
    controls: [{ kind: 'slider', id: 'n', label: 'n', min: 1, max: 3, default: 1 }],
    body: { kind: 'math', latex: { $concat: ['x^{', { $var: 'n' }, '}'] } }
  });
  assert.match(renderDiagramSvg(source, 'light', { n: 3 }), />3<\/text>/);
});

test('radical hook and overbar are continuous at every nesting depth', () => {
  for (const formula of ['\\sqrt{x^2}', '\\sqrt{\\frac{L}{g}}', '\\sqrt{\\sqrt{x}}']) {
    const box = layoutMath(formula, 24);
    const rules = box.glyphs.slice(0,4);
    assert.ok(rules.every(rule => rule.kind === 'line'));
    for (let i = 1; i < rules.length; i++) {
      assert.equal(rules[i-1].x2, rules[i].x);
      assert.equal(rules[i-1].y2, rules[i].y);
    }
    assert.ok(box.ascent >= -rules[3].y);
    assert.ok(box.descent >= rules[2].y);
    assert.ok(box.width >= rules[3].x2);
    assert.doesNotMatch(renderDiagramSvg(document(formula)), /√<\/text>/);
  }
  assert.ok(layoutMath('a=b',24).width > layoutMath('aab',24).width);
});

test('math gallery renders all supported examples in both SVG themes and rejects negative cases', () => {
  for (const locale of ['en', 'ru']) {
    const article = readFileSync(new URL('../../../src/content/main/' + locale + '/authoring/03-visuals/3-22-math-gallery.md', import.meta.url), 'utf8');
    const diagrams = extractVisualBlocks(article).filter(block => block.kind === 'diagram');
    assert.equal(diagrams.length, 10);
    let formulas = 0;
    for (const block of diagrams) {
      const source = normalizeDiagramDocument(block.source, block.format);
      for (const theme of ['light','dark']) {
        const svg = renderDiagramSvg(source,theme);
        assert.doesNotMatch(svg, /NaN|Infinity|foreignObject|<script/);
        const count = [...svg.matchAll(/<g role="img" aria-label=/g)].length;
        assert.ok(count > 0);
        if (theme === 'light') formulas += count;
      }
    }
    assert.equal(formulas,43);
    const negative = [...article.matchAll(/^```latex\n([\s\S]*?)\n```$/gm)];
    assert.equal(negative.length,8);
    for (const [,latex] of negative) assert.throws(() => renderDiagramSvg(document(latex)), /latex/i, latex);
    const sizes = normalizeDiagramDocument(diagrams[8].source, diagrams[8].format);
    for (const size of [10,24,32]) for (const alignment of ['start','center','end']) {
      assert.doesNotMatch(renderDiagramSvg(sizes,'light',{size,alignment}), /NaN|Infinity/);
    }
  }
});
