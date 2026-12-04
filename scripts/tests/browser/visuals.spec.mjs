import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const guide = '/en/main/docs/authoring/03-visuals/';
const figure = (page, index) => page.locator('.book-diagram').nth(index);
const svg = diagram => diagram.locator('.book-diagram-scroll > svg');
const action = (diagram, id) => diagram.locator('[data-diagram-action="' + id + '"]');
async function openBook(page, article) {
  await page.goto(guide + article);
  await expect(page.locator('article[data-visuals-ready]')).toBeVisible({ timeout: 15000 });
}

const variable = id => ({ $var: id });
const op = (operator, ...args) => ({ $op: operator, args });
const label = (prefix, value) => ({ $concat: [prefix, value] });

let directory;
let fixtureUrl;

test.beforeEach(async ({ page }, testInfo) => {
  page.on('pageerror', error => {
    void testInfo.attach('page-error', { body: error.stack ?? error.message, contentType: 'text/plain' });
    console.error('Browser error:', error.message);
  });
});

test.beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'cvolo-visuals-'));
  const documents = [
    {
      title: 'Controls',
      controls: [
        { kind: 'toggle', id: 'enabled', label: 'Enabled', default: false },
        { kind: 'number', id: 'count', label: 'Count', min: 1, max: 3, default: 1, visibleWhen: variable('enabled'), enabledWhen: variable('enabled') }
      ],
      body: { kind: 'node', id: 'counter', title: label('Count: ', variable('count')), description: 'Current count' }
    },
    {
      title: 'Steps',
      controls: [{ kind: 'steps', id: 'step', label: 'Step', default: 0, playback: { interval: 400 },
        options: [0, 1, 2].map(value => ({ label: String(value), value })) }],
      body: { kind: 'node', id: 'stepNode', title: label('Step: ', variable('step')),
        width: op('add', 100, op('mul', variable('step'), 40)), description: 'Stable node',
        inspector: { source: { block: 'sample', from: 1, to: 1 } } }
    },
    {
      title: 'Fields',
      controls: [{ kind: 'fields', id: 'fields', label: 'Fields', types: [
        { name: 'byte', size: 1, alignment: 1 }, { name: 'int', size: 4, alignment: 4 }
      ], default: [{ name: 'a', type: 'byte' }, { name: 'b', type: 'int' }] }],
      body: { kind: 'memory-layout', segments: { $layout: { $fields: 'fields' }, pick: 'segments' } }
    },
    {
      title: 'Array',
      controls: [{ kind: 'array', id: 'array', label: 'Array', default: [Array.from({ length: 15 }, (_, i) => i)] }],
      body: { $numbers: 'array', pick: 'grid' }
    },
    {
      title: 'Bits',
      controls: [{ kind: 'bits', id: 'mask', label: 'Mask', count: 4 }],
      body: { kind: 'node', title: { $mask: 'mask', pick: 'binary' } }
    }
  ];
  const fence = String.fromCharCode(96).repeat(3);
  const markdown = [fence + 'text visual-id=sample', 'sample source', fence,
    ...documents.flatMap(document => [fence + 'diagram', JSON.stringify(document), fence])].join('\n');
  const source = join(directory, 'fixture.md');
  const output = join(directory, 'fixture.html');
  await writeFile(source, markdown);
  execFileSync(process.execPath, ['--experimental-strip-types', 'scripts/export-diagram-html.mjs', source, output, 'en'], { cwd: root, stdio: 'pipe' });
  fixtureUrl = pathToFileURL(output).href;
});

test.afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

test('Book: shared actions update both diagrams and respect collection boundaries', async ({ page }) => {
  await openBook(page, '3-7-state-and-actions');
  const stack = figure(page, 0);
  const summary = figure(page, 1);
  await expect(svg(stack)).toBeVisible();
  await expect(stack.locator('.book-diagram-controls')).not.toHaveAttribute('inert', '');
  await action(stack, 'push').click();
  await expect(svg(summary)).toContainText('100');
  await action(stack, 'pop').click();
  await expect(svg(summary)).toContainText('60');
  for (let i = 0; i < 3; i++) await action(stack, 'pop').click();
  await expect(action(stack, 'pop')).toBeDisabled();
});

test('Book: mobile navigation and diagram viewport stay within the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openBook(page, '3-13-layout-recipes');
  await expect(svg(figure(page, 0))).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
  await page.getByRole('button', { name: 'Contents', exact: true }).click();
  const navigation = page.getByRole('dialog', { name: 'Contents' });
  await expect(navigation).toBeVisible();
  await navigation.locator('a[href*="3-12-collection-simulations"]').click();
  await expect(page).toHaveURL(/3-12-collection-simulations/);
  await expect(navigation).toBeHidden();
  await expect(page.locator('article[data-visuals-ready]')).toBeVisible();
  await expect(action(figure(page, 0), 'add')).toBeVisible();
  await action(figure(page, 0), 'add').click();
  await expect(svg(figure(page, 0))).toContainText('40');
  await expect(svg(figure(page, 0))).toContainText('Count4');
});

test('standalone: native controls, focus, source dialog and current SVG export work offline', async ({ page, context }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(fixtureUrl);
  await context.setOffline(true);
  const diagram = figure(page, 0);
  const slot = diagram.locator('[data-diagram-control-slot="count"]');
  await expect(slot).toBeHidden();
  await diagram.locator('[data-diagram-control="enabled"]').check();
  await expect(slot).toBeVisible();
  const increment = slot.locator('[data-diagram-number-step="1"]');
  await increment.click();
  await increment.click();
  await expect(increment).toBeDisabled();
  await expect(svg(diagram)).toContainText('Count: 3');
  await expect(slot.locator('input')).toBeFocused();
  await diagram.locator('summary').click();
  const download = diagram.locator('[data-diagram-export="light"]');
  const href = await download.getAttribute('href');
  expect(decodeURIComponent(href)).toContain('Count: 3');
  await diagram.locator('[data-diagram-open-source]').click();
  await expect(diagram.locator('dialog')).toBeVisible();
  await expect(diagram.locator('[data-diagram-markdown]')).toContainText('"default":1');
  await page.keyboard.press('Escape');
  await expect(diagram.locator('dialog')).toBeHidden();
  await page.locator('[data-visual-theme]').click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  expect(errors).toEqual([]);
});

test('standalone: playback, stable selection and linked code survive redraw', async ({ page }) => {
  await page.goto(fixtureUrl);
  const diagram = figure(page, 1);
  const select = diagram.locator('select[data-diagram-control="step"]');
  const play = diagram.locator('[data-playback-action="play"]');
  const element = diagram.locator('[data-visual-key="element:stepNode"]');
  await element.focus();
  await page.keyboard.press('Enter');
  await expect(diagram.locator('[data-visual-inspector]')).toBeVisible();
  await expect(page.locator('[data-visual-code-line="1"]')).toHaveAttribute('data-visual-code-selected', '');
  await diagram.locator('[data-playback-action="last"]').click();
  await expect(select).toHaveValue('2');
  await expect(svg(diagram)).toContainText('Step: 2');
  await expect(element).toHaveAttribute('aria-pressed', 'true');
  await diagram.locator('[data-playback-action="first"]').click();
  await play.click();
  await expect(select).toHaveValue('2', { timeout: 5000 });
  await expect(play).toHaveAttribute('aria-pressed', 'false');
  await page.locator('[data-visual-code-line="1"]').click();
  await expect(element).toHaveAttribute('aria-pressed', 'true');
});

test('standalone: field reorder, array paging and mask editor keep validated state', async ({ page }) => {
  await page.goto(fixtureUrl);
  const fields = figure(page, 2);
  const handle = fields.locator('[data-field-row="0"] [data-field-drag]');
  await handle.focus();
  await page.keyboard.press('ArrowDown');
  await expect(fields.locator('[data-field-name]').first()).toHaveValue('b');
  await expect(fields.locator('[data-field-row="1"] [data-field-drag]')).toBeFocused();
  await fields.locator('[data-field-action="reset"]').click();
  await expect(fields.locator('[data-field-name]').first()).toHaveValue('a');
  const target = fields.locator('[data-field-row="1"]');
  await handle.scrollIntoViewIfNeeded();
  await target.scrollIntoViewIfNeeded();
  const from = await handle.boundingBox();
  const to = await target.boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(fields.locator('[data-field-name]').first()).toHaveValue('b');

  const array = figure(page, 3);
  await array.locator('[data-number-page="columns"][data-number-delta="1"]').click();
  await expect(svg(array)).toContainText('[12]');
  const cell = array.locator('[data-number-cell="0,12"]');
  await cell.fill('99');
  await cell.press('Tab');
  await expect(svg(array)).toContainText('99');
  const state = JSON.parse(await array.locator('[data-number-state]').inputValue());
  expect(state[0]).toHaveLength(15);
  expect(state[0][12]).toBe(99);

  const bits = figure(page, 4);
  await bits.locator('[data-mask-index="3"]').click();
  await expect(svg(bits)).toContainText('0b1000');
  await expect(bits.locator('[data-mask-index="3"]')).toHaveAttribute('aria-pressed', 'true');
});

test('server-rendered diagrams remain readable but their controls are inert without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(fixtureUrl);
    const diagram = figure(page, 0);
    await expect(svg(diagram)).toBeVisible();
    await expect(svg(diagram)).toContainText('Count: 1');
    await expect(diagram.locator('.book-diagram-controls')).toHaveAttribute('inert', '');
    await expect(diagram.locator('.book-diagram-controls')).toHaveAttribute('data-diagram-pending', '');
  } finally {
    await context.close();
  }
});

test('standalone: reduced motion and rapid changes keep the latest geometry and focus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(fixtureUrl);
  const diagram = figure(page, 1);
  const select = diagram.locator('select[data-diagram-control="step"]');
  const element = diagram.locator('[data-visual-key="element:stepNode"]');
  await element.focus();
  await select.evaluate(input => {
    // Programmatic updates model rapid playback or shared control changes.
    for (const index of [1, 0, 2]) {
      input.selectedIndex = index;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
  await expect(svg(diagram)).toContainText('Step: 2');
  await expect(element).toBeFocused();
  await expect(element.locator('rect')).toHaveAttribute('width', '180');
  expect(await svg(diagram).evaluate(node => node.getAnimations({ subtree: true }).length)).toBe(0);
});

async function openViewport(diagram) {
  await diagram.locator('.book-diagram-menu > summary').click();
  await diagram.locator('[data-diagram-viewport-action="open"]').click();
  await expect(diagram.locator('.book-diagram-view-controls')).toBeVisible();
}

const viewAction = (diagram, action) => diagram.locator('[data-diagram-viewport-action="' + action + '"]');

test('Book: zoom and drag pan a static architecture diagram without modifying the export', async ({ page }) => {
  await openBook(page, '3-13-layout-recipes');
  const diagram = figure(page, 0);
  const host = diagram.locator('.book-diagram-scroll');
  const exportLink = diagram.locator('[data-diagram-export="light"]');
  const original = await exportLink.getAttribute('href');
  await openViewport(diagram);
  const before = await svg(diagram).evaluate(node => node.getBoundingClientRect().width);
  await viewAction(diagram, 'in').click();
  await expect(diagram.locator('[data-diagram-zoom]')).toHaveText('125%');
  expect(await svg(diagram).evaluate(node => node.getBoundingClientRect().width)).toBeGreaterThan(before);
  for (let i = 0; i < 3; i++) await viewAction(diagram, 'in').click();
  await expect(diagram.locator('[data-diagram-zoom]')).toHaveText('250%');
  await host.scrollIntoViewIfNeeded();
  await host.evaluate(node => { node.scrollLeft = 0; node.scrollTop = 0; });
  const box = await host.boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + Math.min(box.height / 2, 150);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 100, y - 70, { steps: 8 });
  await page.mouse.up();
  const offsets = await host.evaluate(node => [node.scrollLeft, node.scrollTop]);
  expect(offsets[0]).toBeGreaterThan(50);
  expect(offsets[1]).toBeGreaterThan(30);
  await expect(host).not.toHaveAttribute('data-diagram-dragging', '');
  await host.focus();
  await host.press('ArrowRight');
  expect(await host.evaluate(node => node.scrollLeft)).toBeGreaterThan(offsets[0]);
  await host.press('0');
  await expect(diagram.locator('[data-diagram-zoom]')).toHaveText('100%');
  expect(await host.evaluate(node => node.scrollLeft)).toBe(0);
  await expect(exportLink).toHaveAttribute('href', original);
  await viewAction(diagram, 'close').click();
  await expect(diagram.locator('.book-diagram-view-controls')).toBeHidden();
  await expect(diagram).not.toHaveAttribute('data-diagram-explore', '');
  await expect(diagram.locator('.book-diagram-menu > summary')).toBeFocused();
});

test('standalone: zoom survives redraw, fullscreen retains interactive state and restores focus', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(fixtureUrl);
  const diagram = figure(page, 1);
  const host = diagram.locator('.book-diagram-scroll');
  const element = diagram.locator('[data-visual-key="element:stepNode"]');
  await openViewport(diagram);
  await viewAction(diagram, 'in').click();
  await viewAction(diagram, 'in').click();
  await expect(diagram.locator('[data-diagram-zoom]')).toHaveText('150%');
  await diagram.locator('[data-diagram-step="1"]').click();
  await expect(svg(diagram)).toContainText('Step: 1');
  await expect(diagram.locator('[data-diagram-zoom]')).toHaveText('150%');
  await expect.poll(() => host.evaluate(node => node.style.getPropertyValue('--diagram-zoom'))).toBe('1.5');
  const full = viewAction(diagram, 'fullscreen');
  await expect(full).toBeEnabled();
  await full.click();
  await expect.poll(() => diagram.evaluate(node => node.ownerDocument.fullscreenElement === node)).toBe(true);
  await expect(full).toHaveAttribute('aria-pressed', 'true');
  await diagram.locator('[data-diagram-step="1"]').click();
  await expect(svg(diagram)).toContainText('Step: 2');
  await element.focus();
  await element.press('Enter');
  await expect(element).toHaveAttribute('aria-pressed', 'true');
  await full.click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
  await expect(full).toHaveAttribute('aria-pressed', 'false');
  await expect(full).toBeFocused();
  await expect(svg(diagram)).toContainText('Step: 2');
  await expect(diagram.locator('[data-diagram-zoom]')).toHaveText('150%');
  await expect(element).toHaveAttribute('aria-pressed', 'true');
  const exported = decodeURIComponent(await diagram.locator('[data-diagram-export="light"]').getAttribute('href'));
  expect(exported).toContain('Step: 2');
  expect(exported).not.toContain('diagram-zoom');
});

test('Book: mobile viewer is bounded and closing restores the original responsive size mode', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openBook(page, '3-13-layout-recipes');
  const diagram = figure(page, 0);
  const host = diagram.locator('.book-diagram-scroll');
  const before = await svg(diagram).evaluate(node => node.getBoundingClientRect().width);
  await openViewport(diagram);
  for (let i = 0; i < 6; i++) await viewAction(diagram, 'in').click();
  await expect(diagram.locator('[data-diagram-zoom]')).toHaveText('400%');
  await expect(viewAction(diagram, 'in')).toBeDisabled();
  expect(await host.evaluate(node => node.scrollWidth)).toBeGreaterThan(await host.evaluate(node => node.clientWidth));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
  await viewAction(diagram, 'close').click();
  expect(await svg(diagram).evaluate(node => node.getBoundingClientRect().width)).toBeCloseTo(before, 0);
  await expect(diagram.locator('.book-diagram-view-controls')).toBeHidden();
});

test('Book: ring buffer wraps physical slots and hash probing prevents duplicates', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-14-algorithm-traces');
  const ring = figure(page, 0);
  const key = (diagram, id) => diagram.locator('[data-visual-key="element:' + id + '"]');
  for (let i = 0; i < 3; i++) await action(ring, 'enqueue').click();
  await expect(action(ring, 'enqueue')).toBeDisabled();
  await expect(key(ring, 'count-value')).toContainText('6');
  await expect(key(ring, 'tail-value')).toContainText('0');
  await action(ring, 'dequeue').click();
  await action(ring, 'enqueue').click();
  await expect(key(ring, 'ring-0')).toContainText('40');
  await expect(key(ring, 'head-value')).toContainText('1');
  await expect(key(ring, 'tail-value')).toContainText('1');
  const hash = figure(page, 1);
  await expect(key(hash, 'probe-count')).toContainText('3');
  await action(hash, 'insert').click();
  await expect(key(hash, 'bucket-2')).toContainText('10');
  await expect(key(hash, 'lookup-status')).toContainText('Key found');
  await expect(action(hash, 'insert')).toBeDisabled();
});

test('Book: call stack and BFS steps retain frames and visit the shared destination once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-14-algorithm-traces');
  const stack = figure(page, 2);
  const next = diagram => diagram.locator('[data-diagram-step="1"]');
  const key = (diagram, id) => diagram.locator('[data-visual-key="element:' + id + '"]');
  await next(stack).click();
  await next(stack).click();
  await expect(key(stack, 'read')).toBeVisible();
  await expect(key(stack, 'main')).toBeVisible();
  await next(stack).click();
  await expect(key(stack, 'read')).toHaveCount(0);
  await expect(key(stack, 'process')).toBeVisible();
  const graph = figure(page, 3);
  for (let i = 0; i < 6; i++) await next(graph).click();
  await expect(key(graph, 'visited')).toContainText('A B C D E F');
  await expect(key(graph, 'frontier')).toContainText('—');
  await expect(next(graph)).toBeDisabled();
});

test('List: click and keyboard select a cell for editing, and toggle selection off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-12-collection-simulations');
  const list = figure(page, 0);
  const cell = index => list.locator('[data-visual-key="element:slot-' + index + '"]');
  const value = list.locator('input[data-diagram-control="value"]');
  const index = list.locator('input[data-diagram-control="index"]');
  await cell(0).click();
  await expect(index).toHaveValue('0');
  await expect(value).toHaveValue('10');
  await expect(cell(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(cell(1)).toHaveAttribute('aria-pressed', 'false');
  await value.fill('77');
  await action(list, 'replace').click();
  await expect(cell(0)).toContainText('77');
  await expect(cell(1)).toContainText('20');
  await cell(0).click();
  await expect(index).toHaveValue('-1');
  await expect(cell(0)).toHaveAttribute('aria-pressed', 'false');
  await expect(action(list, 'replace')).toBeDisabled();
  await expect(action(list, 'remove')).toBeDisabled();
  await expect(action(list, 'insert')).toBeDisabled();
  await cell(2).focus();
  await cell(2).press('Enter');
  await expect(value).toHaveValue('30');
  await expect(cell(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(cell(2)).toBeFocused();
  await cell(2).press('Space');
  await expect(cell(2)).toHaveAttribute('aria-pressed', 'false');
  await expect(list.locator('[data-diagram-error]')).toBeHidden();
});

test('Cartesian charts render all four types and retain signed interactive values in export', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-17-cartesian-charts');
  await expect(page.locator('.book-diagram')).toHaveCount(5);
  await expect(svg(figure(page,0)).locator('[data-visual-key="element:timing-baseline"] path')).toHaveCount(1);
  const sample = figure(page,0).locator('[data-visual-key="element:timing-baseline-2"]');
  await expect(sample.locator('ellipse')).toHaveCount(1);
  await sample.click();
  await expect(sample).toHaveAttribute('data-visual-description', '4: 8');
  await expect(svg(figure(page,1)).locator('[data-visual-key="element:memory-allocated"] path')).toHaveCount(1);
  await expect(svg(figure(page,3)).locator('[data-visual-key^="element:latency-sample-"] ellipse')).toHaveCount(7);
  const bars = figure(page,2);
  const mark = bars.locator('[data-visual-key="element:budget-actual-1"]');
  const path = mark.locator('path');
  const initial = await path.getAttribute('d');
  const control = bars.locator('input[data-diagram-control="write"]');
  await control.fill('-4');
  await control.blur();
  await expect(mark).toHaveAttribute('data-visual-description', 'Write: -4');
  await expect(path).not.toHaveAttribute('d',initial);
  await mark.focus();
  await mark.press('Enter');
  await expect(mark).toHaveAttribute('aria-pressed','true');
  const exported = decodeURIComponent((await bars.locator('[data-diagram-export="light"]').getAttribute('href')).split(',')[1]);
  expect(exported).toContain('Write: -4');
  expect(exported).not.toContain('data-visual-key');
  expect(exported).not.toMatch(/NaN|Infinity/);
  await expect(bars.locator('[data-diagram-error]')).toBeHidden();
});

test('radial and interval charts update data, preserve identities and export the current state', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-18-radial-interval-charts');
  await expect(page.locator('.book-diagram')).toHaveCount(4);
  await expect(svg(figure(page,0)).locator('[data-visual-key^="element:memory-share-"] path')).toHaveCount(4);
  const donut = figure(page,1);
  const used = donut.locator('[data-visual-key="element:buffer-used"]');
  const free = donut.locator('[data-visual-key="element:buffer-free"]');
  const control = donut.locator('input[data-diagram-control="used"]');
  await control.fill('100');
  await expect(used).toHaveAttribute('data-visual-description', 'Used · 100 (100%)');
  await expect(free).toHaveCount(0);
  await expect(svg(donut)).toContainText('Free · 0 (0%)');
  await control.fill('25');
  await expect(free).toHaveAttribute('data-visual-description', 'Free · 75 (75%)');
  await free.focus();
  await free.press('Enter');
  await expect(free).toHaveAttribute('aria-pressed','true');
  const exported = decodeURIComponent((await donut.locator('[data-diagram-export="light"]').getAttribute('href')).split(',')[1]);
  expect(exported).toContain('Free · 75 (75%)');
  expect(exported).not.toContain('data-visual-key');

  const milestone = figure(page,2).locator('[data-visual-key="element:lifetime-release"]');
  await expect(milestone).toHaveAttribute('data-visual-description','68');
  const gantt = figure(page,3);
  const build = gantt.locator('[data-visual-key="element:plan-build"]');
  const testing = gantt.locator('[data-visual-key="element:plan-tests"]');
  const duration = gantt.locator('input[data-diagram-control="duration"]');
  const original = await testing.locator('path').getAttribute('d');
  await duration.fill('8');
  await duration.blur();
  await expect(build).toHaveAttribute('data-visual-description','3 – 11');
  await expect(testing).toHaveAttribute('data-visual-description','11 – 14');
  await expect(testing.locator('path')).not.toHaveAttribute('d',original);
  await expect(gantt.locator('[data-diagram-error]')).toBeHidden();
});

test('embedded images fit, inspect and decode in both portable formats offline', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-19-embedded-images');
  const cards = figure(page,0);
  const preview = figure(page,1);
  await expect(svg(cards).locator('image')).toHaveCount(2);
  await expect(svg(preview).locator('image')).toHaveAttribute('preserveAspectRatio','xMidYMid meet');
  await preview.locator('[data-diagram-step="1"]').click();
  await expect(svg(preview).locator('image')).toHaveAttribute('preserveAspectRatio','xMidYMid slice');
  await preview.locator('[data-diagram-step="1"]').click();
  await expect(svg(preview).locator('image')).toHaveAttribute('preserveAspectRatio','none');
  const forest = cards.locator('[data-visual-key="element:forest"]');
  await forest.focus();
  await forest.press('Enter');
  await expect(forest).toHaveAttribute('aria-pressed','true');

  const markdown = await readFile(join(root,'src/content/main/en/authoring/03-visuals/3-19-embedded-images.md'),'utf8');
  const authored = markdown.match(/\x60\x60\x60diagram\n([\s\S]*?)\n\x60\x60\x60/)[1];
  const temp = await mkdtemp(join(tmpdir(),'visuals-images-'));
  try {
    const input = join(temp,'images.json'), output = join(temp,'images.html');
    await writeFile(input,authored);
    execFileSync(process.execPath,['--experimental-strip-types','scripts/export-diagram-html.mjs',input,output,'en'],{cwd:root,stdio:'pipe'});
    await context.setOffline(true);
    await page.goto(pathToFileURL(output).href);
    const result = await page.evaluate(async () => {
      const embedded = [...document.querySelectorAll('.book-diagram-scroll > svg image')];
      const decode = async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return [image.naturalWidth,image.naturalHeight];
      };
      const dimensions = await Promise.all(embedded.map(image => decode(image.getAttribute('href'))));
      const portable = await decode(document.querySelector('[data-diagram-export="light"]').href);
      return {dimensions,portable,external:embedded.some(image => !image.getAttribute('href').startsWith('data:image/'))};
    });
    expect(result.dimensions).toEqual([[48,32],[48,32]]);
    expect(result.portable[0]).toBeGreaterThan(320);
    expect(result.portable[1]).toBeGreaterThan(100);
    expect(result.external).toBe(false);
  } finally {
    await context.setOffline(false);
    await rm(temp,{recursive:true,force:true});
  }
});

test('gallery combines actions, sequences, shared chart state and portable images', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-20-visual-gallery');
  await expect(page.locator('.book-diagram')).toHaveCount(22);
  const machine = figure(page,0);
  const state = id => machine.locator('[data-visual-key="element:' + id + '"]');
  await expect(state('idle')).toHaveAttribute('aria-pressed','true');
  await expect(state('done')).toHaveAttribute('aria-disabled','true');
  await state('running').focus();
  await state('running').press('Enter');
  await expect(state('running')).toHaveAttribute('aria-pressed','true');
  await expect(state('done')).toHaveAttribute('aria-disabled','false');
  await state('done').click();
  await expect(state('done')).toHaveAttribute('aria-pressed','true');
  await state('idle').click();
  await expect(state('idle')).toHaveAttribute('aria-pressed','true');

  const sequence = figure(page,1);
  const first = sequence.locator('[data-visual-edge="msg-0-a:msg-0-b:0"] path');
  const second = sequence.locator('[data-visual-edge="msg-1-a:msg-1-b:0"] path');
  await expect(first).toHaveAttribute('stroke-opacity','1');
  await sequence.locator('[data-diagram-step="1"]').click();
  await expect(first).toHaveAttribute('stroke-opacity','0.32');
  await expect(second).toHaveAttribute('stroke-opacity','1');

  const donut = figure(page,2), bars = figure(page,3);
  await donut.locator('input[data-diagram-control="used"]').fill('75');
  await expect(donut.locator('[data-visual-key="element:gallery-buffer-used"]')).toHaveAttribute('data-visual-description','Used · 75 (75%)');
  await expect(bars.locator('[data-visual-key="element:gallery-capacity-capacity-0"]')).toHaveAttribute('data-visual-description','Used: 75');
  const exported = decodeURIComponent((await bars.locator('[data-diagram-export="light"]').getAttribute('href')).split(',')[1]);
  expect(exported).toContain('Used: 75');
  expect(exported).not.toContain('data-visual-key');
  await expect(figure(page,4).locator('svg image')).toHaveCount(1);
  await expect(figure(page,5).locator('[data-visual-edge]')).toHaveCount(2);
  await expect(page.locator('.book-diagram [data-diagram-error]:not([hidden])')).toHaveCount(0);
});

test('function plot recomputes samples from sliders and reset', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-17-cartesian-charts');
  const plot = figure(page,4);
  const path = plot.locator('[data-visual-key="element:function-plot-wave"] path');
  const initial = await path.getAttribute('d');
  await plot.locator('input[data-diagram-control="amplitude"]').fill('2');
  await expect(path).not.toHaveAttribute('d', initial);
  const amplitude = await path.getAttribute('d');
  await plot.locator('input[data-diagram-control="frequency"]').fill('3');
  await expect(path).not.toHaveAttribute('d', amplitude);
  await action(plot, 'reset').click();
  await expect(path).toHaveAttribute('d', initial);
  await expect(plot.locator('[data-diagram-error]')).toBeHidden();
});

test('opening the first Book diagram source keeps the viewer open through highlighting', async ({ page }) => {
  await openBook(page, '3-17-cartesian-charts');
  const first = figure(page,0);
  await first.locator('.book-diagram-menu > summary').click();
  await first.locator('[data-diagram-open-source]').click();
  const modal = page.locator('.source-modal[role="dialog"]');
  await expect(modal).toBeVisible();
  await expect(modal.locator('.source-modal-highlight code')).toContainText('"chartType"', { timeout: 30000 });
  await expect(modal.locator('.source-modal-highlight code')).toContainText('"line"');
  await expect(modal).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
});

test('relationship gallery preserves directed topology, focus and independent groups', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-20-visual-gallery');
  const network = figure(page,6);
  const node = id => network.locator('[data-visual-key="element:' + id + '"]');
  const edge = (from, to) => network.locator('[data-visual-edge="' + from + ':' + to + ':0"]');
  await expect(network.locator('[data-visual-key^="element:"]')).toHaveCount(10);
  await expect(network.locator('[data-visual-edge]')).toHaveCount(10);
  const incident = edge('leoni','celine');
  const unrelated = edge('victor','dorian');
  const path = incident.locator('path');
  const initial = await path.getAttribute('d');
  await network.locator('select[data-diagram-control="focus"]').selectOption({ label: 'Leoni' });
  await expect(path).toHaveAttribute('stroke-opacity','0.92');
  await expect(unrelated.locator('path')).toHaveAttribute('stroke-opacity','0.15');
  await expect(path).toHaveAttribute('d',initial);
  await node('leoni').focus();
  await node('leoni').press('Enter');
  await expect(node('leoni')).toHaveAttribute('aria-pressed','true');
  await expect(node('leoni')).toHaveAttribute('data-visual-description', /Miriam.*Noa.*Celine/);
  const exported = decodeURIComponent((await network.locator('[data-diagram-export="light"]').getAttribute('href')).split(',')[1]);
  expect(exported).toContain('stroke-opacity="0.15"');
  expect(exported).not.toContain('data-visual-key');
  const science = figure(page,7);
  await expect(science.locator('[data-visual-key^="element:"] ellipse')).toHaveCount(11);
  await expect(science.locator('[data-visual-edge]')).toHaveCount(12);
  await expect(science.locator('[data-visual-edge="elias:camille:0"] path')).toHaveAttribute('d', / C /);
  const groups = figure(page,8);
  await expect(groups.locator('[data-visual-key^="element:"] ellipse')).toHaveCount(12);
  await expect(groups.locator('[data-visual-edge]')).toHaveCount(9);
  await expect(groups.locator('[data-visual-edge="kira:nina:0"]')).toHaveCount(1);
  await expect(page.locator('.book-diagram [data-diagram-error]:not([hidden])')).toHaveCount(0);
});

test('genealogy, opposing arrows and continuity layouts keep distinct junctions and ports', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-20-visual-gallery');
  const family = figure(page,9);
  const branch = id => family.locator('[data-visual-key="element:' + id + '"] path');
  await expect(branch('founders-branch')).toHaveAttribute('d', /^M .* M .* M /);
  await expect(branch('henry-branch')).toHaveAttribute('d', /^M .* M .* M /);
  const adelaide = family.locator('[data-visual-key="element:adelaide"]');
  await expect(adelaide).toContainText('31 years');
  await adelaide.focus();
  await adelaide.press('Enter');
  await expect(adelaide).toHaveAttribute('aria-pressed','true');
  await expect(adelaide).toHaveAttribute('data-visual-description','Third generation');
  const dependency = figure(page,10);
  await expect(dependency.locator('[data-visual-edge]')).toHaveCount(3);
  const down = dependency.locator('[data-visual-edge="fund-out:lab-in:0"]');
  const up = dependency.locator('[data-visual-edge="lab-out:fund-in:0"]');
  await expect(down.locator('polygon')).toHaveCount(1);
  await expect(up.locator('polygon')).toHaveCount(1);
  const endpoints = async edge => {
    const d = await edge.locator('path').getAttribute('d');
    return d.replace(/[ML]/g,' ').trim().split(/\s+/).map(Number);
  };
  const a = await endpoints(down), b = await endpoints(up);
  expect(a).toHaveLength(4);
  expect(b).toHaveLength(4);
  expect(a[0]).toBeCloseTo(a[2], 3);
  expect(b[0]).toBeCloseTo(b[2], 3);
  expect(a[0]).toBeLessThan(b[0]);
  expect(a[1]).toBeLessThan(a[3]);
  expect(b[1]).toBeGreaterThan(b[3]);
  const identity = figure(page,11);
  await expect(identity.locator('[data-visual-edge]')).toHaveCount(8);
  await expect(identity.locator('[data-visual-edge] path[stroke-dasharray]')).toHaveCount(4);
  await expect(identity.locator('[data-visual-edge] polygon')).toHaveCount(0);
  const main = identity.locator('[data-visual-key="element:continuity"]');
  await expect(main).toContainText('Personal continuity');
  const exported = decodeURIComponent((await family.locator('[data-diagram-export="light"]').getAttribute('href')).split(',')[1]);
  expect(exported).toContain('Adelaide');
  expect(exported).not.toContain('data-visual-key');
  await expect(page.locator('.book-diagram [data-diagram-error]:not([hidden])')).toHaveCount(0);
});

test('resource models recompute bounded values and preserve weekly totals', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-20-visual-gallery');
  const funds = figure(page,12);
  const value = (diagram,id) => diagram.locator('[data-visual-key="element:' + id + '"]');
  const input = (diagram,id) => diagram.locator('input[data-diagram-control="' + id + '"]');
  const set = async (diagram,id,next) => {
    const control = input(diagram,id);
    await control.fill(String(next));
    await control.blur();
  };
  await expect(value(funds,'free')).toContainText('40000');
  await expect(value(funds,'shortfall')).toContainText('25000');
  await set(funds,'cash',200000);
  await expect(value(funds,'free')).toContainText('120000');
  await expect(value(funds,'shortfall')).toContainText('0');
  await set(funds,'assets',0);
  await expect(value(funds,'free')).toContainText('0');
  await expect(value(funds,'shortfall')).toContainText('65000');
  await expect(funds.locator('[data-diagram-error]')).toBeHidden();
  await action(funds,'reset').click();
  await expect(value(funds,'free')).toContainText('40000');
  const week = figure(page,13);
  await expect(value(week,'own-book')).toContainText('10 h');
  await expect(value(week,'commissions')).toContainText('8 h');
  await input(week,'bookHours').fill('18');
  await expect(value(week,'own-book')).toContainText('18 h');
  await expect(value(week,'commissions')).toContainText('0 h');
  await expect(week.locator('[data-visual-key^="element:hours-"] path')).toHaveCount(6);
});

test('relative chronology and measurement precision preserve fixed facts and handle zero uncertainty', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-20-visual-gallery');
  const dates = figure(page,14);
  const value = (diagram,id) => diagram.locator('[data-visual-key="element:' + id + '"]');
  const input = (diagram,id) => diagram.locator('input[data-diagram-control="' + id + '"]');
  await expect(value(dates,'date-george')).toContainText('1918');
  await expect(value(dates,'date-friends')).toContainText('2026');
  await input(dates,'year').fill('2040');
  await expect(value(dates,'date-george')).toContainText('1924');
  await expect(value(dates,'date-friends')).toContainText('2032');
  await expect(value(dates,'history-0')).toContainText('2003');
  await expect(value(dates,'history-1')).toContainText('2007–2009');
  await expect(value(dates,'history-2')).toContainText('2020');
  const measurements = figure(page,15);
  await expect(value(measurements,'difference')).toContainText('0.1700 mm');
  await expect(value(measurements,'uncertainty')).toContainText('0.1281 mm');
  await expect(value(measurements,'normalized')).toContainText('1.327');
  await expect(value(measurements,'boundary')).toContainText('0.2561 mm');
  for (const id of ['ua','ub']) {
    await input(measurements,id).fill('0');
    await input(measurements,id).blur();
  }
  await expect(value(measurements,'normalized')).toContainText('—');
  await expect(measurements.locator('[data-diagram-error]')).toBeHidden();
  await action(measurements,'reset').click();
  await expect(value(measurements,'normalized')).toContainText('1.327');
  const timeline = figure(page,16);
  await expect(timeline.locator('[data-visual-key^="element:histories-history-"]')).toHaveCount(4);
  await expect(page.locator('.book-diagram [data-diagram-error]:not([hidden])')).toHaveCount(0);
});

test('smooth charts retain inspectable samples and update the filled contour', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-20-visual-gallery');
  const rivals = figure(page,17);
  await expect(rivals.locator('[data-visual-key^="element:rivals-victor-"] ellipse')).toHaveCount(5);
  await expect(rivals.locator('[data-visual-key^="element:rivals-dorian-"] ellipse')).toHaveCount(5);
  const arc = figure(page,18);
  const shape = arc.locator('[data-visual-key="element:control-arc-arc"] path');
  const original = await shape.getAttribute('d');
  expect(original.split(' L ').length).toBeGreaterThan(20);
  expect(original.endsWith(' Z')).toBe(true);
  await arc.locator('input[data-diagram-control="recovery"]').fill('8');
  await expect(shape).not.toHaveAttribute('d',original);
  await expect(arc.locator('[data-visual-key="element:control-arc-arc-3"]')).toHaveAttribute('data-visual-description', 'New goal: 8');
  await expect(arc.locator('[data-diagram-error]')).toBeHidden();
});

test('pendulum periods and sampled positions match the model; reflection preserves the selected cell', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openBook(page, '3-20-visual-gallery');
  const pendulum = figure(page,19);
  const value = (diagram,id) => diagram.locator('[data-visual-key="element:' + id + '"]');
  const rod = id => value(pendulum,'rod-' + id).locator('path');
  const bob = id => value(pendulum,'bob-' + id).locator('ellipse');
  const checkRod = async (id,length) => {
    const d = await rod(id).getAttribute('d');
    const coordinates = d.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi).map(Number);
    const [x,y] = coordinates.slice(-2);
    expect(Math.hypot(x-coordinates[0],y-coordinates[1])).toBeCloseTo(145*length, 5);
    expect(Number(await bob(id).getAttribute('cx'))).toBeCloseTo(x,5);
    expect(Number(await bob(id).getAttribute('cy'))).toBeCloseTo(y,5);
  };
  await expect(value(pendulum,'period-a')).toContainText('1.00 s');
  await expect(value(pendulum,'period-b')).toContainText('2.01 s');
  await expect(value(pendulum,'ratio')).toContainText('2.00');
  await checkRod('a',0.25);
  await checkRod('b',1);
  const initial = await rod('b').getAttribute('d');
  await pendulum.locator('input[data-diagram-control="time"]').fill('0.1');
  await expect(rod('b')).not.toHaveAttribute('d',initial);
  await checkRod('b',1);
  await pendulum.locator('input[data-diagram-control="length"]').fill('0.25');
  await expect(value(pendulum,'ratio')).toContainText('1.00');
  await checkRod('b',0.25);
  await action(pendulum,'reset').click();
  await expect(rod('b')).toHaveAttribute('d',initial);
  const reflection = figure(page,20);
  const selected = value(reflection,'right-mark').locator('ellipse');
  const reflected = Number(await selected.getAttribute('cx'));
  await reflection.locator('input[data-diagram-control="mirrored"]').uncheck();
  await expect.poll(async () => Number(await selected.getAttribute('cx'))).toBeCloseTo(reflected-72,5);
  const music = figure(page,21);
  await expect(music.locator('svg ellipse')).toHaveCount(8);
  await expect(svg(music)).toContainText('C–G');
  await expect(page.locator('.book-diagram [data-diagram-error]:not([hidden])')).toHaveCount(0);
});

test('continuous pendulum playback follows elapsed time and keeps rod endpoints attached', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openBook(page, '3-20-visual-gallery');
  const pendulum = figure(page,19);
  const time = pendulum.locator('input[data-diagram-control="time"]');
  const play = pendulum.locator('[data-range-playback="time"]');
  const sample = () => pendulum.evaluate(node => {
    const t = node.querySelector('input[data-diagram-control="time"]').valueAsNumber;
    const length = node.querySelector('input[data-diagram-control="length"]').valueAsNumber;
    const pairs = ['a','b'].map(id => {
      const path = node.querySelector('[data-visual-key="element:rod-' + id + '"] path');
      const bob = node.querySelector('[data-visual-key="element:bob-' + id + '"] ellipse');
      const points = path.getAttribute('d').match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi).map(Number);
      return { points, cx: Number(bob.getAttribute('cx')), cy: Number(bob.getAttribute('cy')) };
    });
    return { t, length, pairs, animations: node.querySelector('.book-diagram-scroll').getAnimations({ subtree: true }).length };
  });
  const verify = ({ t, length, pairs, animations }) => {
    for (const [i, { points, cx, cy }] of pairs.entries()) {
      const l = i === 0 ? .25 : length;
      const period = 2 * Math.PI * Math.sqrt(l / 9.81);
      const angle = .22 * Math.cos(2 * Math.PI * t / period);
      const [x,y] = points.slice(-2);
      expect(x-points[0]).toBeCloseTo(145*l*Math.sin(angle),5);
      expect(y-points[1]).toBeCloseTo(145*l*Math.cos(angle),5);
      expect(cx).toBeCloseTo(x,5);
      expect(cy).toBeCloseTo(y,5);
    }
    expect(animations).toBe(0);
  };
  await page.clock.install();
  await play.click();
  await expect(play).toHaveAttribute('aria-pressed','true');
  await page.clock.runFor(180);
  const first = await sample();
  expect(first.t).toBeGreaterThan(.1);
  verify(first);
  await page.clock.runFor(180);
  const second = await sample();
  expect(second.t).toBeGreaterThan(first.t+.1);
  verify(second);
  await play.click();
  const paused = await sample();
  await page.clock.runFor(300);
  expect((await sample()).t).toBe(paused.t);
  await time.fill('2.5');
  verify(await sample());
  await play.click();
  await action(pendulum,'reset').click();
  await expect(play).toHaveAttribute('aria-pressed','false');
  await page.clock.runFor(180);
  expect(await time.inputValue()).toBe('0');
  verify(await sample());
  await expect(pendulum.locator('[data-diagram-error]')).toBeHidden();
});

for (const locale of ['en', 'ru']) {
  test('continuity cards never overlap and ports remain centered in ' + locale, async ({ page }) => {
    await page.goto('/' + locale + '/main/docs/authoring/03-visuals/3-20-visual-gallery/');
    await expect(page.locator('article[data-visuals-ready]')).toBeVisible();
    const diagram = figure(page, 11);
    const geometry = await diagram.evaluate(node => {
      const bounds = id => {
        const rect = node.querySelector('[data-visual-key="element:' + id + '"] rect');
        const x = Number(rect.getAttribute('x')), width = Number(rect.getAttribute('width'));
        return { x, width };
      };
      return ['phase', 'change'].map((prefix, row) => Array.from({ length: 4 }, (_, i) => ({
        card: bounds(prefix + '-' + i), port: bounds('continuity-' + (row === 0 ? 'in' : 'out') + '-' + i)
      })));
    });
    for (const row of geometry) {
      for (const [i, { card, port }] of row.entries()) {
        if (i > 0) expect(card.x - row[i-1].card.x - row[i-1].card.width).toBeGreaterThanOrEqual(12);
        expect(card.x + card.width / 2).toBeCloseTo(port.x + port.width / 2, 5);
      }
    }
  });
}
