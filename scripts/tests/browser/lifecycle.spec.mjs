import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('replacing article markup cancels motion, playback and selection; remount activates fresh controls once', async ({ page }) => {
  await page.goto('/en/main/docs/authoring/03-visuals/3-9-visual-interactions');
  await expect(page.locator('article[data-visuals-ready]')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const source = JSON.stringify({
    controls: [{ kind: 'steps', id: 'step', label: 'Step', default: 0, playback: { interval: 1000 },
      options: [0, 1, 2].map(value => ({ value, label: String(value) })) }],
    body: { kind: 'node', id: 'item', title: { $concat: ['Step: ', { $var: 'step' }] },
      width: { $op: 'add', args: [100, { $op: 'mul', args: [40, { $var: 'step' }] }] },
      description: 'Selectable item', inspector: { source: { block: 'life', from: 1, to: 1 } } }
  });
  // Render the fixture on Node, as Book does; only the client runtime is
  // imported into the browser.
  const markup = execFileSync(process.execPath, ['--experimental-strip-types', '--input-type=module', '-e',
    "import { renderDiagramFigure } from './packages/visuals/src/render/figure.ts'; process.stdout.write(renderDiagramFigure(process.argv[1], 'en', 'lifecycle'));",
    source], { cwd: fileURLToPath(new URL('../../../', import.meta.url)), encoding: 'utf8' });
  await page.evaluate(async markup => {
    const { enhanceDiagrams } = await import('/packages/visuals/src/client.ts');
    const article = document.createElement('article');
    article.id = 'lifecycle-fixture';
    const line = '<div data-visual-code-block="life"><span data-visual-code-line="1">source</span></div>';
    article.innerHTML = line + markup;
    document.body.append(article);
    window.lifecycleFixture = { article, markup, line, enhanceDiagrams, destroy: enhanceDiagrams(article) };
  }, markup);
  const article = page.locator('#lifecycle-fixture');
  const figure = article.locator('.book-diagram');
  const node = figure.locator('[data-visual-key="element:item"]');
  await node.click();
  await expect(article.locator('[data-visual-code-line]')).toHaveAttribute('data-visual-code-selected', '');
  await figure.locator('.book-diagram-menu > summary').click();
  await figure.locator('[data-diagram-viewport-action="open"]').click();
  await figure.locator('[data-diagram-viewport-action="in"]').click();
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(node).toContainText('Step: 1');
  await figure.locator('[data-playback-action="play"]').click();
  await expect(figure.locator('[data-playback-action="play"]')).toHaveAttribute('aria-pressed', 'true');
  const detached = await page.evaluate(async () => {
    const { article, markup } = window.lifecycleFixture;
    const old = article.querySelector('.book-diagram');
    const host = old.querySelector('.book-diagram-scroll');
    const play = old.querySelector('[data-playback-action="play"]');
    old.remove();
    article.insertAdjacentHTML('beforeend', markup);
    await new Promise(resolve => requestAnimationFrame(resolve));
    return { animations: host.getAnimations({ subtree: true }).length, playing: play.getAttribute('aria-pressed'),
      explore: old.hasAttribute('data-diagram-explore'), zoom: host.style.getPropertyValue('--diagram-zoom') };
  });
  expect(detached).toEqual({ animations: 0, playing: 'false', explore: false, zoom: '' });
  await expect(article.locator('[data-visual-code-line]')).not.toHaveAttribute('data-visual-code-selected', '');
  await expect(figure.locator('.book-diagram-controls')).not.toHaveAttribute('inert', '');
  await expect(node).toContainText('Step: 0');
  await node.click();
  await figure.locator('.book-diagram-menu > summary').click();
  await figure.locator('[data-diagram-open-source]').click();
  await expect(figure.locator('dialog')).toBeVisible();
  await page.evaluate(() => {
    const fixture = window.lifecycleFixture;
    fixture.destroy();
    fixture.destroy();
  });
  await expect(figure.locator('dialog')).toBeHidden();
  await expect(figure.locator('[data-visual-inspector]')).toBeHidden();
  await expect(figure.locator('.book-diagram-controls')).toHaveAttribute('inert', '');
  await page.evaluate(() => {
    const fixture = window.lifecycleFixture;
    fixture.article.innerHTML = fixture.line + fixture.markup;
    fixture.destroy = fixture.enhanceDiagrams(fixture.article);
  });
  await figure.locator('[data-diagram-step="1"]').click();
  await expect(node).toContainText('Step: 1');
  await page.evaluate(() => window.lifecycleFixture.destroy());
});
