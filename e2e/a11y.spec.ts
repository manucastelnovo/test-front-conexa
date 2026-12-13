import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { expectRickAndSummerEpisodes } from './support/helpers';

const BLOCKING_IMPACTS = new Set(['serious', 'critical']);

async function blockingViolations(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page }).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ''))
    .map(({ id, impact, help, nodes }) => ({
      id,
      impact,
      help,
      targets: nodes.map((node) => node.target.join(' ')),
    }));
}

test.describe('Accessibility', () => {
  test('the initial page has no serious or critical axe violations', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByText('Select a character in Character #1 and Character #2'),
    ).toBeVisible();

    expect(await blockingViolations(page)).toEqual([]);
  });

  test('the comparison view has no serious or critical axe violations', async ({ page }) => {
    await page.goto('/?c1=1&c2=3');
    await expectRickAndSummerEpisodes(page);

    expect(await blockingViolations(page)).toEqual([]);
  });
});
