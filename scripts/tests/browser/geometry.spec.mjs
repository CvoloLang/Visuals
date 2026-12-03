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
            for (const node of svg.querySelectorAll('text, rect, ellipse, polyline, polygon, path')) {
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
