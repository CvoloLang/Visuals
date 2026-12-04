import test from 'node:test';
import assert from 'node:assert/strict';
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
