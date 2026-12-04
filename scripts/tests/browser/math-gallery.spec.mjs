import { test, expect } from '@playwright/test';

for (const locale of ['en', 'ru']) {
  test('math gallery renders and exposes live diagnostics in ' + locale, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/' + locale + '/main/docs/authoring/03-visuals/3-22-math-gallery/');
    await expect(page.locator('article[data-visuals-ready]')).toBeVisible({ timeout: 15000 });
    const diagrams = page.locator('.book-diagram');
    await expect(diagrams).toHaveCount(10);
    await expect(page.locator('.book-diagram-scroll svg g[role="img"][aria-label]')).toHaveCount(43);
    await expect(page.locator('.book-diagram [data-diagram-error]:not([hidden])')).toHaveCount(0);

    const stress = diagrams.nth(7);
    await stress.scrollIntoViewIfNeeded();
    await testInfo.attach('math-stress-' + locale, { body: await stress.screenshot(), contentType: 'image/png' });

    const sizes = diagrams.nth(8);
    const formula = sizes.locator('[data-visual-key="element:math-size"] text').first();
    const size = sizes.locator('input[data-diagram-control="size"]');
    await size.fill('32');
    await expect(formula).toHaveAttribute('font-size', '32');
    const x = Number(await formula.getAttribute('x'));
    await sizes.locator('select[data-diagram-control="alignment"]').selectOption('start');
    await expect.poll(async () => Number(await formula.getAttribute('x'))).toBeLessThan(x);
    await size.fill('10');
    await expect(formula).toHaveAttribute('font-size', '10');

    const live = diagrams.nth(9);
    const input = live.locator('input[data-diagram-control="latex"]');
    const error = live.locator('[data-diagram-error]');
    const output = live.locator('[data-visual-key="element:math-live"] g[role="img"]');
    await input.fill('\\frac{1}{2}');
    await expect(output).toHaveAttribute('aria-label', '\\frac{1}{2}');
    await expect(error).toBeHidden();
    await input.fill('\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}');
    await expect(error).toContainText('unsupported command');
    await expect(output).toHaveAttribute('aria-label', '\\frac{1}{2}');
    await expect(live.locator('[data-diagram-export="light"]')).toHaveAttribute('aria-disabled','true');
    await input.fill('\\sqrt{x^2+1}');
    await expect(error).toBeHidden();
    await expect(output).toHaveAttribute('aria-label','\\sqrt{x^2+1}');
    await expect(live.locator('[data-diagram-export="light"]')).toHaveAttribute('href', /^data:image\/svg\+xml/);
    await live.locator('[data-diagram-action="reset"]').click();
    await expect(input).toHaveValue('u_d=\\sqrt{u_A^2+u_B^2}');
    await expect(output).toHaveAttribute('aria-label','u_d=\\sqrt{u_A^2+u_B^2}');
  });
}
