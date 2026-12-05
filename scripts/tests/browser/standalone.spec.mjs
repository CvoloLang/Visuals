import { test, expect } from '@playwright/test';

test('standalone playground renders, edits and switches languages and themes', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/visuals\//);
  await expect(page.locator('[data-editor-ready="true"]')).toBeVisible();
  const status = page.locator('[data-playground-status]');
  const preview = page.locator('[data-playground-preview]');
  await expect(status).toContainText('Valid diagram');
  await expect(preview.locator('svg').first()).toBeVisible();

  await page.locator('#visual-format').selectOption('cvis');
  await expect(page.locator('[data-editor-format="cvis"]')).toBeVisible();
  await expect(page.locator('[data-cvis-lsp-status="ready"]')).toBeVisible();
  await expect(status).toContainText('Valid diagram');
  await page.getByRole('combobox', {name:'DSL example'}).selectOption('components');
  await expect(preview).toContainText('Original');
  await page.locator('[data-cvis-export="json"]').click();
  await expect(page.locator('#visual-format')).toHaveValue('json');
  await expect(status).toContainText('Valid diagram');
  await page.getByRole('combobox',{name:'Language',exact:true}).selectOption('ru');
  await expect(page.getByRole('heading',{name:'Редактор схем'})).toBeVisible();
  const previous = await page.locator('html').evaluate(el=>el.classList.contains('dark'));
  await page.getByRole('button',{name:'Переключить тему'}).click();
  await expect.poll(()=>page.locator('html').evaluate(el=>el.classList.contains('dark'))).toBe(!previous);
  await page.reload();
  await expect.poll(()=>page.locator('html').evaluate(el=>el.classList.contains('dark'))).toBe(!previous);
});
