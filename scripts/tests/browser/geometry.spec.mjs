import { test, expect } from '@playwright/test';
import { readdir, readFile } from 'node:fs/promises';

const root = new URL('../../../src/content/main/', import.meta.url);
const guide = '/main/docs/authoring/03-visuals/';

// Inspect actual browser text and shape bounds, not server glyph estimates.
// Scrollable diagrams may be wider than the viewport; only clipping inside
// the SVG or overflow of the article itself constitutes a failure.
for (const locale of ['en', 'ru']) {
  for (const theme of ['light', 'dark']) {
    test('authored diagram geometry: ' + locale + ' / ' + theme, async ({ page }, testInfo) => {
      test.setTimeout(180000);
      await page.setViewportSize({ width: theme === 'light' ? 1440 : 390, height: 1000 });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      await page.addInitScript(theme => localStorage.setItem('cvolo-docs-theme', theme), theme);
      const directory = new URL(locale + '/authoring/03-visuals/', root);
      const articles = (await readdir(directory)).filter(name => /^3-.*\.md$/.test(name)).sort();
      const findings = [];
      let diagrams = 0;
      for (const article of articles) {
        const source = await readFile(new URL(article, directory), 'utf8');
        if (!/^\x60\x60\x60diagram\b/m.test(source)) continue;
        await page.goto('/' + locale + guide + article.replace(/\.md$/, ''));
        await expect(page.locator('article[data-visuals-ready]')).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        const result = await page.evaluate(() => {
          const issues = [];
          const svgs = [...document.querySelectorAll('article .book-diagram-scroll > svg')];
          for (const [index, svg] of svgs.entries()) {
            const view = svg.viewBox.baseVal;
            const matrix = svg.getScreenCTM();
            if (!matrix) continue;
            const inverse = new DOMMatrix([matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f]).inverse();
            const bounds = node => {
              const rect = node.getBoundingClientRect();
              const a = new DOMPoint(rect.left, rect.top).matrixTransform(inverse);
              const b = new DOMPoint(rect.right, rect.bottom).matrixTransform(inverse);
              return { x: a.x, y: a.y, right: b.x, bottom: b.y };
            };
            const overlap = (a, b) => Math.min(a.right, b.right) - Math.max(a.x, b.x) > 2 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 2;
            for (const group of svg.querySelectorAll('[data-visual-key^="element:"]')) {
              const labels = [...group.querySelectorAll(':scope > text')].filter(node => node.textContent.trim());
              const frames = [...group.querySelectorAll(':scope > rect, :scope > ellipse')];
              const key = group.getAttribute('data-visual-key');
              for (let i = 0; i < labels.length; i++) {
                const a = bounds(labels[i]);
                for (let j = i + 1; j < labels.length; j++) {
                  if (overlap(a, bounds(labels[j]))) issues.push({ diagram: index, key, labelOverlap: [labels[i].textContent, labels[j].textContent] });
                }
                // Bars contain two rectangles and a heading outside them.
                // A single enclosing frame is a different contract.
                if (frames.length === 1 && !group.querySelector(':scope > path')) {
                  const frame = bounds(frames[0]);
                  if (frame.bottom - frame.y >= 40 && (a.x < frame.x - 2 || a.y < frame.y - 2 ||
                    a.right > frame.right + 2 || a.bottom > frame.bottom + 2)) {
                    issues.push({ diagram: index, key, labelOutsideFrame: labels[i].textContent });
                  }
                }
              }
            }
            for (const node of svg.querySelectorAll('text, rect, ellipse, polyline, polygon, path, image')) {
              if (node.closest('defs, [data-motion-ghost]')) continue;
              const rect = node.getBoundingClientRect();
              if (!rect.width && !rect.height) continue;
              const a = new DOMPoint(rect.left, rect.top).matrixTransform(inverse);
              const b = new DOMPoint(rect.right, rect.bottom).matrixTransform(inverse);
              if (a.x < view.x - 2 || a.y < view.y - 2 || b.x > view.x + view.width + 2 || b.y > view.y + view.height + 2) {
                issues.push({ diagram: index, element: node.localName, text: node.textContent.slice(0, 80), bounds: [a.x,a.y,b.x,b.y], view: [view.width,view.height] });
              }
            }
          }
          if (document.documentElement.scrollWidth > window.innerWidth + 2) issues.push({ pageOverflow: document.documentElement.scrollWidth });
          return { count: svgs.length, issues };
        });
        diagrams += result.count;
        findings.push(...result.issues.map(issue => ({ article, ...issue })));
      }
      await testInfo.attach('geometry-report', { body: JSON.stringify({ diagrams, findings }, null, 2), contentType: 'application/json' });
      expect(diagrams).toBeGreaterThan(20);
      expect(findings, JSON.stringify(findings, null, 2)).toEqual([]);
    });
  }
}
