import { test, expect } from '@playwright/test';

// Exercise the actual Monaco editor through its keyboard and the public
// Markdown copy action. Capture clipboard writes without browser permissions.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async text => { window.__copiedDiagram = text; } }
    });
  });
});

function sourceEditor(page) {
  return {
    async fill(value) {
      await expect(page.locator('[data-editor-ready="true"]')).toBeVisible({ timeout: 20000 });
      const format = await page.locator('#visual-format').inputValue();
      await expect(page.locator('[data-editor-ready="true"]')).toHaveAttribute('data-editor-format', format);
      await page.locator('#visual-source .monaco-editor .view-lines').click();
      // Paste replaces the selected document as one editor operation.
      // insertText goes through Monaco's typing/auto-closing logic.
      await page.keyboard.press('ControlOrMeta+a');
      await page.locator('#visual-source .monaco-editor').evaluate((element, text) => {
        const target = element.querySelector('textarea.inputarea');
        if (!target) throw new Error('Monaco input is missing');
        const data = new DataTransfer();
        data.setData('text/plain', text);
        target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
      }, value);
    },
    async inputValue() {
      await expect(page.locator('[data-editor-ready="true"]')).toBeVisible({ timeout: 20000 });
      const format = await page.locator('#visual-format').inputValue();
      await expect(page.locator('[data-editor-ready="true"]')).toHaveAttribute('data-editor-format', format);
      await page.locator('[data-playground-copy]').click();
      return page.evaluate(() => window.__copiedDiagram.split('\n').slice(1, -1).join('\n'));
    }
  };
}

test('playground renders both formats, keeps interactive controls and reports invalid source', async ({ page }) => {
  await page.goto('/visuals/');
  const source = sourceEditor(page);
  const format = page.locator('#visual-format');
  const status = page.locator('[data-playground-status]');
  const preview = page.locator('[data-playground-preview]');
  await expect(status).toContainText('Valid diagram', { timeout: 15000 });
  const wave = preview.locator('[data-visual-key="element:wave-value"] path');
  const initial = await wave.getAttribute('d');
  await preview.locator('input[data-diagram-control="a"]').fill('2');
  await expect(wave).not.toHaveAttribute('d', initial);
  const original = await source.inputValue();
  await source.fill('[body]\nkind = "math"\nlatex = "');
  await expect(status).toContainText('Error');
  await expect(status).toContainText('Showing the last valid version');
  await expect(wave).toHaveCount(1);
  await source.fill("[body]\nkind = 'math'\nlatex = '\\unsupported{x}'");
  await expect(status).toContainText('unsupported command');
  await source.fill("[body]\nkind = 'math'\nlatex = '\\frac{1}{2}'");
  await expect(status).toContainText('Valid diagram');
  await expect(preview.locator('.book-diagram-scroll svg line')).toHaveCount(1);
  await format.selectOption('json');
  await expect(status).toContainText('Valid diagram');
  await expect(wave).toHaveCount(1);
  await source.fill('{"body":{"kind":"unknown"}}');
  await expect(status).toContainText('body');
  await format.selectOption('toml');
  await expect.poll(() => source.inputValue()).toEqual("[body]\nkind = 'math'\nlatex = '\\frac{1}{2}'");
  await expect(status).toContainText('Valid diagram');
  await source.fill(original);
  await expect(wave).toHaveCount(1);
});

test('playground converts formats explicitly and rejects lossy conversions', async ({ page }) => {
  await page.goto('/visuals/');
  const source = sourceEditor(page);
  const format = page.locator('#visual-format');
  const status = page.locator('[data-playground-status]');
  const convert = page.locator('[data-playground-convert]');
  await expect(status).toContainText('Valid diagram');
  await source.fill("[body]\nkind = 'math'\nlatex = '\\frac{1}{2}'");
  await expect(status).toContainText('Valid diagram');
  await convert.click();
  await expect(format).toHaveValue('json');
  expect(JSON.parse(await source.inputValue()).body.latex).toBe('\\frac{1}{2}');
  await expect(status).toContainText('Valid diagram');
  await convert.click();
  await expect(format).toHaveValue('toml');
  await expect(status).toContainText('Valid diagram');
  await format.selectOption('json');
  await source.fill('{"body":{"kind":"node"},"data":{"x":null}}');
  await convert.click();
  await expect(format).toHaveValue('json');
  await expect(page.locator('[data-playground-conversion-error]')).toContainText('cannot represent null');
});

test('documentation source viewer opens the original TOML in playground', async ({ page }) => {
  await page.goto('/en/main/docs/authoring/03-visuals/3-20-visual-gallery/');
  await expect(page.locator('article[data-visuals-ready]')).toBeVisible();
  const pendulum = page.locator('.book-diagram').nth(19);
  await pendulum.locator('.book-diagram-menu summary').click();
  await pendulum.locator('[data-diagram-open-source]').click();
  await page.getByRole('button', { name: 'Open in playground' }).click();
  await expect(page).toHaveURL(/\/visuals\/\?lang=en/);
  await expect(page.locator('#visual-format')).toHaveValue('toml');
  await expect.poll(() => sourceEditor(page).inputValue()).toMatch(/playbackRate = 1/);
  await expect(page.locator('[data-playground-status]')).toContainText('Valid diagram');
  await expect(page.locator('[data-playground-preview] [data-range-playback="time"]')).toBeVisible();
});

test('builder synchronizes source, inspector and preview with reversible edits', async ({ page }) => {
  await page.goto('/visuals/');
  const source = sourceEditor(page);
  const status = page.locator('[data-playground-status]');
  await expect(status).toContainText('Valid diagram');
  await page.locator('#visual-format').selectOption('json');
  await expect(status).toContainText('Valid diagram');
  const before = await source.inputValue();
  await page.locator('[data-playground-builder]').click();
  await page.locator('[data-builder-kind]').selectOption('node');
  await page.locator('[data-builder-add]').click();
  const title = page.locator('[data-builder-property="title"]');
  await expect(title).toHaveValue('Node');
  await title.fill('New card');
  await title.blur();
  await expect.poll(async () => JSON.parse(await source.inputValue()).body.children[2].title).toBe('New card');
  await expect(page.locator('[data-playground-preview]')).toContainText('New card');
  await page.locator('[data-playground-undo]').click();
  await expect.poll(async () => JSON.parse(await source.inputValue()).body.children[2].title).toBe('Node');
  await page.locator('[data-playground-undo]').click();
  await expect.poll(() => source.inputValue()).toEqual(before);
  await page.locator('[data-playground-redo]').click();
  await page.locator('[data-playground-redo]').click();
  await expect(page.locator('[data-playground-preview]')).toContainText('New card');
  await page.locator('[data-builder-path="2"]').click();
  await page.locator('[data-builder-remove]').click();
  await expect(page.locator('[data-playground-preview]')).not.toContainText('New card');
});

test('builder rejects edits that invalidate geometry and keeps the original draft', async ({ page }) => {
  await page.goto('/visuals/');
  await expect(page.locator('[data-editor-ready="true"]')).toBeVisible({ timeout: 20000 });
  await page.locator('#visual-format').selectOption('json');
  const source = sourceEditor(page);
  const draft = JSON.stringify({body:{kind:'canvas',width:300,height:200,children:[{kind:'rect',x:20,y:20,width:80,height:40}]}});
  await source.fill(draft);
  await expect(page.locator('[data-playground-status]')).toContainText('Valid diagram');
  await page.locator('[data-playground-builder]').click();
  await page.locator('[data-builder-path="0"]').click();
  const width = page.locator('[data-builder-property="width"]');
  await width.fill('0');
  await width.blur();
  await expect(page.locator('[data-builder-error]')).toBeVisible();
  await expect.poll(() => source.inputValue()).toEqual(draft);
  await expect(width).toHaveValue('80');
  const x = page.locator('[data-builder-property="x"]');
  await x.fill('110');
  await x.blur();
  await expect.poll(async () => JSON.parse(await source.inputValue()).body.children[0].x).toBe(110);
  await expect(page.locator('[data-builder-error]')).toHaveCount(0);
});

test('desktop workspace fills the viewport and resizes independent panes', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await page.goto('/visuals/');
  await expect(page.locator('[data-editor-ready="true"]')).toBeVisible({ timeout: 20000 });
      const format = await page.locator('#visual-format').inputValue();
      await expect(page.locator('[data-editor-ready="true"]')).toHaveAttribute('data-editor-format', format);
  await expect(page.locator('#visual-source .monaco-editor')).toBeVisible();
  await expect(page.locator('#visual-source .line-numbers').first()).toBeVisible();
  await expect(page.locator('#visual-source .view-line span[class*="mtk"]').first()).toBeVisible();
  await expect(page.locator('[data-playground-highlight]')).toHaveCount(0);
  const workspace = page.locator('main.workspace');
  const before = await workspace.boundingBox();
  expect(before.width).toBeGreaterThan(1900);
  expect(before.y + before.height).toBeCloseTo(1000, 0);
  await page.locator('[data-playground-builder]').click();
  await expect(page.locator('.builder-pane [data-visual-builder]')).toBeVisible();
  const editor = page.locator('.editor-pane');
  const width = (await editor.boundingBox()).width;
  await page.getByRole('separator', { name: 'Resize editor and preview' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(async () => (await editor.boundingBox()).width).toBeGreaterThan(width + 20);
  const source = sourceEditor(page);
  await source.fill('title = "Keyboard edit"\n[body]\nkind = "node"\ntitle = "Hello"');
  await expect(page.locator('[data-playground-preview]')).toContainText('Hello');
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(height).toBeLessThanOrEqual(1001);
});

test('structure panel explains insertion targets and keeps fields within its sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/visuals/');
  await expect(page.locator('[data-editor-ready="true"]')).toBeVisible({ timeout: 20000 });
  await page.locator('#visual-format').selectOption('json');
  await page.locator('[data-playground-builder]').click();
  const panel = page.locator('[data-visual-builder]');
  await expect(panel).toContainText('Code and preview update automatically');
  await panel.locator('[data-builder-path="0"]').click();
  await expect(panel).toContainText('Into: Vertical layout');
  await expect(panel.locator('[data-builder-property="latex"]')).toBeVisible();
  await panel.locator('[data-builder-kind]').selectOption('node');
  await panel.locator('[data-builder-add]').click();
  await expect(panel.locator('[data-builder-path="2"]')).toHaveAttribute('aria-pressed','true');
  await expect(panel.locator('[data-builder-property="title"]')).toHaveValue('Node');
  await expect.poll(async () => panel.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  await expect(page.locator('[data-playground-preview]')).toContainText('Node');
});

test('CVIS compiles in Monaco and preserves its draft across exports', async ({ page }) => {
  await page.goto('/visuals/');
  await expect(page.locator('[data-editor-ready="true"]')).toBeVisible({ timeout: 30000 });
  const format = page.locator('#visual-format');
  const status = page.locator('[data-playground-status]');
  const preview = page.locator('[data-playground-preview]');
  await format.selectOption('cvis');
  await expect(page.locator('[data-editor-ready="true"]')).toHaveAttribute('data-editor-format','cvis');
  await expect(status).toContainText('Valid diagram', { timeout: 30000 });
  await expect(preview).toContainText('Harmonic function');
  await expect(page.locator('[data-playground-builder]')).toBeDisabled();
  await page.getByRole('combobox',{name:'DSL example'}).selectOption('counter');
  await expect(preview).toContainText('Interactive counter');
  await preview.locator('[data-diagram-action="increment"]').click();
  await expect(preview).toContainText('2.00');
  const editor = sourceEditor(page);
  await editor.fill('diagram "Broken" { node { title = missing; } }');
  await expect(page.locator('[data-playground-error]')).toContainText('Unknown variable missing');
  await expect(preview).toContainText('Interactive counter');
  await expect(page.locator('#visual-source .squiggly-error').first()).toBeVisible();
  const corrected = 'diagram "Edited" { node { title = "Live CVIS"; } }';
  await editor.fill(corrected);
  await expect(preview).toContainText('Live CVIS');
  await expect(status).toContainText('Valid diagram');
  await expect(page.locator('#visual-source .squiggly-error')).toHaveCount(0);
  await page.locator('[data-cvis-export="json"]').click();
  await expect(format).toHaveValue('json');
  await expect.poll(async () => JSON.parse(await editor.inputValue()).body.title).toBe('Live CVIS');
  await format.selectOption('cvis');
  await expect(preview).toContainText('Live CVIS');
  await page.locator('[data-cvis-export="toml"]').click();
  await expect(format).toHaveValue('toml');
  await expect.poll(() => editor.inputValue()).toContain('Live CVIS');
});

test('CVIS LSP offers chart properties and expression symbols', async ({ page }) => {
  await page.goto('/visuals/');
  await page.locator('#visual-format').selectOption('cvis');
  await expect(page.locator('[data-cvis-lsp-status="ready"]')).toBeVisible({ timeout: 30000 });
  const editor = sourceEditor(page);
  await editor.fill('diagram "Completion" { slider amplitude = 1 in 0..3; chart line wave { wi');
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Control+Space');
  await expect(page.locator('.suggest-widget.visible')).toContainText('width');
  await page.keyboard.press('Escape');
  await editor.fill('diagram "Completion" { slider amplitude = 1 in 0..3; metric { code = formatNumber(am');
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Control+Space');
  await expect(page.locator('.suggest-widget.visible')).toContainText('amplitude');
});

test('CVIS workers load without blocked files or a page reload', async ({ page }) => {
  const failed = [];
  page.on('response', response => {
    if (response.status() >= 400 && /\/(packages\/visuals\/src|experiments\/visuals-language\/browser)\//.test(response.url())) failed.push(response.url());
  });
  await page.goto('/visuals/');
  await expect(page.locator('[data-editor-ready="true"]')).toBeVisible({ timeout: 30000 });
  await page.evaluate(() => { window.__visualsReloadGuard = true; });
  await page.locator('#visual-format').selectOption('cvis');
  await expect(page.locator('[data-cvis-lsp-status="ready"]')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('[data-playground-preview]')).toContainText('Harmonic function');
  await page.getByRole('combobox', {name:'DSL example'}).selectOption('components');
  await expect(page.locator('[data-playground-preview]')).toContainText('Reusable metrics');
  expect(await page.evaluate(() => window.__visualsReloadGuard)).toBe(true);
  expect(failed).toEqual([]);
});
