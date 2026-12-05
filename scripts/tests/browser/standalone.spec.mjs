import { test, expect } from '@playwright/test';

test('standalone playground renders, edits and switches languages and themes', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/visuals\//);
  await expect(page.locator('[data-editor-ready="true"]')).toBeVisible();
  const status = page.locator('[data-playground-status]');
  const preview = page.locator('[data-playground-preview]');
  await expect(status).toContainText('Valid diagram');
  await expect(preview.locator('svg').first()).toBeVisible();

  await expect(page.locator('#visual-format')).toHaveText('CVIS');
  await expect(page.locator('[data-editor-format="cvis"]')).toBeVisible();
  await expect(page.locator('[data-cvis-lsp-status="ready"]')).toBeVisible();
  await expect(status).toContainText('Valid diagram');
  await page.locator('#visual-example').click();
  await page.getByRole('option',{name:'Components',exact:true}).click();
  await expect(preview).toContainText('Original');
  await page.locator('[data-cvis-export="json"]').click();
  await expect(page.locator('#visual-format')).toHaveText('JSON');
  await expect(status).toContainText('Valid diagram');
  await page.locator('#visual-language').click();
  await page.getByRole('option',{name:'RU',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Редактор схем'})).toBeVisible();
  const previous = await page.locator('html').evaluate(el=>el.classList.contains('dark'));
  await page.getByRole('button',{name:'Переключить тему'}).click();
  await expect.poll(()=>page.locator('html').evaluate(el=>el.classList.contains('dark'))).toBe(!previous);
  await page.reload();
  await expect.poll(()=>page.locator('html').evaluate(el=>el.classList.contains('dark'))).toBe(!previous);
});

test('format menu supports keyboard navigation and dismissal', async ({ page }) => {
  await page.goto('/visuals/');
  const trigger = page.locator('#visual-format');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('option',{name:'TOML',exact:true})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('option',{name:'TOML',exact:true})).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveText('CVIS');
  await trigger.click();
  await page.getByRole('option',{name:'TOML',exact:true}).click();
  await expect(trigger).toHaveText('TOML');
  await expect(page.locator('[data-playground-status]')).toContainText('Valid diagram');
  await page.reload();
  await expect(trigger).toHaveText('CVIS');
});

test('CVIS book highlights source, renders examples and transfers original CVIS to playground', async ({ page }) => {
  await page.goto('/docs/en/08-elements/');
  await expect(page.getByRole('heading',{level:1})).toContainText('Visual elements');
  await expect(page.locator('.code-frame[data-language="cvis"] .shiki span[style]').first()).toBeVisible();
  await expect(page.locator('[data-preview-example] svg').first()).toBeVisible();
  await page.locator('[data-open-example]').first().click();
  await expect(page).toHaveURL(/\/visuals\//);
  await expect(page.locator('[data-editor-format="cvis"]')).toBeVisible();
  await expect(page.locator('[data-playground-status]')).toContainText('Valid diagram');
  await expect(page.locator('[data-playground-preview]')).toContainText('Owner');
});

test('book search opens a section and supports keyboard and language navigation', async ({ page }) => {
  await page.goto('/docs/en/01-introduction/');
  await page.getByRole('button',{name:'Search docs',exact:true}).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('textbox').fill('lerp');
  await expect(dialog.locator('.book-search-results a').first()).toBeVisible();
  await dialog.getByRole('textbox').press('Enter');
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(/\/docs\/en\/14-functions\/#/);
  await page.getByRole('link',{name:'Переключить на русский'}).click();
  await expect(page.getByRole('heading',{level:1})).toContainText('Стандартные функции');
});

test('playground fills the viewport after navigating from the book', async ({ page }) => {
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/docs/en/08-elements/');
  await page.getByRole('link',{name:'Playground',exact:true}).click();
  await expect(page).toHaveURL(/\/visuals\//);
  await expect(page.locator('[data-editor-ready="true"]')).toBeVisible();
  const workspace = page.locator('.workspace');
  await expect.poll(async () => workspace.evaluate(element => Math.abs(element.getBoundingClientRect().bottom - window.innerHeight))).toBeLessThan(2);
  await expect.poll(async () => workspace.evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(2);
  await page.reload();
  await expect.poll(async () => workspace.evaluate(element => Math.abs(element.getBoundingClientRect().bottom - window.innerHeight))).toBeLessThan(2);
});
