import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Sign in (M3): journeys, accessibility, storage and layout parity with the prototype
 * (docs/09 §4, §6, §12; DI-FR-LG-01 … 08). Runs on the mock layer (development build).
 */
const POC_LOGIN = 'http://localhost:4174/pages/login.html';

async function useDemoAccount(page: Page, name: 'Adjudicator' | 'Claimant') {
  await page.getByRole('region', { name: 'Demo accounts' }).getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

test.describe('sign in', () => {
  test('the adjudicator signs in, reaches the Dashboard and signs out', async ({ page }) => {
    await page.goto('/login');
    await useDemoAccount(page, 'Adjudicator');
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Adjudicator Workspace' }),
    ).toBeVisible();
    await expect(page).toHaveTitle('Dashboard | DecisionInsights');

    // Signed in: still nothing in browser storage (FedRAMP SC-28).
    const stored = await page.evaluate(() => ({
      local: Object.keys(window.localStorage),
      session: Object.keys(window.sessionStorage),
      cookies: document.cookie,
    }));
    expect(stored).toEqual({ local: [], session: [], cookies: '' });

    await page.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/login$/);
    // Back after sign-out shows no signed-in page (DI-FR-LG-06).
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Adjudicator Workspace' })).toHaveCount(0);
  });

  test('wrong password shows an announced error', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill('sarah.johnson@localhost.com');
    await page.getByLabel('Password', { exact: true }).fill('not-the-password');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByRole('alert')).toHaveText('Your email or password is incorrect.');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('a user without the adjudicator role sees access denied (LG-03)', async ({ page }) => {
    await page.goto('/login');
    await useDemoAccount(page, 'Claimant');
    await expect(page).toHaveURL(/\/forbidden$/);
    await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('a protected page returns after sign-in (safe returnTo)', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login\?returnTo=%2Fdashboard$/);
    await useDemoAccount(page, 'Adjudicator');
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('sign in has no WCAG 2.2 AA violations detectable by axe', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      // The Demo accounts panel keeps the prototype's 8–10 px text: development-only,
      // recorded as a finding (docs/03 §17.3); it never ships.
      .exclude('[data-dev-only]')
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});

test.describe('layout parity with the prototype sign-in page (DI-UI-01)', () => {
  async function box(locator: Locator) {
    const value = await locator.boundingBox();
    if (!value) throw new Error('Element not visible.');
    return value;
  }

  function expectClose(
    actual: { x: number; y: number; width: number; height: number },
    expected: { x: number; y: number; width: number; height: number },
    tolerance: number,
  ) {
    expect(Math.abs(actual.x - expected.x)).toBeLessThanOrEqual(tolerance);
    expect(Math.abs(actual.y - expected.y)).toBeLessThanOrEqual(tolerance);
    expect(Math.abs(actual.width - expected.width)).toBeLessThanOrEqual(tolerance);
    expect(Math.abs(actual.height - expected.height)).toBeLessThanOrEqual(tolerance);
  }

  test('card, fields, button and demo panel sit where the prototype puts them', async ({
    page,
    browser,
  }, testInfo) => {
    const poc = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await poc.goto(POC_LOGIN);
    await poc.waitForLoadState('networkidle');
    await page.goto('/login');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const pairs: [string, Locator, Locator][] = [
      ['card', page.locator('main > div').last(), poc.locator('.login-card')],
      ['email', page.getByLabel('Email address'), poc.locator('#email')],
      ['password', page.getByLabel('Password', { exact: true }), poc.locator('#password')],
      [
        'sign in',
        page.getByRole('button', { name: 'Sign in', exact: true }),
        poc.locator('.login-card button[type="submit"]'),
      ],
      [
        'demo accounts',
        page.getByRole('region', { name: 'Demo accounts' }),
        poc.locator('.demo-accounts'),
      ],
    ];
    for (const [name, ours, theirs] of pairs) {
      await test.step(name, async () => {
        expectClose(await box(ours), await box(theirs), 4);
      });
    }

    // Both screenshots are attached to the report for the side-by-side review.
    await testInfo.attach('react-sign-in', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-sign-in', {
      body: await poc.screenshot(),
      contentType: 'image/png',
    });
    await poc.close();
  });
});
