import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Milestone M0 smoke checks for the app shell. Journey, visual parity and
 * full security tests are added with each screen (docs/09 §4, §6, §12).
 */
test.describe('app shell', () => {
  test('loads with a page heading and the document language', async ({ page }) => {
    await page.goto('/');
    // Signed out: the root sends the visitor to Sign in (docs/04 §6).
    await expect(page).toHaveURL(/\/login\?returnTo=%2Fdashboard$/);
    await expect(page.getByRole('heading', { level: 1, name: 'DecisionInsights' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle('Sign in | DecisionInsights');
  });

  test('has no WCAG 2.2 AA violations detectable by axe (CMP-A11Y-*)', async ({ page }) => {
    await page.goto('/');
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test('requests nothing from third-party origins (FedRAMP SR-3, SC-7)', async ({ page }) => {
    const origins = new Set<string>();
    page.on('request', (request) => origins.add(new URL(request.url()).origin));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect([...origins]).toEqual(['http://localhost:4173']);
  });

  test('runs under the CSP without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });

  test('uses the bundled Manrope font (DI-UI-04)', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.fonts.check('700 16px Manrope');
    });
    expect(loaded).toBe(true);
  });

  test('runs on the mock layer in the development build (docs/04 §8)', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute(
      'data-api-mode',
      'decisioninsights-mock-layer',
    );
  });

  test('stores nothing in browser storage (FedRAMP SC-28)', async ({ page }) => {
    await page.goto('/');
    const stored = await page.evaluate(() => ({
      local: Object.keys(window.localStorage),
      session: Object.keys(window.sessionStorage),
      cookies: document.cookie,
    }));
    expect(stored).toEqual({ local: [], session: [], cookies: '' });
  });
});
