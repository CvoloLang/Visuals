import { test, expect } from '@playwright/test';

const guide = '/en/main/docs/authoring/03-visuals/';

const cases = [
  { name: 'architecture-light-desktop', article: '3-13-layout-recipes', theme: 'light', width: 1440, index: 0 },
  { name: 'architecture-dark-mobile', article: '3-13-layout-recipes', theme: 'dark', width: 390, index: 0 },
  { name: 'stack-dark-desktop', article: '3-7-state-and-actions', theme: 'dark', width: 1440, index: 0, push: true },
  { name: 'stack-light-mobile', article: '3-7-state-and-actions', theme: 'light', width: 390, index: 0, push: true }
];

for (const scenario of cases) {
  test(scenario.name, async ({ page }) => {
    await page.setViewportSize({ width: scenario.width, height: 1000 });
    await page.emulateMedia({ colorScheme: scenario.theme, reducedMotion: 'reduce' });
    await page.addInitScript(theme => localStorage.setItem('cvolo-docs-theme', theme), scenario.theme);
    await page.goto(guide + scenario.article);
    await expect(page.locator('article[data-visuals-ready]')).toBeVisible({ timeout: 15000 });
    const diagram = page.locator('.book-diagram').nth(scenario.index);
    await expect(diagram.locator('.book-diagram-scroll > svg')).toBeVisible();
    if (scenario.push) {
      await diagram.locator('[data-diagram-action="push"]').click();
      await expect(page.locator('.book-diagram').nth(1).locator('svg').filter({ hasText: '100' })).toBeVisible();
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    await page.mouse.move(0, 0);
    await expect(diagram).toHaveScreenshot(scenario.name + '.png', {
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixelRatio: 0.001
    });
  });
}
