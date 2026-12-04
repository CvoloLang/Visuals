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
  const originalAttribute = Number(await bar.getAttribute('width'));
  await choose(figure, 'type', 0);
  await expect.poll(async () => Number(await bar.getAttribute('width'))).toBeGreaterThan(originalAttribute + 1);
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
  await seek(page.locator('.book-diagram-scroll').last(), 100);
  const edgeOpacity = await page.evaluate(() => Number(getComputedStyle(window.motionFixture.host.querySelector('[data-visual-edge]')).opacity));
  expect(edgeOpacity).toBeLessThan(1);
  expect(edgeOpacity).toBeGreaterThanOrEqual(.82);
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
  await page.clock.runFor(420);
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

/** Read actual displayed bounds in SVG coordinates, including CSS motion.
 * Page scrolling must not affect assertions about an object's position. */
async function displayedBox(locator) {
  return locator.evaluate(node => {
    const rect = node.getBoundingClientRect();
    const matrix = node.ownerSVGElement.getScreenCTM();
    const inverse = new DOMMatrix([matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f]).inverse();
    const a = new DOMPoint(rect.left, rect.top).matrixTransform(inverse);
    const b = new DOMPoint(rect.right, rect.bottom).matrixTransform(inverse);
    return { x: a.x, y: a.y, right: b.x, bottom: b.y };
  });
}

function expectSamePosition(actual, expected) {
  expect(actual.x).toBeCloseTo(expected.x, 0);
  expect(actual.y).toBeCloseTo(expected.y, 0);
}

test('semantic move: ownership leaves the source and an interrupted reverse continues from the displayed position', async ({ page }, testInfo) => {
  await open(page, '3-9-visual-interactions');
  const figure = diagram(page, 3);
  const source = key(figure, 'element:source').locator('rect');
  const destination = key(figure, 'element:destination').locator('rect');
  const start = await displayedBox(source);
  expect(await figure.evaluate(node => node.getAnimations({ subtree: true }).length)).toBe(0);
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(destination).toHaveCount(1);
  await expect(source).toHaveCount(0);
  await expect(figure.locator('[data-motion-ghost]')).toHaveCount(0);
  expectSamePosition(await displayedBox(destination), start);
  const target = Number(await destination.getAttribute('x'));
  await seek(figure, 100);
  const middle = await displayedBox(destination);
  expect(middle.x).toBeGreaterThan(start.x);
  expect(middle.x).toBeLessThan(target);
  await capture(figure, testInfo, 'transfer-midpoint');
  await figure.locator('[data-diagram-step="-1"]').click();
  await expect(source).toHaveCount(1);
  await expect(destination).toHaveCount(0);
  expectSamePosition(await displayedBox(source), middle);
  await finish(figure);
  expectSamePosition(await displayedBox(source), start);
  await expect(figure.locator('[data-motion-ghost]')).toHaveCount(0);
});

test('semantic copy: the source remains while a separate destination travels into place', async ({ page }, testInfo) => {
  await open(page, '3-9-visual-interactions');
  const figure = diagram(page, 4);
  const source = key(figure, 'element:original').locator('rect');
  const copy = key(figure, 'element:copy').locator('rect');
  const start = await displayedBox(source);
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(copy).toHaveCount(1);
  expectSamePosition(await displayedBox(copy), start);
  expectSamePosition(await displayedBox(source), start);
  await seek(figure, 100);
  expect((await displayedBox(copy)).x).toBeGreaterThan(start.x);
  expectSamePosition(await displayedBox(source), start);
  await capture(figure, testInfo, 'copy-midpoint');
  await finish(figure);
  expect(await numericStyle(copy, 'x')).toBeCloseTo(Number(await copy.getAttribute('x')), 0);
  await expect(figure.locator('[data-motion-ghost]')).toHaveCount(0);
});

test('semantic swap: unequal-height sorting blocks travel through separate lanes', async ({ page }, testInfo) => {
  await open(page, '3-9-visual-interactions');
  const figure = diagram(page, 1);
  const a = key(figure, 'element:item-4').locator('rect');
  const b = key(figure, 'element:item-2').locator('rect');
  const beforeA = await displayedBox(a);
  const beforeB = await displayedBox(b);
  expect(beforeA.x).toBeLessThan(beforeB.x);
  await figure.locator('[data-diagram-step="1"]').click();
  await expect.poll(async () => Number(await a.getAttribute('x'))).toBeGreaterThan(beforeA.x);
  expectSamePosition(await displayedBox(a), beforeA);
  expectSamePosition(await displayedBox(b), beforeB);
  await seek(figure, 200);
  const middleA = await displayedBox(a), middleB = await displayedBox(b);
  expect(middleA.x).toBeGreaterThan(beforeA.x);
  expect(middleB.x).toBeLessThan(beforeB.x);
  expect(middleA.bottom).toBeLessThan(middleB.y);
  await capture(figure, testInfo, 'swap-midpoint');
  await finish(figure);
  expect((await displayedBox(a)).x).toBeGreaterThan((await displayedBox(b)).x);
  expect((await displayedBox(a)).y).toBeCloseTo(beforeA.y, 0);
});

test('semantic reveal: children enter from their parent direction and retain final geometry', async ({ page }, testInfo) => {
  await open(page, '3-9-visual-interactions');
  const figure = diagram(page, 2);
  const toggle = figure.locator('input[data-diagram-control="expanded"]');
  const child = key(figure, 'element:b');
  await toggle.uncheck();
  await expect(child).toHaveCount(0);
  await finish(figure);
  await expect(figure.locator('[data-motion-ghost]')).toHaveCount(0);
  await toggle.check();
  await expect(child).toHaveCount(1);
  expect(await numericStyle(child, 'opacity')).toBeLessThan(.05);
  const initial = await displayedBox(child.locator('rect'));
  const targetY = Number(await child.locator('rect').getAttribute('y'));
  expect(initial.y).toBeLessThan(targetY);
  await seek(figure, 120);
  expect(await numericStyle(child, 'opacity')).toBeGreaterThan(.1);
  expect((await displayedBox(child.locator('rect'))).y).toBeGreaterThan(initial.y);
  await capture(figure, testInfo, 'reveal-midpoint');
  await finish(figure);
  expect(await numericStyle(child.locator('rect'), 'y')).toBeCloseTo(targetY, 0);
});

test('semantic flow: pulse follows the routed edge, cancels cleanly and is not exported', async ({ page }, testInfo) => {
  await open(page, '3-9-visual-interactions');
  const figure = diagram(page, 5);
  const pulse = figure.locator('[data-motion-flow]');
  await expect(pulse).toHaveCount(0);
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(pulse).toHaveCount(1);
  await expect(pulse).toHaveAttribute('aria-hidden', 'true');
  expect(await numericStyle(pulse, 'opacity')).toBe(0);
  const route = figure.locator('[data-visual-edge="source:parser:0"]');
  const points = (await route.getAttribute('data-visual-flow-path')).split(' ').map(value => value.split(',').map(Number));
  await seek(figure, 610);
  const actual = await pulse.evaluate(node => {
    const matrix = new DOMMatrix(getComputedStyle(node).transform);
    return { x: matrix.e, y: matrix.f };
  });
  const first = points[0], last = points.at(-1);
  expect(actual.x).toBeCloseTo((first[0] + last[0]) / 2, 1);
  expect(actual.y).toBeCloseTo((first[1] + last[1]) / 2, 1);
  expect(await numericStyle(pulse, 'opacity')).toBeGreaterThan(.9);
  await capture(figure, testInfo, 'flow-midpoint');
  const href = await figure.locator('[data-diagram-export="light"]').getAttribute('href');
  expect(decodeURIComponent(href)).not.toContain('data-visual-motion');
  expect(decodeURIComponent(href)).not.toContain('data-motion-flow');
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(figure.locator('[data-visual-edge="parser:analysis:0"]')).toHaveAttribute('data-visual-flow-path', /.+/);
  await expect(pulse).toHaveCount(1);
  await finish(figure);
  await expect(pulse).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await figure.locator('[data-diagram-step="-1"]').click();
  await expect(figure.locator('[data-visual-edge="source:parser:0"]')).toHaveAttribute('data-visual-flow-path', /.+/);
  await expect(pulse).toHaveCount(0);
});

test('semantic flow keyframes preserve bends and do not replay an unchanged entry', async ({ page }) => {
  await open(page, '3-9-visual-interactions');
  const result = await page.evaluate(async () => {
    const { flowFrames } = await import('/packages/visuals/src/motion/semantic.ts');
    const { replaceVisualSvg, cancelVisualMotion } = await import('/packages/visuals/src/motion.ts');
    const host = document.createElement('div');
    host.className = 'book-diagram-scroll';
    document.body.append(host);
    const make = active => '<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"' +
      (active ? ' data-visual-motion=\'[{"kind":"flow","from":"a","to":"b"}]\'' : '') +
      '><g data-visual-edge="a:b:0" data-visual-flow-path="20,20 60,20 60,80"><polyline points="20,20 60,20 60,80" fill="none" stroke="red"/></g></svg>';
    host.innerHTML = make(false);
    replaceVisualSvg(host, make(true));
    const activated = host.querySelectorAll('[data-motion-flow]').length;
    const frames = flowFrames(host.querySelector('[data-visual-edge]'));
    replaceVisualSvg(host, make(true));
    const repeated = host.querySelectorAll('[data-motion-flow]').length;
    replaceVisualSvg(host, make(false));
    replaceVisualSvg(host, make(true));
    const reactivated = host.querySelectorAll('[data-motion-flow]').length;
    cancelVisualMotion(host);
    const cleaned = host.querySelectorAll('[data-motion-flow]').length;
    host.remove();
    return { activated, repeated, reactivated, cleaned, bend: frames.find(frame => frame.offset === .4)?.transform };
  });
  expect(result).toEqual({ activated: 1, repeated: 0, reactivated: 1, cleaned: 0, bend: 'translate(60px,20px)' });
});

test('FIFO identity: removing the first of two equal values preserves the other request', async ({ page }) => {
  await open(page, '3-12-collection-simulations');
  const figure = diagram(page, 4);
  const first = key(figure, 'element:request-a').locator('rect');
  const second = key(figure, 'element:request-b').locator('rect');
  const processed = key(figure, 'element:processed-a').locator('rect');
  const startA = await displayedBox(first);
  const startB = await displayedBox(second);
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(processed).toHaveCount(1);
  await expect(first).toHaveCount(0);
  expectSamePosition(await displayedBox(processed), startA);
  expectSamePosition(await displayedBox(second), startB);
  await seek(figure, 120);
  expect((await displayedBox(processed)).y).toBeGreaterThan(startA.y);
  expect((await displayedBox(second)).x).toBeLessThan(startB.x);
  await finish(figure);
  await expect(key(figure, 'element:request-b')).toContainText('B: 7');
  await expect(key(figure, 'element:processed-a')).toContainText('A: 7');
});

test('AST height follows growth, shrink and interrupted transitions without stretching SVG', async ({ page }, testInfo) => {
  await open(page, '3-9-visual-interactions');
  const figure = diagram(page, 2);
  const host = figure.locator('.book-diagram-scroll');
  const svg = host.locator('svg');
  const toggle = figure.locator('input[data-diagram-control="expanded"]');
  const expanded = await numericStyle(host, 'height');
  await toggle.uncheck();
  await expect(key(figure, 'element:b')).toHaveCount(0);
  await expect(host).toHaveAttribute('data-motion-height', '');
  const collapsed = await numericStyle(svg, 'height');
  expect(collapsed).toBeLessThan(expanded);
  expect(await numericStyle(host, 'height')).toBeCloseTo(expanded, 0);
  await seek(figure, 100);
  const middle = await numericStyle(host, 'height');
  expect(middle).toBeLessThan(expanded);
  expect(middle).toBeGreaterThan(collapsed);
  expect(await numericStyle(svg, 'height')).toBeCloseTo(collapsed, 0);
  await toggle.check();
  await expect(key(figure, 'element:b')).toHaveCount(1);
  expect(await numericStyle(host, 'height')).toBeCloseTo(middle, 0);
  await seek(figure, 120);
  expect(await numericStyle(host, 'height')).toBeGreaterThan(middle);
  await capture(figure, testInfo, 'height-midpoint');
  await finish(figure);
  await expect(host).not.toHaveAttribute('data-motion-height', '');
  expect(await numericStyle(host, 'height')).toBeCloseTo(expanded, 0);
  expect(await host.evaluate(node => node.style.height)).toBe('');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toggle.uncheck();
  await expect(key(figure, 'element:b')).toHaveCount(0);
  await expect(host).not.toHaveAttribute('data-motion-height', '');
  expect(await numericStyle(host, 'height')).toBeCloseTo(collapsed, 0);
});

test('AST expression code fades only changed text and settles before geometry', async ({ page }) => {
  await open(page, '3-8-visual-components');
  const figure = diagram(page, 2);
  const source = key(figure, 'element:source');
  await choose(figure, 'expression', 1);
  await expect(source).toContainText('(a + b) * c');
  const fades = await source.evaluate(node => Array.from(node.querySelectorAll('text')).flatMap(text =>
    text.getAnimations().filter(animation => animation.effect.getKeyframes().some(frame => frame.opacity !== undefined))
      .map(animation => ({ duration: animation.effect.getTiming().duration, text: text.textContent }))));
  expect(fades).toEqual([{ duration: 220, text: expect.stringContaining('(a + b) * c') }]);
  await seek(figure, 220);
  expect(await source.evaluate(node => Array.from(node.querySelectorAll('text')).every(text => Number(getComputedStyle(text).opacity) === 1))).toBe(true);
  await finish(figure);
});

test('motion starts and stops gently rather than launching a block at full speed', async ({ page }) => {
  await open(page, '3-9-visual-interactions');
  const figure = diagram(page, 3);
  const start = await displayedBox(key(figure, 'element:source').locator('rect'));
  await figure.locator('[data-diagram-step="1"]').click();
  const target = key(figure, 'element:destination').locator('rect');
  await expect(target).toHaveCount(1);
  const end = Number(await target.getAttribute('x'));
  const distance = end - start.x;
  await seek(figure, 40);
  const early = (await displayedBox(target)).x - start.x;
  expect(early / distance).toBeLessThan(.05);
  expect(early).toBeGreaterThan(0);
  await seek(figure, 200);
  const middle = (await displayedBox(target)).x - start.x;
  expect(middle / distance).toBeCloseTo(.5, 1);
  await seek(figure, 360);
  expect((end - (await displayedBox(target)).x) / distance).toBeLessThan(.05);
  await finish(figure);
  expect(await numericStyle(target, 'x')).toBeCloseTo(end, 0);
});

test('FIFO dequeue preserves the identity and displayed position of equal values', async ({ page }) => {
  await open(page, '3-12-collection-simulations');
  const figure = diagram(page, 2);
  const action = id => figure.locator('[data-diagram-action="' + id + '"]');
  for (let index = 0; index < 3; index++) {
    await action('enqueue').click();
    await expect(key(figure, 'element:queue-' + (index + 3))).toHaveCount(1);
    await finish(figure);
  }
  for (let index = 0; index < 3; index++) {
    await action('dequeue').click();
    await expect(key(figure, 'element:queue-' + index)).toHaveCount(0);
    await finish(figure);
  }
  const retained = key(figure, 'element:queue-4').locator('rect');
  const before = await displayedBox(retained);
  await action('dequeue').click();
  await expect(key(figure, 'element:queue-3')).toHaveCount(0);
  await expect(key(figure, 'element:queue-4')).toContainText('40');
  expectSamePosition(await displayedBox(retained), before);
  await seek(figure, 200);
  expect((await displayedBox(retained)).x).toBeLessThan(before.x);
  await finish(figure);
  await expect(figure.locator('[data-motion-ghost]')).toHaveCount(0);
});

test('memory orientation changes preserve segment identity and the byte ratios', async ({ page }) => {
  await open(page, '3-6-memory-visualizations');
  const figure = diagram(page, 2);
  const host = figure.locator('.book-diagram-scroll');
  const tag = key(figure, 'segment:layout:tag').locator('rect');
  const value = key(figure, 'segment:layout:value').locator('rect');
  const before = await numericStyle(host, 'height');
  expect(Number(await value.getAttribute('height'))).toBe(4 * Number(await tag.getAttribute('height')));
  await choose(figure, 'orientation', 0);
  await expect(value).toHaveAttribute('width', '96');
  await expect(tag).toHaveAttribute('width', '24');
  await expect(host).toHaveAttribute('data-motion-height', '');
  expect(await numericStyle(host, 'height')).toBeCloseTo(before, 0);
  await finish(figure);
  expect(await numericStyle(host, 'height')).toBeLessThan(before);
  await expect(host).not.toHaveAttribute('data-motion-height', '');
  await expect(figure.locator('[data-motion-ghost]')).toHaveCount(0);
});

test('obsolete edges disappear before the node movement finishes', async ({ page }) => {
  await open(page, '3-5-animated-diagrams');
  const host = page.locator('#edge-exit-fixture');
  await page.evaluate(async () => {
    const { replaceVisualSvg } = await import('/packages/visuals/src/motion.ts');
    const host = document.createElement('div');
    host.id = 'edge-exit-fixture';
    host.className = 'book-diagram-scroll';
    document.body.append(host);
    const svg = (x, edge) => '<svg width="300" height="200" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">' +
      '<g data-visual-key="element:a"><rect x="' + x + '" y="20" width="50" height="20"/></g>' +
      (edge ? '<g data-visual-edge="a:b:0"><polyline points="70,30 200,30" fill="none" stroke="red"/></g>' : '') + '</svg>';
    host.innerHTML = svg(20, true);
    replaceVisualSvg(host, svg(180, false));
  });
  const old = host.locator('[data-motion-edge-exit]');
  const node = host.locator('[data-visual-key="element:a"] rect');
  await expect(old).toHaveCount(1);
  await seek(host, 50);
  expect(await numericStyle(old, 'opacity')).toBeLessThan(.4);
  // A paused animation does not dispatch finish merely by seeking past
  // its active interval. Verify the duration and finish only the old edge.
  expect(await old.evaluate(node => node.getAnimations()[0].effect.getTiming().duration)).toBe(100);
  await seek(host, 99);
  expect(await numericStyle(old, 'opacity')).toBeLessThan(.02);
  await old.evaluate(node => node.getAnimations().forEach(animation => animation.finish()));
  await expect(old).toHaveCount(0);
  expect(await numericStyle(node, 'x')).toBeLessThan(180);
  await finish(host);
  expect(await numericStyle(node, 'x')).toBe(180);
});

test('call stack: internal group grows and shrinks with its frames', async ({ page }, testInfo) => {
  await open(page, '3-14-algorithm-traces');
  const figure = diagram(page, 2);
  const group = key(figure, 'element:call-stack-frame');
  const frame = group.locator('rect');
  const header = group.locator('text');
  const start = await numericStyle(frame, 'height');
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(key(figure, 'element:process')).toHaveCount(1);
  const expanded = Number(await frame.getAttribute('height'));
  expect(expanded).toBeGreaterThan(start);
  expect(await numericStyle(frame, 'height')).toBeCloseTo(start, 0);
  await seek(figure, 200);
  expect(await numericStyle(frame, 'height')).toBeGreaterThan(start);
  expect(await numericStyle(frame, 'height')).toBeLessThan(expanded);
  expect(await header.evaluate(node => {
    const value = getComputedStyle(node).transform;
    const matrix = new DOMMatrix(value === 'none' ? undefined : value);
    return [matrix.a, matrix.d];
  })).toEqual([1, 1]);
  await capture(figure, testInfo, 'call-stack-growth-midpoint');
  await finish(figure);
  expect(await numericStyle(frame, 'height')).toBeCloseTo(expanded, 0);

  await figure.locator('[data-diagram-step="-1"]').click();
  await expect(key(figure, 'element:process')).toHaveCount(0);
  expect(await numericStyle(frame, 'height')).toBeCloseTo(expanded, 0);
  await seek(figure, 200);
  const shrinking = await numericStyle(frame, 'height');
  expect(shrinking).toBeGreaterThan(start);
  expect(shrinking).toBeLessThan(expanded);
  // Reverse while the internal frame is still shrinking.
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(key(figure, 'element:process')).toHaveCount(1);
  expect(await numericStyle(frame, 'height')).toBeCloseTo(shrinking, 0);
  await finish(figure);
  expect(await numericStyle(frame, 'height')).toBeCloseTo(expanded, 0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await figure.locator('[data-diagram-step="-1"]').click();
  await expect(key(figure, 'element:process')).toHaveCount(0);
  expect(await numericStyle(frame, 'height')).toBeCloseTo(start, 0);
  expect(await frame.evaluate(node => node.getAnimations().length)).toBe(0);
});

test('horizontal vector paths retain identity and move through intermediate frames', async ({ page }) => {
  await open(page, '3-15-coordinate-geometry');
  const figure = diagram(page, 1);
  const marker = key(figure, 'element:moving-line');
  const path = marker.locator('path[data-vector-shape]');
  const position = () => path.evaluate(node => {
    const rect = node.getBoundingClientRect();
    const svg = node.ownerSVGElement;
    const matrix = svg.getScreenCTM();
    return new DOMPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
      .matrixTransform(matrix.inverse()).y;
  });
  const before = await position();
  const original = await path.getAttribute('d');
  const exportSvg = async () => decodeURIComponent((await figure.locator('[data-diagram-export="light"]').getAttribute('href')).split(',')[1]);
  const exportedY = svg => Number(svg.match(/<path data-vector-shape="" d="M [\d.]+ ([\d.]+) L /)[1]);
  const originalExportY = exportedY(await exportSvg());
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(path).not.toHaveAttribute('d', original);
  expect(await position()).toBeCloseTo(before, 0);
  await seek(figure, 200);
  const middle = await position();
  expect(middle).toBeGreaterThan(before + 10);
  expect(middle).toBeLessThan(before + 90);
  await finish(figure);
  expect(await position()).toBeCloseTo(before + 100, 0);
  await marker.focus();
  await marker.press('Enter');
  await expect(marker).toHaveAttribute('aria-pressed', 'true');
  const svg = await exportSvg();
  expect(svg).not.toContain('data-visual-inspect');
  // Portable SVG includes its own title, so compare displacement within
  // that viewport instead of comparing absolute embedded coordinates.
  expect(exportedY(svg) - originalExportY).toBe(100);
});

test('compatible cubic connections interpolate, reverse and settle without stale paths', async ({ page }) => {
  await open(page, '3-16-connection-geometry');
  await page.clock.install();
  const initial = await page.evaluate(async () => {
    const { replaceVisualSvg, cancelVisualMotion } = await import('/packages/visuals/src/motion.ts');
    const host = document.createElement('div');
    host.className = 'book-diagram-scroll';
    document.body.append(host);
    const svg = y => '<svg width="300" height="200" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">' +
      '<g data-visual-edge="a:b:0"><path d="M 20 20 C 100 20 120 ' + y + ' 240 ' + y + '" fill="none" stroke="red"/></g></svg>';
    host.innerHTML = svg(60);
    replaceVisualSvg(host, svg(140));
    window.curveFixture = { host, svg, replaceVisualSvg, cancelVisualMotion };
    return host.querySelector('path').getPointAtLength(host.querySelector('path').getTotalLength()).y;
  });
  expect(initial).toBeCloseTo(60, 1);
  await page.clock.runFor(180);
  const middle = await page.evaluate(() => {
    const path = window.curveFixture.host.querySelector('path');
    return path.getPointAtLength(path.getTotalLength()).y;
  });
  expect(middle).toBeGreaterThan(60);
  expect(middle).toBeLessThan(140);
  const interrupted = await page.evaluate(() => {
    const { host, svg, replaceVisualSvg } = window.curveFixture;
    // Measure and interrupt in the same browser task, before another
    // requestAnimationFrame callback can advance the path.
    const before = host.querySelector('path');
    const y = before.getPointAtLength(before.getTotalLength()).y;
    replaceVisualSvg(host, svg(60));
    const path = host.querySelector('path');
    return { before: y, y: path.getPointAtLength(path.getTotalLength()).y, ghosts: host.querySelectorAll('[data-motion-edge-exit]').length };
  });
  expect(interrupted.y).toBeCloseTo(interrupted.before, 1);
  expect(interrupted.ghosts).toBe(0);
  await page.clock.runFor(450);
  const final = await page.evaluate(() => {
    const { host, cancelVisualMotion } = window.curveFixture;
    const d = host.querySelector('path').getAttribute('d');
    cancelVisualMotion(host);
    host.remove();
    return d;
  });
  expect(final).toBe('M 20 20 C 100 20 120 60 240 60');
});

test('cubic flow samples its curve and exports the final state', async ({ page }) => {
  await open(page, '3-16-connection-geometry');
  const figure = diagram(page, 1);
  await figure.locator('[data-diagram-step="1"]').click();
  const edge = figure.locator('[data-visual-edge="from:to:0"]');
  const pulse = figure.locator('[data-motion-flow]');
  await expect(pulse).toHaveCount(1);
  const samples = (await edge.getAttribute('data-visual-flow-path')).split(' ').map(value => value.split(',').map(Number));
  expect(samples).toHaveLength(33);
  const [first, last] = [samples[0], samples.at(-1)];
  expect(samples[16][0]).toBeCloseTo((first[0] + last[0]) / 2, 1);
  expect(samples[16][1]).toBeCloseTo((first[1] + last[1]) / 2, 1);
  await seek(figure, 610);
  const actual = await pulse.evaluate(node => {
    const matrix = new DOMMatrix(getComputedStyle(node).transform);
    return [matrix.e, matrix.f];
  });
  expect(actual[0]).toBeCloseTo(samples[16][0], 0);
  expect(actual[1]).toBeCloseTo(samples[16][1], 0);
  const href = await figure.locator('[data-diagram-export="light"]').getAttribute('href');
  const svg = decodeURIComponent(href.split(',')[1]);
  expect(svg).toMatch(/<path d="M [^"]+ C /);
  expect(svg).not.toContain('data-visual-flow-path');
  await finish(figure);
  await expect(pulse).toHaveCount(0);
});

test('changing donut shares never stretches sectors or retains zero-share ghosts', async ({ page }) => {
  await open(page, '3-18-radial-interval-charts');
  const figure = diagram(page, 1);
  const control = figure.locator('input[data-diagram-control="used"]');
  const used = key(figure, 'element:buffer-used');
  const free = key(figure, 'element:buffer-free');
  const transform = locator => locator.evaluate(node => getComputedStyle(node).transform);
  await control.fill('42');
  await expect(used).toHaveAttribute('data-visual-description', 'Used · 42 (42%)');
  for (const time of [0, 200, 399]) {
    await seek(figure, time);
    expect(await transform(used)).toBe('none');
    expect(await transform(free)).toBe('none');
  }
  await control.fill('100');
  await expect(used).toHaveAttribute('data-visual-description', 'Used · 100 (100%)');
  await expect(free).toHaveCount(0);
  await expect(figure.locator('[data-motion-ghost] path[data-vector-shape]')).toHaveCount(0);
  expect(await transform(used)).toBe('none');
  await control.fill('10');
  await expect(free).toHaveAttribute('data-visual-description', 'Free · 90 (90%)');
  expect(await numericStyle(free, 'opacity')).toBe(1);
  expect(await transform(free)).toBe('none');
  await finish(figure);
  await expect(figure.locator('[data-motion-ghost]')).toHaveCount(0);
});

test('proportional arc movement retains its circular shape and stable transition', async ({ page }) => {
  await open(page, '3-15-coordinate-geometry');
  await page.evaluate(async () => {
    const { replaceVisualSvg } = await import('/packages/visuals/src/motion.ts');
    const host = document.createElement('div');
    host.id = 'arc-motion-fixture';
    host.className = 'book-diagram-scroll';
    document.body.append(host);
    const svg = (x, radius) => '<svg width="300" height="200" viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg">' +
      '<g data-visual-key="element:arc"><path data-vector-shape="" d="M ' + x + ' 20 A ' + radius + ' ' + radius +
      ' 0 0 1 ' + (x + radius) + ' ' + (20 + radius) + '" fill="none" stroke="red"/></g></svg>';
    host.innerHTML = svg(20, 40);
    replaceVisualSvg(host, svg(100, 60));
  });
  const host = page.locator('#arc-motion-fixture');
  const arc = key(host, 'element:arc');
  const scale = () => arc.evaluate(node => {
    const value = getComputedStyle(node).transform;
    const matrix = new DOMMatrix(value === 'none' ? undefined : value);
    return [matrix.a, matrix.d];
  });
  await seek(host, 0);
  const initial = await scale();
  expect(initial[0]).toBeCloseTo(2 / 3, 2);
  expect(initial[1]).toBeCloseTo(initial[0], 2);
  await seek(host, 200);
  const middle = await scale();
  expect(middle[0]).toBeGreaterThan(initial[0]);
  expect(middle[0]).toBeLessThan(1);
  expect(middle[1]).toBeCloseTo(middle[0], 2);
  await finish(host);
  expect(await scale()).toEqual([1, 1]);
});

test('function plot interpolates actual samples and continues from an interrupted curve', async ({ page }) => {
  await open(page, '3-17-cartesian-charts');
  await page.clock.install();
  const figure = diagram(page, 4);
  const series = key(figure, 'element:function-plot-wave');
  const path = series.locator('path');
  const control = figure.locator('input[data-diagram-control="amplitude"]');
  const coords = async () => (await path.getAttribute('d')).replace(/[MLZ]/g, ' ').trim().split(/\s+/).map(Number);
  const original = await coords();
  await control.fill('2');
  await page.clock.runFor(160);
  const middle = await coords();
  expect(middle).toHaveLength(original.length);
  expect(await series.evaluate(node => getComputedStyle(node).transform)).toBe('none');
  // All samples, not just the bounds or endpoints, must interpolate.
  const delta = middle[3] - original[3];
  expect(Math.abs(delta)).toBeGreaterThan(.1);
  await page.clock.runFor(450);
  const final = await coords();
  expect(Math.abs(final[3] - original[3])).toBeGreaterThan(Math.abs(delta));
  expect(final[2]).toBeCloseTo(original[2], 4);
  await control.fill('1');
  await page.clock.runFor(160);
  const returning = await coords();
  expect(returning[3]).toBeGreaterThan(Math.min(final[3], original[3]));
  expect(returning[3]).toBeLessThan(Math.max(final[3], original[3]));
  await control.fill('2');
  await page.clock.runFor(32);
  const interrupted = await coords();
  expect(Math.abs(interrupted[3] - returning[3])).toBeLessThan(Math.abs(final[3] - returning[3]));
  await page.clock.runFor(450);
  expect(await coords()).toEqual(final);
  await figure.locator('[data-diagram-action="reset"]').click();
  await page.clock.runFor(450);
  expect(await coords()).toEqual(original);
});

test('sequence pulses follow both directions and restart on manual step changes', async ({ page }) => {
  await open(page, '3-20-visual-gallery');
  const figure = diagram(page, 1);
  const pulse = figure.locator('[data-motion-flow]');
  await expect(pulse).toHaveCount(0);
  for (const [step, direction] of [[1, 1], [2, 1], [1, -1]]) {
    await figure.locator('[data-diagram-step="' + direction + '"]').click();
    const edge = figure.locator('[data-visual-edge="msg-' + step + '-a:msg-' + step + '-b:0"]');
    await expect(edge).toHaveAttribute('data-visual-flow-path', /\d/);
    await expect(pulse).toHaveCount(1);
    expect(await pulse.evaluate(node => node.getAnimations()[0].effect.getTiming().delay)).toBe(0);
    const route = (await edge.getAttribute('data-visual-flow-path')).split(' ').map(value => value.split(',').map(Number));
    const position = () => pulse.evaluate(node => {
      const matrix = new DOMMatrix(getComputedStyle(node).transform);
      return [matrix.e, matrix.f];
    });
    await seek(figure, 0);
    expect((await position())[0]).toBeCloseTo(route[0][0], 0);
    await seek(figure, 210);
    const middle = await position();
    expect(middle[0]).toBeCloseTo((route[0][0] + route.at(-1)[0]) / 2, 0);
    expect(middle[1]).toBeCloseTo(route[0][1], 0);
  }
  await finish(figure);
  await expect(pulse).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(figure.locator('[data-visual-edge="msg-2-a:msg-2-b:0"]')).toHaveAttribute('data-visual-flow-path', /\d/);
  await expect(pulse).toHaveCount(0);
});
