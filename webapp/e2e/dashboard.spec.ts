import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Dashboard (M4): journey, accessibility, storage and layout parity with the prototype
 * (docs/09 §4, §6, §12; DI-FR-DB-*). Runs on the mock layer (development build).
 */
const POC_DASHBOARD = 'http://localhost:4174/pages/adjudicator-dashboard.html';
// The prototype's sample claims fall inside its "last 30 days" filter only around this date
// (docs/03 §4.4); its clock is frozen here for the comparison. The prototype is not changed.
const POC_DATE = new Date('2026-08-28T10:00:00-04:00');

async function signIn(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill('sarah.johnson@localhost.com');
  await page.getByLabel('Password', { exact: true }).fill('adjudicatordemo');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText('Paul Nader')).toBeVisible();
}

const rows = (page: Page) =>
  page.getByRole('table', { name: 'Assigned claims' }).locator('tbody tr');

test.describe('dashboard', () => {
  test('search, filter, sort, pin, page, drawer and open a claim', async ({ page }) => {
    await signIn(page);
    await expect(rows(page)).toHaveCount(5);

    await page.getByRole('searchbox', { name: 'Claimant name' }).fill('martinez');
    await expect(rows(page)).toHaveCount(1);
    await page.getByRole('button', { name: 'Clear claimant name search' }).click();
    await expect(rows(page)).toHaveCount(5);

    await page.getByRole('button', { name: 'Filters' }).click();
    await page.getByRole('combobox', { name: 'Priority' }).selectOption('medium');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(page).toHaveURL(/priority=medium/);
    // Robert Davis, Linda Martinez and Marcus Brown.
    await expect(rows(page)).toHaveCount(3);
    await page.getByRole('button', { name: 'Clear all' }).click();
    await expect(page.getByText('Showing 1–5 of 8 claims')).toBeVisible();

    const due = page.getByRole('columnheader', { name: /Due/ });
    await due.getByRole('button').click();
    await expect(due).toHaveAttribute('aria-sort', 'ascending');

    await page.getByRole('button', { name: 'Pin Robert Davis claim' }).click();
    await page.getByRole('tab', { name: 'Pinned Claims 1' }).click();
    await expect(rows(page)).toHaveCount(1);
    await page.getByRole('tab', { name: 'All Claims 8' }).click();

    await page.getByRole('button', { name: 'Next page' }).click();
    await expect(page.getByText('Showing 6–8 of 8 claims')).toBeVisible();
    await page.getByRole('button', { name: 'Page 1' }).click();

    await rows(page)
      .first()
      .click({ position: { x: 300, y: 20 } });
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();

    // Refresh keeps the view in the URL (the mock session ends on reload, so sign in again).
    await page.getByRole('link', { name: 'Open Paul Nader claim' }).click();
    await expect(page).toHaveURL(/\/claims\/CLM-2024-0520-001234$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Paul Nader' })).toBeVisible();
  });

  test('has no WCAG 2.2 AA violations detectable by axe, apart from the prototype grey text', async ({
    page,
  }) => {
    await signIn(page);
    // Known finding, reported to the project owner (docs/03 §17.3): the prototype's --muted
    // grey (#748197) on white or the light surfaces is 3.6–3.9:1, under the 4.5:1 WCAG 1.4.3
    // minimum for small text. Kept for parity until a decision; any other failure fails here.
    const check = async () => {
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      return results.violations.flatMap((violation) =>
        violation.nodes
          .filter(
            (node) =>
              violation.id !== 'color-contrast' ||
              !node.any.some((check) => check.message.includes('foreground color: #748197')),
          )
          .map((node) => `${violation.id}: ${node.target.join(' ')}`),
      );
    };
    expect(await check()).toEqual([]);
    await page.getByRole('button', { name: 'Filters' }).click();
    await rows(page)
      .first()
      .click({ position: { x: 300, y: 20 } });
    await expect(page.getByRole('dialog')).toBeVisible();
    // Let the slide-in finish: mid-animation colours can't be measured.
    await page.waitForTimeout(400);
    expect(await check()).toEqual([]);
  });

  test('stores only the sidebar preference and puts no names in the URL', async ({ page }) => {
    await signIn(page);
    await page.getByRole('searchbox', { name: 'Claimant name' }).fill('Paul');
    await page.getByRole('searchbox', { name: 'General search' }).fill('Nader');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.getByRole('button', { name: 'Collapse adjudicator sidebar' }).click();
    expect(page.url()).not.toMatch(/paul|nader/i);
    const stored = await page.evaluate(() => ({
      local: Object.fromEntries(Object.entries(window.localStorage)),
      session: Object.keys(window.sessionStorage),
      cookies: document.cookie,
    }));
    expect(stored).toEqual({
      local: { adjudicatorSidebarCollapsed: 'true' },
      session: [],
      cookies: '',
    });
  });
});

test.describe('layout parity with the prototype Dashboard (DI-UI-01)', () => {
  async function box(locator: Locator) {
    const value = await locator.first().boundingBox();
    if (!value) throw new Error('Element not visible.');
    return value;
  }

  test('sidebar, top bar, cards, search, tabs, table and footer sit where the prototype puts them', async ({
    page,
    browser,
  }, testInfo) => {
    const poc = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await poc.clock.setFixedTime(POC_DATE);
    await poc.goto(POC_DASHBOARD);
    await poc.waitForLoadState('networkidle');
    await signIn(page);
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 0);

    const queue = page.locator('main section[aria-labelledby="queue-title"]');
    const pairs: [string, Locator, Locator][] = [
      ['sidebar', page.getByRole('complementary'), poc.locator('aside.sidebar')],
      ['top bar', page.locator('header').first(), poc.locator('header.page-topbar')],
      ['nav link', page.getByRole('link', { name: 'Dashboard' }), poc.locator('.side-link')],
      [
        'profile',
        page.getByRole('region', { name: 'Adjudicator profile' }),
        poc.locator('.adjudicator-profile'),
      ],
      ['summary card', page.locator('article'), poc.locator('.metric-card')],
      ['queue card', queue, poc.locator('section.queue-card')],
      ['title bar', queue.locator('> header'), poc.locator('.queue-titlebar')],
      ['search row', page.getByRole('search'), poc.locator('.claim-searchbar')],
      [
        'claim ID box',
        page.getByRole('searchbox', { name: 'Claim ID' }),
        poc.locator('[data-claim-search="id"]'),
      ],
      ['table header', page.locator('thead tr'), poc.locator('.adjudicator-head')],
      ['first row', rows(page), poc.locator('[data-claim-row]')],
      ['footer', queue.locator('> footer'), poc.locator('.queue-footer')],
    ];
    for (const [name, ours, theirs] of pairs) {
      await test.step(name, async () => {
        const [a, b] = [await box(ours), await box(theirs)];
        for (const key of ['x', 'y', 'width', 'height'] as const) {
          expect(Math.abs(a[key] - b[key]), `${name} ${key}`).toBeLessThanOrEqual(4);
        }
      });
    }

    await testInfo.attach('react-dashboard', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-dashboard', {
      body: await poc.screenshot(),
      contentType: 'image/png',
    });
    await poc.close();
  });
});
