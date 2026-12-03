import { test, expect } from '@playwright/test';

const guide = '/en/main/docs/authoring/03-visuals/';
const diagram = (page, index) => page.locator('.book-diagram').nth(index);
const key = (figure, id) => figure.locator('[data-visual-key="' + id + '"]');

async function open(page, article) {
  await page.emulateMedia({ reducedMotion: 'no-preference', colorScheme: 'light' });
  await page.goto(guide + article);
  await expect(page.locator('article[data-visuals-ready]')).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(false);
  // Keep the real Web Animations effects, but freeze their time so assertions
  // sample actual intermediate frames instead of depending on CI speed.
  await page.evaluate(() => {
    const nativeAnimate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = nativeAnimate.apply(this, args);
      if (this.closest('.book-diagram-scroll')) {
        animation.pause();
        animation.currentTime = 0;
      }
      return animation;
    };
  });
}

async function seek(figure, time) {
  await figure.evaluate((node, time) => {
    for (const animation of node.getAnimations({ subtree: true })) animation.currentTime = time;
  }, time);
}

async function capture(figure, testInfo, name) {
  const path = testInfo.outputPath(name + '.png');
  await figure.screenshot({ path, animations: 'allow' });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

async function finish(figure) {
  await figure.evaluate(node => {
    for (const animation of node.getAnimations({ subtree: true })) animation.finish();
  });
}

async function choose(figure, control, index) {
  await figure.locator('label:has(input[data-diagram-control="' + control + '"][value="' + index + '"])').click();
}

const numericStyle = (locator, property) => locator.evaluate((node, property) => parseFloat(getComputedStyle(node).getPropertyValue(property)), property);

test('enter, leave and resize: frames change continuously without stretching their labels', async ({ page }, testInfo) => {
  await open(page, '3-5-animated-diagrams');
  const figure = diagram(page, 1);
  const kept = key(figure, 'element:kept');
  const beforeWidth = await numericStyle(kept.locator('rect'), 'width');
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(kept.locator('rect')).toHaveAttribute('width', '240');
  const added = key(figure, 'element:new');
  const ghost = figure.locator('[data-motion-ghost]');
  await expect(ghost).toHaveCount(1);
  await expect(ghost).toHaveAttribute('aria-hidden', 'true');
  await expect(ghost.locator('[data-visual-key], [tabindex]')).toHaveCount(0);
  expect(await numericStyle(added, 'opacity')).toBeLessThan(.05);
  expect(await numericStyle(kept.locator('rect'), 'width')).toBeCloseTo(beforeWidth, 0);
  await seek(figure, 120);
  const middleWidth = await numericStyle(kept.locator('rect'), 'width');
  expect(middleWidth).toBeGreaterThan(beforeWidth);
  expect(middleWidth).toBeLessThan(240);
  expect(await numericStyle(added, 'opacity')).toBeGreaterThan(.1);
  expect(await numericStyle(ghost, 'opacity')).toBeGreaterThan(0);
  expect(await numericStyle(ghost, 'opacity')).toBeLessThan(1);
  const scale = await kept.locator('text').evaluate(node => {
    const transform = getComputedStyle(node).transform;
    const matrix = new DOMMatrix(transform === 'none' ? undefined : transform);
    return [matrix.a, matrix.d];
  });
  expect(scale).toEqual([1, 1]);
  await capture(figure, testInfo, 'resize-midpoint');
  await finish(figure);
  await expect(ghost).toHaveCount(0);
  expect(await numericStyle(kept.locator('rect'), 'width')).toBe(240);
});

test('memory layout: surviving fields move and padding disappears', async ({ page }) => {
  await open(page, '3-5-animated-diagrams');
  const figure = diagram(page, 0);
  const value = key(figure, 'segment:layout:value');
  const original = await numericStyle(value.locator('rect'), 'x');
  await choose(figure, 'layout', 1);
  await expect(key(figure, 'segment:layout:internal')).toHaveCount(0);
  await expect(figure.locator('[data-motion-ghost]')).toHaveCount(1);
  const final = Number(await value.locator('rect').getAttribute('x'));
  expect(final).toBeLessThan(original);
  expect(await numericStyle(value.locator('rect'), 'x')).toBeCloseTo(original, 0);
  await seek(figure, 120);
  const middle = await numericStyle(value.locator('rect'), 'x');
  expect(middle).toBeLessThan(original);
  expect(middle).toBeGreaterThan(final);
  await finish(figure);
  await expect(figure.locator('[data-motion-ghost]')).toHaveCount(0);
});

test('AoS/SoA: cells move by field identity and highlight opacity interpolates', async ({ page }, testInfo) => {
  await open(page, '3-2-interactive-diagrams');
  const figure = diagram(page, 2);
  const x = key(figure, 'element:particle-x-1').locator('rect');
  const y = key(figure, 'element:particle-y-1').locator('rect');
  const originalX = await numericStyle(x, 'x');
  const originalY = await numericStyle(x, 'y');
  await choose(figure, 'storage', 1);
  await expect.poll(async () => [Number(await x.getAttribute('x')), Number(await x.getAttribute('y'))]).not.toEqual([originalX, originalY]);
  await seek(figure, 120);
  const middle = [await numericStyle(x, 'x'), await numericStyle(x, 'y')];
  expect(middle).not.toEqual([originalX, originalY]);
  expect(middle).not.toEqual([Number(await x.getAttribute('x')), Number(await x.getAttribute('y'))]);
  await finish(figure);
  await choose(figure, 'field', 1);
  await expect(x).toHaveAttribute('fill-opacity', '0.12');
  await expect(y).toHaveAttribute('fill-opacity', '0.75');
  expect(await numericStyle(x, 'fill-opacity')).toBeCloseTo(.75, 2);
  expect(await numericStyle(y, 'fill-opacity')).toBeCloseTo(.12, 2);
  await seek(figure, 120);
  expect(await numericStyle(x, 'fill-opacity')).toBeLessThan(.75);
  expect(await numericStyle(x, 'fill-opacity')).toBeGreaterThan(.12);
  await capture(figure, testInfo, 'field-highlight-midpoint');
  await finish(figure);
});

test('bar and metric: width interpolates and rapid updates start from the displayed frame', async ({ page }, testInfo) => {
  await open(page, '3-2-interactive-diagrams');
  const figure = diagram(page, 1);
  const bar = key(figure, 'element:after-bar').locator('rect').last();
  const original = await numericStyle(bar, 'width');
  await choose(figure, 'type', 0);
  await expect.poll(async () => Number(await bar.getAttribute('width'))).toBeGreaterThan(original);
  const final = Number(await bar.getAttribute('width'));
  expect(await numericStyle(bar, 'width')).toBeCloseTo(original, 0);
  await seek(figure, 120);
  const middle = await numericStyle(bar, 'width');
  expect(middle).toBeGreaterThan(original);
  expect(middle).toBeLessThan(final);
  const metric = key(figure, 'element:metric-1').locator('text').last();
  expect(await numericStyle(metric, 'opacity')).toBeLessThan(1);
  await capture(figure, testInfo, 'bar-midpoint');
  await choose(figure, 'type', 2);
  await expect.poll(async () => Number(await bar.getAttribute('width'))).toBeCloseTo(original, 0);
  expect(await numericStyle(bar, 'width')).toBeCloseTo(middle, 0);
  await finish(figure);
  expect(await numericStyle(bar, 'width')).toBeCloseTo(original, 0);
});

function expectPoints(actual, expected) {
  const values = text => text.trim().split(/[\s,]+/).map(Number);
  const a = values(actual), b = values(expected);
  expect(a).toHaveLength(b.length);
  for (const [index, value] of a.entries()) expect(value).toBeCloseTo(b[index], 8);
}

test('compatible edge routes interpolate and cancellation leaves no stale geometry', async ({ page }) => {
  await open(page, '3-5-animated-diagrams');
  await page.clock.install();
  const result = await page.evaluate(async () => {
    const { replaceVisualSvg, cancelVisualMotion } = await import('/packages/visuals/src/motion.ts');
    const host = document.createElement('div');
    host.className = 'book-diagram-scroll';
    document.body.append(host);
    const svg = (y, include = true) => '<svg width="300" height="200" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">' +
      '<g data-visual-key="element:source"><rect x="20" y="20" width="50" height="20"/></g>' +
      '<g data-visual-key="element:target"><rect x="220" y="' + y + '" width="50" height="20"/></g>' +
      (include ? '<g data-visual-edge="source:target:0"><polyline points="70,30 150,30 150,' + (y + 10) + ' 220,' + (y + 10) + '" fill="none" stroke="red"/></g>' : '') + '</svg>';
    host.innerHTML = svg(60);
    replaceVisualSvg(host, svg(130));
    window.motionFixture = { host, svg, replaceVisualSvg, cancelVisualMotion };
    const matrix = host.querySelector('svg').getScreenCTM();
    return { points: host.querySelector('polyline').getAttribute('points'), matrix: { name: matrix.constructor.name, is2D: matrix.is2D, a: matrix.a, d: matrix.d }, animations: host.getAnimations({ subtree: true }).length };
  });
  expectPoints(result.points, '70,30 150,30 150,70 220,70');
  expect(result.animations, JSON.stringify(result)).toBeGreaterThan(0);
  await page.clock.runFor(120);
  const midpoint = await page.evaluate(() => window.motionFixture.host.querySelector('polyline').getAttribute('points'));
  const y = Number(midpoint.split(' ').at(-1).split(',')[1]);
  expect(y).toBeGreaterThan(70);
  expect(y).toBeLessThan(140);
  const interrupted = await page.evaluate(() => {
    const { host, svg, replaceVisualSvg } = window.motionFixture;
    const before = host.querySelector('polyline').getAttribute('points');
    replaceVisualSvg(host, svg(60));
    return { before, after: host.querySelector('polyline').getAttribute('points') };
  });
  expectPoints(interrupted.after, interrupted.before);
  await page.clock.runFor(260);
  expect(await page.evaluate(() => window.motionFixture.host.querySelector('polyline').getAttribute('points'))).toBe('70,30 150,30 150,70 220,70');
  const cleaned = await page.evaluate(() => {
    const { host, svg, replaceVisualSvg, cancelVisualMotion } = window.motionFixture;
    replaceVisualSvg(host, svg(60, false));
    const before = host.querySelectorAll('[data-motion-ghost]').length;
    cancelVisualMotion(host);
    return { before, after: host.querySelectorAll('[data-motion-ghost]').length, animations: host.getAnimations({ subtree: true }).length };
  });
  expect(cleaned).toEqual({ before: 1, after: 0, animations: 0 });
});

test('interrupted disappearance: returning IDs resume from their visible opacity', async ({ page }) => {
  await open(page, '3-5-animated-diagrams');
  const figure = diagram(page, 1);
  await figure.locator('[data-diagram-step="1"]').click();
  const departing = figure.locator('[data-motion-ghost]');
  await expect(departing).toHaveCount(1);
  await seek(figure, 80);
  const opacity = await numericStyle(departing, 'opacity');
  expect(opacity).toBeGreaterThan(0);
  expect(opacity).toBeLessThan(1);
  await figure.locator('[data-diagram-step="-1"]').click();
  const returning = key(figure, 'element:removed');
  await expect(returning).toBeVisible();
  expect(await numericStyle(returning, 'opacity')).toBeCloseTo(opacity, 2);
  await seek(figure, 120);
  expect(await numericStyle(returning, 'opacity')).toBeGreaterThan(opacity);
  await finish(figure);
  await expect(figure.locator('[data-motion-ghost]')).toHaveCount(0);
  expect(await numericStyle(returning, 'opacity')).toBe(1);
});
