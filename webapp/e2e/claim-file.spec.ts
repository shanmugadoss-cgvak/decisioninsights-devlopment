import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Claim file (M5–M10b): page layout, top bar, notice centre, Overview, Eligibility, Analysis, the right rail, Claimant History
 * and the Decision section with the Reflection Questions step, the per-issue decision and
 * Complete (the golden path) —
 * journey, CSP, accessibility, storage and layout parity with the prototype
 * (docs/09 §4, §6, §12; DI-FR-SH-02 … 08, DI-FR-OV-01 … 10). Runs on the mock layer.
 */
const POC_CLAIM = 'http://localhost:4174/pages/claim-file-process-new.html';

async function openClaim(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill('sarah.johnson@localhost.com');
  await page.getByLabel('Password', { exact: true }).fill('adjudicatordemo');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.getByRole('link', { name: 'Open Paul Nader claim' }).click();
  await expect(page).toHaveURL(/\/claims\/CLM-2024-0520-001234$/);
  await expect(page.getByText('Childcare evidence not collected')).toBeVisible();
}

test.describe('claim file', () => {
  test('opens from the Dashboard, resolves a flag, and goes back', async ({ page }) => {
    const cspErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && /Content Security Policy/i.test(message.text()))
        cspErrors.push(message.text());
    });
    await openClaim(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Paul Nader' })).toBeVisible();
    await expect(page.getByRole('status', { name: 'Notifications' })).toContainText(
      'Adjudication process locked',
    );

    await page.getByRole('meter').hover();
    await expect(page.getByRole('tooltip')).toContainText(
      'How Adjudication Readiness is calculated',
    );
    await page.mouse.move(0, 0);

    await page.getByRole('button', { name: 'Resolve: Childcare evidence not collected' }).click();
    const pop = page.getByRole('dialog', { name: 'Childcare evidence not collected' });
    await pop.getByRole('textbox').fill('Childcare letter requested.');
    await pop.getByRole('button', { name: 'Resolve' }).click();
    await expect(
      page.getByRole('button', { name: 'Resolved: Childcare evidence not collected' }),
    ).toBeDisabled();
    await expect(page.getByTitle('3 open · 1 resolved · 0 no resolution needed')).toBeVisible();

    // The popovers place themselves through element.style, which the CSP allows.
    expect(cspErrors).toEqual([]);

    await page.getByRole('link', { name: 'Back to dashboard' }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('has no WCAG 2.2 AA violations detectable by axe, apart from the prototype grey text', async ({
    page,
  }) => {
    await openClaim(page);
    // Known findings, reported to the project owner (docs/03 §17.3): prototype colours under
    // the 4.5:1 WCAG 1.4.3 minimum for small text — the --muted grey (#748197), the Week Ending /
    // Filed On labels (#94a3b8) and the Medium severity tag (#d97706).
    const known = ['#748197', '#94a3b8', '#d97706'];
    const check = async () => {
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      return results.violations.flatMap((violation) =>
        violation.nodes
          .filter(
            (node) =>
              violation.id !== 'color-contrast' ||
              !node.any.some((item) =>
                known.some((colour) => item.message.includes(`foreground color: ${colour}`)),
              ),
          )
          .map((node) => `${violation.id}: ${node.target.join(' ')}`),
      );
    };
    expect(await check()).toEqual([]);
    await page.getByRole('button', { name: 'Resolve: Date discrepancy' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.waitForTimeout(300);
    expect(await check()).toEqual([]);
  });

  test('stores nothing in the browser', async ({ page }) => {
    await openClaim(page);
    const stored = await page.evaluate(() => ({
      local: Object.keys(window.localStorage),
      session: Object.keys(window.sessionStorage),
      cookies: document.cookie,
    }));
    expect(stored).toEqual({ local: [], session: [], cookies: '' });
  });
});

test.describe('layout parity with the prototype claim file (DI-UI-01)', () => {
  async function box(locator: Locator) {
    const value = await locator.first().boundingBox();
    if (!value) throw new Error('Element not visible.');
    return value;
  }

  test('top bar, Overview, Claim Insights and Attention Required sit where the prototype puts them', async ({
    page,
    browser,
  }, testInfo) => {
    const poc = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await poc.goto(POC_CLAIM);
    await poc.waitForLoadState('networkidle');
    await openClaim(page);
    await page.evaluate(() => document.fonts.ready);
    await page.mouse.move(0, 0);

    const insights = page.getByRole('region', { name: 'Claim Insights' });
    const attention = page.getByRole('region', { name: 'Attention Required' });
    const overview = page.getByRole('region', { name: 'Overview' });
    const pairs: [string, Locator, Locator][] = [
      ['top bar', page.locator('header.sticky'), poc.locator('header.claim-file-topbar')],
      ['top bar card', page.locator('header.sticky > div'), poc.locator('.claim-topbar-card')],
      ['back', page.getByRole('link', { name: 'Back to dashboard' }), poc.locator('.back-button')],
      ['name', page.getByRole('heading', { level: 1 }), poc.locator('.topbar-title h1')],
      ['overview', overview, poc.locator('.overview-card')],
      ['overview header', overview.locator('> header'), poc.locator('.overview-card > header')],
      ['first tab', page.getByRole('tab').first(), poc.locator('.ov-header-tabs button')],
      [
        'collapse',
        page.getByRole('button', { name: 'Collapse Overview' }),
        poc.locator('.overview-card .section-collapse-btn'),
      ],
      ['claim insights', insights, poc.locator('.ds-glance')],
      ['readiness', page.getByRole('meter'), poc.locator('.ds-meter')],
      ['attention', attention, poc.locator('.ds-attn')],
      ['first flag', attention.getByRole('listitem'), poc.locator('.ds-attn-item')],
      [
        'first resolve',
        page.getByRole('button', { name: /^Resolve: / }),
        poc.locator('.ds-resolve'),
      ],
    ];
    for (const [name, ours, theirs] of pairs) {
      await test.step(name, async () => {
        const [a, b] = [await box(ours), await box(theirs)];
        for (const key of ['x', 'y', 'width', 'height'] as const) {
          expect(Math.abs(a[key] - b[key]), `${name} ${key}`).toBeLessThanOrEqual(4);
        }
      });
    }
    await testInfo.attach('react-claim-file', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-claim-file', {
      body: await poc.screenshot(),
      contentType: 'image/png',
    });
    await poc.close();
  });
});

// Known prototype colours, reported to the project owner (docs/03 §17.3); #059669 is the
// Available For Work chip text. The Call attempt chip (#64748b) is skipped only on its own
// #f1f5f9 background (4.3:1).
const knownColours = [
  '#748197',
  '#94a3b8',
  '#d97706',
  '#059669',
  '#64748b, background color: #f1f5f9',
];
async function axeIssues(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    // Answers dimmed by an issue chip are faded on purpose (DI-FR-OV-12; finding, docs/03 §17.3).
    .exclude('[data-dimmed]')
    // The Decision rows, notes and Complete are faded on purpose while locked (DI-FR-SH-07; finding, docs/03 §17.3).
    .exclude('[data-locked-fade]')
    .analyze();
  return results.violations.flatMap((violation) =>
    violation.nodes
      .filter(
        (node) =>
          violation.id !== 'color-contrast' ||
          !node.any.some((item) =>
            knownColours.some((colour) => item.message.includes(`foreground color: ${colour}`)),
          ),
      )
      .map((node) => `${violation.id}: ${node.target.join(' ')}`),
  );
}

test.describe('Overview tabs (M5b)', () => {
  test('each tab opens, filters and closes, with no axe violations', async ({ page }) => {
    await openClaim(page);
    await page.getByRole('tab', { name: 'Conversation' }).click();
    await expect(page.getByText('17 facts from 12 answers')).toBeVisible();
    await page.getByRole('button', { name: 'Work Refusal 6' }).click();
    await expect(page.getByRole('button', { name: 'Work Refusal 6' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await axeIssues(page)).toEqual([]);

    await page.getByRole('tab', { name: 'Documents 6' }).click();
    await expect(page.getByRole('list', { name: 'Documents' }).getByRole('listitem')).toHaveCount(
      6,
    );
    expect(await axeIssues(page)).toEqual([]);

    await page.getByRole('tab', { name: 'Conclusion' }).click();
    await expect(page.getByRole('heading', { name: 'Overall Conclusion' })).toBeVisible();
    expect(await axeIssues(page)).toEqual([]);

    await page.getByRole('button', { name: 'Close and go back to the overview' }).click();
    await expect(page.getByRole('region', { name: 'Claim Insights' })).toBeVisible();
  });

  test('the tabs sit where the prototype puts them', async ({ page, browser }, testInfo) => {
    const poc = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await poc.goto(POC_CLAIM);
    await poc.waitForLoadState('networkidle');
    await openClaim(page);
    await page.evaluate(() => document.fonts.ready);
    const near = async (name: string, ours: Locator, theirs: Locator) => {
      const [a, b] = [await ours.first().boundingBox(), await theirs.first().boundingBox()];
      if (!a || !b) throw new Error(`${name} not visible.`);
      for (const key of ['x', 'y', 'width', 'height'] as const) {
        expect(Math.abs(a[key] - b[key]), `${name} ${key}`).toBeLessThanOrEqual(4);
      }
    };
    const panel = page.getByRole('tabpanel');

    await poc.click('[data-ov-tab="conversation"]');
    await page.getByRole('tab', { name: 'Conversation' }).click();
    await expect(page.getByText('17 facts from 12 answers')).toBeVisible();
    await near('conversation panel', panel, poc.locator('[data-ov-panel="conversation"]'));
    await near('toolbar', panel.locator('> div').first(), poc.locator('.ev-toolbar'));
    await near('first bubble', panel.locator('ol p'), poc.locator('.transcript-line p'));
    await near('first facts', panel.locator('ol ul'), poc.locator('.ev-detail'));
    await testInfo.attach('react-conversation', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-conversation', {
      body: await poc.screenshot(),
      contentType: 'image/png',
    });

    await poc.click('[data-ov-tab="documents"]');
    await page.getByRole('tab', { name: /Documents/ }).click();
    await near(
      'first document',
      page.getByRole('list', { name: 'Documents' }).getByRole('listitem'),
      poc.locator('[data-ov-panel="documents"] .doc-card'),
    );

    await poc.click('[data-ov-tab="conclusion"]');
    await page.getByRole('tab', { name: 'Conclusion' }).click();
    await near(
      'conclusion',
      panel.locator('> div').first(),
      poc.locator('[data-ov-panel="conclusion"] .decision-summary'),
    );
    await poc.close();
  });
});

test.describe('Eligibility Recommendation (M6)', () => {
  test('opens an issue, switches tabs and saves a note, with no axe violations', async ({
    page,
  }) => {
    await openClaim(page);
    const able = page.getByRole('article', { name: 'Able To Work' });
    const row = able.getByRole('button', { name: /^Able/ });

    // Keyboard focus shows the AI details; Esc hides them (WCAG 1.4.13).
    const details = page.getByText(
      'AI recommendation: Deny · Sub type: Illness or Injury · AI confidence: 98%',
      { exact: true },
    );
    await row.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(row).toBeFocused();
    await expect(details).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(details).toBeHidden();
    expect(await axeIssues(page)).toEqual([]);

    await row.click();
    await expect(row).toHaveAttribute('aria-expanded', 'true');
    await expect(able.getByRole('table', { name: 'Able To Work facts' })).toBeVisible();
    expect(await axeIssues(page)).toEqual([]);

    await able.getByRole('tab', { name: 'Conversation' }).click();
    await expect(able.getByText('6 facts from 4 answers')).toBeVisible();
    await able.getByRole('tab', { name: 'Documents' }).click();
    await expect(able.getByRole('list', { name: 'Documents' }).getByRole('listitem')).toHaveCount(
      2,
    );
    await able.getByRole('tab', { name: 'Conclusion' }).click();
    await expect(able.getByText('No disqualifying condition identified')).toBeVisible();
    expect(await axeIssues(page)).toEqual([]);

    await able.getByRole('tab', { name: 'Notes' }).click();
    await able.getByRole('textbox', { name: 'Note for Able To Work' }).fill('Clearance confirmed.');
    await able.getByRole('button', { name: 'Save Note' }).click();
    await expect(
      able.getByRole('list', { name: 'Notes for Able To Work' }).getByRole('listitem'),
    ).toHaveText([/Clearance confirmed\.$/]);
    expect(await axeIssues(page)).toEqual([]);
    await able.getByRole('button', { name: 'Close notes and return to Facts' }).click();
    await expect(able.getByRole('tab', { name: 'Facts' })).toBeFocused();
  });

  test('the rows, tab bar, facts, conclusion and notes sit where the prototype puts them', async ({
    page,
    browser,
  }, testInfo) => {
    const poc = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await poc.goto(POC_CLAIM);
    await poc.waitForLoadState('networkidle');
    await openClaim(page);
    await page.evaluate(() => document.fonts.ready);
    const near = async (name: string, ours: Locator, theirs: Locator) => {
      const [a, b] = [await ours.first().boundingBox(), await theirs.first().boundingBox()];
      if (!a || !b) throw new Error(`${name} not visible.`);
      for (const key of ['x', 'y', 'width', 'height'] as const) {
        expect(Math.abs(a[key] - b[key]), `${name} ${key}`).toBeLessThanOrEqual(4);
      }
    };
    const section = page.getByRole('region', { name: 'Eligibility Recommendation' });
    const able = page.getByRole('article', { name: 'Able To Work' });
    const pocAble = poc.locator('[data-issue="able"]');
    await near('section', section, poc.locator('.eligibility-card'));
    await near('able row', able, pocAble);
    await near(
      'available row',
      page.getByRole('article', { name: 'Available For Work' }),
      poc.locator('[data-issue="available"]'),
    );
    await near(
      'refusal row',
      page.getByRole('article', { name: 'Work Refusal' }),
      poc.locator('[data-issue="refusal"]'),
    );
    const pills = able.locator('> button > span > span');
    await near('claimant pill', pills.nth(0), pocAble.locator('.issue-claimant-combo'));
    await near('AI pill', pills.nth(1), pocAble.locator('.issue-rec-combo'));

    await poc.click('[data-issue="able"] .issue-heading');
    await able.getByRole('button', { name: /^Able/ }).click();
    await page.mouse.move(0, 0);
    await poc.mouse.move(0, 0);
    await near('tab bar', able.getByRole('tablist').locator('..'), pocAble.locator('.issue-tabs'));
    await near(
      'Notes tab',
      able.getByRole('tab', { name: 'Notes' }),
      pocAble.locator('[data-issue-tab="notes"]'),
    );
    const panel = able.getByRole('tabpanel');
    await near('facts panel', panel, pocAble.locator('[data-issue-panel="facts"]'));
    await near('facts row', able.getByRole('row').nth(1), pocAble.locator('.facts-table tbody tr'));
    await testInfo.attach('react-facts', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-facts', {
      body: await poc.screenshot(),
      contentType: 'image/png',
    });

    await poc.click('[data-issue="able"] [data-issue-tab="overview"]');
    await able.getByRole('tab', { name: 'Conclusion' }).click();
    await near('conclusion panel', panel, pocAble.locator('[data-issue-panel="overview"]'));
    await near(
      'conclusion headline',
      panel.getByText('No disqualifying condition identified'),
      pocAble.locator('.issue-summary > strong'),
    );

    await poc.click('[data-issue="able"] [data-issue-tab="notes"]');
    await able.getByRole('tab', { name: 'Notes' }).click();
    await near('notes panel', panel, pocAble.locator('[data-issue-panel="notes"]'));
    await near(
      'note input',
      able.getByRole('textbox'),
      pocAble.locator('[data-issue-panel="notes"] textarea'),
    );
    await poc.close();
  });
});

test.describe('Analysis tab and trace drawer (M7)', () => {
  async function openAnalysis(page: Page) {
    await openClaim(page);
    const able = page.getByRole('article', { name: 'Able To Work' });
    await able.getByRole('button', { name: /^Able/ }).click();
    await able.getByRole('tab', { name: 'Analysis' }).click();
    await expect(
      able.getByRole('table', { name: 'Able To Work facts with evidence' }),
    ).toBeVisible();
    return able;
  }

  test('traces a finding from the keyboard, with no axe violations', async ({ page }) => {
    const cspErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && /Content Security Policy/i.test(message.text()))
        cspErrors.push(message.text());
    });
    const able = await openAnalysis(page);
    await expect(able.getByText('4/7 facts established')).toBeVisible();
    expect(await axeIssues(page)).toEqual([]);

    const fullTrace = able.getByRole('button', { name: 'Full trace: finding 1' });
    await fullTrace.focus();
    await page.keyboard.press('Enter');
    const drawer = page.getByRole('dialog', { name: 'Finding 1' });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('tab', { name: 'A4' })).toHaveAttribute('aria-selected', 'true');
    expect(await axeIssues(page)).toEqual([]);

    const policy = drawer.getByRole('button', { name: 'POL-AB-001: Show in the trace path' });
    await policy.click();
    await expect(policy).toHaveAttribute('aria-pressed', 'true');
    await expect(drawer.getByRole('status')).toHaveText(
      'Selected in the trace path: Policy POL-AB-001',
    );
    const clear = drawer.getByRole('button', { name: 'Selected: Clear highlight' });
    await expect(clear).toBeInViewport();
    // Dimmed steps are faded on purpose; axe skips them (docs/03 §17.3).
    expect(await axeIssues(page)).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(clear).toBeHidden();
    await expect(drawer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(fullTrace).toBeFocused();

    await able.getByRole('button', { name: 'A3: open the fact' }).first().click();
    const fact = page.getByRole('dialog', { name: 'Fact A3' });
    // Let the drawer finish sliding in before axe measures the colours.
    await page.waitForTimeout(400);
    await expect(fact.getByText('· earlier than the 08/03 injury').first()).toBeVisible();
    expect(await axeIssues(page)).toEqual([]);
    await fact.getByRole('button', { name: 'Close' }).click();
    await expect(fact).toBeHidden();
    expect(cspErrors).toEqual([]);
  });

  test('the briefing and the drawer sit where the prototype puts them', async ({
    page,
    browser,
  }, testInfo) => {
    const poc = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await poc.goto(POC_CLAIM);
    await poc.waitForLoadState('networkidle');
    const able = await openAnalysis(page);
    await page.evaluate(() => document.fonts.ready);
    const pocAble = poc.locator('[data-issue="able"]').first();
    await pocAble.locator('.issue-heading').first().click();
    await pocAble.locator('[data-issue-tab="ai"]').click();
    await page.mouse.move(0, 0);
    await poc.mouse.move(0, 0);
    const near = async (name: string, ours: Locator, theirs: Locator) => {
      const [a, b] = [await ours.first().boundingBox(), await theirs.first().boundingBox()];
      if (!a || !b) throw new Error(`${name} not visible.`);
      for (const key of ['x', 'y', 'width', 'height'] as const) {
        expect(Math.abs(a[key] - b[key]), `${name} ${key}`).toBeLessThanOrEqual(4);
      }
    };
    const panel = able.getByRole('tabpanel');
    const pocPanel = pocAble.locator('[data-issue-panel="ai"]');
    await near(
      'summary chips',
      panel.locator('> div > div').first(),
      pocPanel.locator('.brief-kpis'),
    );
    await near(
      'facts card',
      panel.getByRole('region', { name: 'Facts' }),
      pocPanel.locator('.sec').nth(0),
    );
    await near(
      'facts row 3',
      panel.getByRole('table').nth(0).locator('tbody tr').nth(2),
      pocPanel.locator('.tbl').nth(0).locator('tbody tr').nth(2),
    );
    await near(
      'findings card',
      panel.getByRole('region', { name: 'Findings and Evidence' }),
      pocPanel.locator('.sec').nth(1),
    );

    await pocPanel.locator('[data-aib-trace="able|finding:AB-1"]').click();
    await panel.getByRole('button', { name: 'Full trace: finding 1' }).click();
    const drawer = page.getByRole('dialog', { name: 'Finding 1' });
    await expect(drawer).toBeVisible();
    // Let both drawers finish sliding in.
    await page.waitForTimeout(400);
    await poc.waitForTimeout(400);
    const pocDrawer = poc.locator('.aib-drawer');
    await near('drawer', drawer, pocDrawer);
    await near('drawer header', drawer.locator('header').first(), pocDrawer.locator('.aib-head'));
    await near(
      'summary',
      drawer.getByRole('region', { name: 'Summary' }),
      pocDrawer.locator('.aib-sec').nth(0),
    );
    await near(
      'AI Reasoning',
      drawer.getByText('AI Reasoning').locator('..'),
      pocDrawer.locator('.reason'),
    );
    await near(
      'trace path',
      drawer.getByRole('region', { name: 'Trace path' }),
      pocDrawer.locator('.aib-sec').nth(1),
    );
    await near(
      'first step',
      drawer.getByRole('tabpanel').locator('> div').first(),
      pocDrawer.locator('.fact-panel:not([hidden]) .step').first(),
    );
    await testInfo.attach('react-finding', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-finding', {
      body: await poc.screenshot(),
      contentType: 'image/png',
    });
    await poc.close();
  });
});

test.describe('Right rail (M8a)', () => {
  test('collapses a widget, shows a source on focus and saves a note, with no axe violations', async ({
    page,
  }) => {
    await openClaim(page);
    const rail = page.getByRole('complementary', { name: 'Claim details' });
    await expect(rail.getByText('2 of 3 received')).toBeVisible();
    expect(await axeIssues(page)).toEqual([]);

    // Keyboard focus on an info button shows where the event came from; Esc hides it.
    const info = rail.getByRole('button', {
      name: 'Collected: 08/09/2026 10:15 AM · Hospital Discharge Summary',
    });
    await info.focus();
    const tip = page.getByText('Collected: 08/09/2026 10:15 AM · Hospital Discharge Summary', {
      exact: true,
    });
    await expect(tip.last()).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tip.last()).toBeHidden();

    await rail.getByRole('button', { name: 'Collapse document list' }).click();
    await expect(rail.getByRole('table')).toBeHidden();
    await rail.getByRole('button', { name: 'Expand document list' }).click();
    await expect(rail.getByRole('table')).toBeVisible();

    const box = rail.getByRole('textbox', { name: 'New note' });
    await box.fill('Supervisor review not required.');
    await box.press('Enter');
    await expect(rail.getByRole('list', { name: 'Notes on this claim' })).toContainText(
      'Supervisor review not required.',
    );
    await expect(box).toHaveValue('');
    expect(await axeIssues(page)).toEqual([]);
  });

  test('the four widgets sit where the prototype puts them', async ({
    page,
    browser,
  }, testInfo) => {
    const poc = await browser.newPage({ viewport: { width: 1440, height: 1300 } });
    await poc.goto(POC_CLAIM);
    await poc.waitForLoadState('networkidle');
    await page.setViewportSize({ width: 1440, height: 1300 });
    await openClaim(page);
    await page.evaluate(() => document.fonts.ready);
    const near = async (name: string, ours: Locator, theirs: Locator) => {
      const [a, b] = [await ours.first().boundingBox(), await theirs.first().boundingBox()];
      if (!a || !b) throw new Error(`${name} not visible.`);
      for (const key of ['x', 'y', 'width', 'height'] as const) {
        expect(Math.abs(a[key] - b[key]), `${name} ${key}`).toBeLessThanOrEqual(4);
      }
    };
    const rail = page.getByRole('complementary', { name: 'Claim details' });
    const pocRail = poc.locator('.claim-decision-rail');
    await expect(rail.getByText('Childcare evidence')).toBeVisible();
    await near('rail', rail, pocRail);
    await near(
      'timeline',
      rail.getByRole('region', { name: /^Relevant Timeline/ }),
      pocRail.locator('.timeline-widget'),
    );
    await near(
      'first event',
      rail.getByRole('listitem').first(),
      pocRail.locator('.rt-item').first(),
    );
    await near(
      'evidence',
      rail.getByRole('region', { name: /^Document List/ }),
      pocRail.locator('.evidence-widget'),
    );
    await near(
      'evidence gap row',
      rail.getByRole('row').last(),
      pocRail.locator('.evidence-table tbody tr').last(),
    );
    await near(
      'questions',
      rail.getByRole('region', { name: /^Reflection Questions/ }),
      pocRail.locator('.reflection-widget'),
    );
    await near(
      'first question',
      rail
        .getByRole('region', { name: /^Reflection Questions/ })
        .getByRole('listitem')
        .first(),
      pocRail.locator('.rq-status-item').first(),
    );
    await near(
      'notes',
      rail.getByRole('region', { name: /^Notes/ }),
      pocRail.locator('.notes-widget'),
    );
    await near(
      'note box',
      rail.getByRole('textbox', { name: 'New note' }),
      pocRail.locator('[data-rail-note-input]'),
    );
    await testInfo.attach('react-rail', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-rail', {
      body: await poc.screenshot(),
      contentType: 'image/png',
    });
    await poc.close();
  });
});

test.describe('Claimant History (M8b)', () => {
  test('filters, resets, sorts and closes, with no axe violations', async ({ page }) => {
    await openClaim(page);
    const history = page.getByRole('button', { name: 'History' });
    await history.click();
    const drawer = page.getByRole('dialog', { name: 'Claimant History' });
    const weeks = drawer.getByRole('list', { name: 'Previous weeks' }).locator('> li');
    await expect(weeks).toHaveCount(5);
    expect(await axeIssues(page)).toEqual([]);

    const decision = drawer.getByRole('button', { name: /^Decision/ });
    await decision.click();
    expect(await axeIssues(page)).toEqual([]);
    await drawer.getByRole('option', { name: 'Deny' }).click();
    await page.keyboard.press('Escape');
    await expect(drawer.getByRole('listbox')).toBeHidden();
    await expect(drawer).toBeVisible();
    await expect(weeks).toHaveCount(1);
    await expect(drawer.getByRole('status')).toHaveText(
      'BYE: December 31, 2026 · 1 filter on · newest first',
    );
    // The row's issue line is cut off: More opens it.
    const more = weeks.first().getByRole('button', { name: /^More: all issues/ });
    await more.click();
    await expect(weeks.first().getByRole('button', { name: /^Less: fewer issues/ })).toBeVisible();

    await drawer.getByRole('button', { name: 'Reset filters' }).click();
    await expect(weeks).toHaveCount(5);
    await drawer.getByRole('button', { name: /^Sort by/ }).click();
    await drawer.getByRole('option', { name: 'Oldest first' }).click();
    await expect(weeks.first()).toContainText('Week Ending 07/04/2026');
    expect(await axeIssues(page)).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(history).toBeFocused();
  });

  test('View opens the previous week read-only in a new tab', async ({ page, context }) => {
    await openClaim(page);
    await page.getByRole('button', { name: 'History' }).click();
    const drawer = page.getByRole('dialog', { name: 'Claimant History' });
    const view = drawer.getByRole('link', {
      name: 'View week ending 07/18/2026 (opens in a new tab, view only)',
    });
    const [tab] = await Promise.all([context.waitForEvent('page'), view.click()]);
    await tab.waitForLoadState();
    // Mock mode: a new tab starts signed out, then returns to the requested week.
    await expect(tab).toHaveURL(/\/login\?returnTo=/);
    await tab.getByLabel('Email address').fill('sarah.johnson@localhost.com');
    await tab.getByLabel('Password', { exact: true }).fill('adjudicatordemo');
    await tab.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(tab).toHaveURL(/\/claims\/CLM-H-20260718\/view$/);
    await expect(
      tab.getByText(
        'Previous claim · Week ending 07/18/2026 · View only. Close this tab to return to the current adjudication.',
      ),
    ).toBeVisible();
    await expect(tab.getByRole('status', { name: 'Notifications' })).toHaveCount(0);
    await expect(tab.getByRole('button', { name: /^Resolve:/ })).toHaveCount(0);
    await tab.close();
  });

  test('the drawer sits where the prototype puts it', async ({ page, browser }, testInfo) => {
    const poc = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await poc.goto(POC_CLAIM);
    await poc.waitForLoadState('networkidle');
    await openClaim(page);
    await page.evaluate(() => document.fonts.ready);
    await poc.locator('[data-history-open]').dispatchEvent('click');
    await page.getByRole('button', { name: 'History' }).click();
    const drawer = page.getByRole('dialog', { name: 'Claimant History' });
    const weeks = drawer.getByRole('list', { name: 'Previous weeks' }).locator('> li');
    await expect(weeks).toHaveCount(5);
    await page.waitForTimeout(400);
    await poc.waitForTimeout(400);
    const near = async (name: string, ours: Locator, theirs: Locator) => {
      const [a, b] = [await ours.first().boundingBox(), await theirs.first().boundingBox()];
      if (!a || !b) throw new Error(`${name} not visible.`);
      for (const key of ['x', 'y', 'width', 'height'] as const) {
        expect(Math.abs(a[key] - b[key]), `${name} ${key}`).toBeLessThanOrEqual(4);
      }
    };
    const pocDrawer = poc.locator('.history-drawer');
    await near('drawer', drawer, pocDrawer);
    await near('header', drawer.locator('header').first(), pocDrawer.locator('.history-head'));
    await near(
      'Search & Filter',
      drawer.getByRole('region', { name: 'Search & Filter' }),
      pocDrawer.locator('.hc-search-section'),
    );
    await near(
      'Reset filters',
      drawer.getByRole('button', { name: 'Reset filters' }),
      pocDrawer.locator('.hc-reset'),
    );
    await near(
      'first field',
      drawer.getByRole('button', { name: /^Benefit year/ }),
      pocDrawer.locator('.hc-ms-btn').first(),
    );
    await near(
      'last field',
      drawer.getByRole('button', { name: /^Adjudicator/ }),
      pocDrawer.locator('.hc-ms-btn').nth(7),
    );
    await near(
      'Previous Claims',
      drawer.getByRole('region', { name: /^Previous Claims/ }),
      pocDrawer.locator('.hc-results'),
    );
    await near(
      'Sort by',
      drawer.getByRole('button', { name: /^Sort by/ }),
      pocDrawer.locator('.hc-results-sort .hc-ms-btn'),
    );
    await near('summary', drawer.getByRole('status'), pocDrawer.locator('.hc-results-bar'));
    await near('first week', weeks.first(), pocDrawer.locator('.hw-row:not([hidden])').first());
    await near('third week', weeks.nth(2), pocDrawer.locator('.hw-row:not([hidden])').nth(2));
    await near(
      'View',
      weeks.first().getByRole('link'),
      pocDrawer.locator('.hw-row:not([hidden]) .history-link').first(),
    );
    await poc.locator('[data-hc-ms="weeks"] [data-hc-ms-toggle]').click();
    await drawer.getByRole('button', { name: /^Week Ending/ }).click();
    await near(
      'week panel',
      drawer.getByRole('listbox').locator('..'),
      pocDrawer.locator('[data-hc-ms="weeks"] .hc-ms-panel'),
    );
    await near(
      'first week option',
      drawer.getByRole('option').first(),
      pocDrawer.locator('[data-hc-ms="weeks"] .hc-ms-opt').first(),
    );
    await testInfo.attach('react-history', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-history', {
      body: await poc.screenshot(),
      contentType: 'image/png',
    });
    await poc.close();
  });
});

test.describe('Document viewer (M8c)', () => {
  test('pages, zooms and fits a PDF with the real pdf.js, with no CSP errors or axe violations', async ({
    page,
  }) => {
    const cspErrors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && /Content Security Policy/i.test(message.text()))
        cspErrors.push(message.text());
    });
    await openClaim(page);
    await page.getByRole('tab', { name: /^Documents/ }).click();
    const view = page.getByRole('button', { name: 'View Hospital Discharge Summary.pdf' });
    await view.click();
    const viewer = page.getByRole('dialog', { name: 'Hospital Discharge Summary.pdf' });
    const toolbar = viewer.getByRole('toolbar', { name: 'Document controls' });
    await expect(toolbar.getByText('Page 1 of 2')).toBeVisible({ timeout: 15_000 });
    // The page is drawn and its text is selectable (text layer).
    await expect(viewer.getByText('HOSPITAL DISCHARGE SUMMARY')).toBeAttached();
    await expect(viewer.locator('canvas')).toHaveCount(1);

    await toolbar.getByRole('button', { name: 'Next page' }).click();
    await expect(toolbar.getByText('Page 2 of 2')).toBeVisible();
    await expect(viewer.getByText('DISCHARGE INSTRUCTIONS')).toBeAttached();
    await page.keyboard.press('ArrowLeft');
    await expect(toolbar.getByText('Page 1 of 2')).toBeVisible();

    await toolbar.getByRole('button', { name: 'Zoom in' }).click();
    await expect(toolbar.getByText('125%')).toBeVisible();
    await page.keyboard.press('-');
    await page.keyboard.press('-');
    await expect(toolbar.getByText('75%')).toBeVisible();
    const fit = toolbar.getByRole('button', { name: 'Fit to width' });
    await fit.click();
    await expect(fit).toHaveAttribute('aria-pressed', 'true');
    // 960 px viewer, 40 px canvas padding, scroll bar: the 612 pt page fits at about 150 %.
    await expect(toolbar.locator('output')).toHaveText(/^1[45]\d%$/);
    await page.waitForTimeout(400);
    expect(await axeIssues(page)).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(view).toBeFocused();
    expect(cspErrors).toEqual([]);
  });

  test('shows the image and the transcript, with no axe violations, and no download', async ({
    page,
  }) => {
    await openClaim(page);
    await page.getByRole('tab', { name: /^Documents/ }).click();
    await page.getByRole('button', { name: 'View Work Search Record.png' }).click();
    const image = page.getByRole('dialog', { name: 'Work Search Record.png' });
    const picture = image.getByRole('img', { name: 'Work Search Record.png (Image)' });
    await expect(picture).toBeVisible();
    // Shown from an in-memory address, never a public or signed link (DI-FR-DV-05).
    await expect(picture).toHaveAttribute('src', /^blob:/);
    await expect(image.getByRole('button', { name: /download|print/i })).toHaveCount(0);
    await expect(image.getByRole('link')).toHaveCount(0);
    await page.waitForTimeout(400);
    expect(await axeIssues(page)).toEqual([]);
    await image.getByRole('button', { name: 'Close document' }).click();
    await expect(image).toBeHidden();

    await page.getByRole('button', { name: 'View Conversation Transcript.pdf' }).click();
    const transcript = page.getByRole('dialog', { name: 'Conversation Transcript.pdf' });
    const turns = transcript.getByRole('list', { name: 'Conversation transcript' }).locator('> li');
    await expect(turns).toHaveCount(24);
    await expect(turns.first()).toContainText('Were you physically able to work');
    await page.waitForTimeout(400);
    expect(await axeIssues(page)).toEqual([]);
  });
});

test.describe('Decision and Reflection Questions (M9a)', () => {
  async function openDecision(page: Page) {
    await openClaim(page);
    await page.getByRole('button', { name: 'Expand Decision' }).click();
    const card = page.locator('#decision-rq-card');
    await expect(card).toBeVisible();
    return card;
  }
  const complete = (page: Page) => page.getByRole('button', { name: 'Complete' });

  test('sends two questions, the claimant replies, and NEW goes once the responses are read, with no axe violations', async ({
    page,
  }) => {
    // The page checks for a reply every 30 s (docs/04 §7.1), so this journey takes up to a minute.
    test.setTimeout(90_000);
    const card = await openDecision(page);
    await expect(complete(page)).toHaveAttribute('aria-disabled', 'true');
    expect(await axeIssues(page)).toEqual([]);

    await card.getByRole('button', { name: 'Send to Claimant' }).first().click();
    const footerSend = card.getByRole('button', { name: 'Send to Claimant' }).nth(1);
    await expect(footerSend).toHaveAttribute('aria-disabled', 'true');
    await footerSend.focus();
    await expect(
      page.getByText('Select at least one question', { exact: true }).last(),
    ).toBeVisible();
    for (const box of await card.getByRole('checkbox').all()) await box.check();
    await expect(footerSend).not.toHaveAttribute('aria-disabled');
    expect(await axeIssues(page)).toEqual([]);
    await footerSend.click();
    await expect(page.getByText('Send to Claimant: 2 questions sent.')).toBeVisible();
    await expect(card.getByText('Awaiting response')).toBeVisible();
    await expect(card).toContainText(/response due in 4\dh \d\dm/);

    // The mock claimant answers 3 s later; the page learns it from its regular check.
    const view = page.getByRole('button', { name: 'View Responses, new claimant response' });
    await expect(view).toBeVisible({ timeout: 45_000 });
    await expect(page.locator('#decision-rq-card')).toHaveCount(0);
    await expect(complete(page)).not.toHaveAttribute('aria-disabled');
    await view.click();
    const responses = page.getByRole('region', { name: /^Reflection Question Responses/ });
    await expect(responses).toContainText('Yes, available after discharge on 08/05');
    await expect(page.getByRole('button', { name: 'Hide Responses' })).toBeVisible();
    await expect(page.getByText('New', { exact: true })).toHaveCount(0);
    expect(await axeIssues(page)).toEqual([]);
  });

  test('Skip Questions asks first, then unlocks the decision', async ({ page }) => {
    const card = await openDecision(page);
    await card.getByRole('button', { name: 'Skip Questions' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.getByText(/^Proceeded without reflection questions/).first()).toBeVisible();
    await expect(page.locator('#decision-rq-card')).toHaveCount(0);
    await expect(complete(page)).not.toHaveAttribute('aria-disabled');
    await expect(page.getByRole('button', { name: /^View Responses/ })).toHaveCount(0);
  });

  test('the section, the step card, its workspace and the sent view sit where the prototype puts them', async ({
    page,
    browser,
  }, testInfo) => {
    const poc = await browser.newPage({ viewport: { width: 1440, height: 1300 } });
    await poc.goto(POC_CLAIM);
    await poc.waitForLoadState('networkidle');
    await page.setViewportSize({ width: 1440, height: 1300 });
    const pocToggle = poc.locator('[data-section-toggle=adjudicator]');
    if ((await pocToggle.getAttribute('aria-expanded')) === 'false') await pocToggle.click();
    const card = await openDecision(page);
    await page.evaluate(() => document.fonts.ready);
    const section = page.locator('section[aria-labelledby=decision-title]');
    const pocSection = poc.locator('[data-decision-card]');
    const pocCard = poc.locator('#decision-rq-card');
    // Positions are compared inside the section, so a difference higher up the page is not counted twice.
    const near = async (name: string, ours: Locator, theirs: Locator, skip: string[] = []) => {
      const [s, t] = [await section.boundingBox(), await pocSection.boundingBox()];
      const [a, b] = [await ours.first().boundingBox(), await theirs.first().boundingBox()];
      if (!a || !b || !s || !t) throw new Error(`${name} not visible.`);
      const diffs = {
        x: a.x - b.x,
        y: a.y - s.y - (b.y - t.y),
        width: a.width - b.width,
        height: a.height - b.height,
      };
      for (const [key, diff] of Object.entries(diffs)) {
        if (skip.includes(key)) continue;
        expect(Math.abs(diff), `${name} ${key}`).toBeLessThanOrEqual(4);
      }
    };
    await near('section', section, pocSection);
    await near('step card', card, pocCard);
    await near(
      'Send to Claimant',
      card.getByRole('button', { name: 'Send to Claimant' }),
      poc.locator('[data-rq-head-mode=send]'),
    );
    await near(
      'Skip Questions',
      card.getByRole('button', { name: 'Skip Questions' }),
      poc.locator('[data-rq-head-mode=proceed]'),
    );
    const rows = section.locator('article');
    const pocRows = pocSection.locator('.decision-issues .issue-card');
    await near('first issue row', rows.nth(0), pocRows.nth(0));
    await near('last issue row', rows.nth(2), pocRows.nth(2));
    await near(
      'notes',
      section.locator('textarea'),
      pocSection.locator('.adjudicator-notes-panel textarea'),
    );

    // The Send workspace.
    await card.getByRole('button', { name: 'Send to Claimant' }).first().click();
    await poc.locator('[data-rq-head-mode=send]').click();
    await near('workspace', card, pocCard);
    await near(
      'add question',
      card.getByRole('textbox', { name: 'Add question' }),
      poc.locator('#new-rq'),
    );
    await near(
      'footer send',
      card.getByRole('button', { name: 'Send to Claimant' }).nth(1),
      poc.locator('[data-send-rq]'),
    );

    // The sent view.
    for (const box of await card.getByRole('checkbox').all()) await box.check();
    for (const box of await pocCard.locator('input[type=checkbox]').all()) {
      if (await box.isVisible()) await box.check();
    }
    await card.getByRole('button', { name: 'Send to Claimant' }).nth(1).click();
    await poc.locator('[data-send-rq]').click();
    await expect(card.getByText('Awaiting response')).toBeVisible();
    // The sent view follows design screenshot 15 rather than the prototype's sent list, so its height differs (docs/03 §9.6).
    await near('sent view', card, pocCard, ['height']);

    await testInfo.attach('react-decision', {
      body: await card.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-decision', {
      body: await pocCard.screenshot(),
      contentType: 'image/png',
    });
    await poc.close();
  });
});

test.describe('Reflection Questions: Call Claimant (M9b)', () => {
  async function openCall(page: Page) {
    await openClaim(page);
    await page.getByRole('button', { name: 'Expand Decision' }).click();
    const card = page.locator('#decision-rq-card');
    await card.getByRole('button', { name: 'Call Claimant' }).click();
    await expect(card.getByRole('radiogroup', { name: 'Call outcome' })).toBeVisible();
    return card;
  }
  async function logAttempt(card: Locator) {
    await card.getByRole('radio', { name: 'No answer' }).check();
    await card.getByRole('checkbox', { name: /^I left a message/ }).check();
    await card.getByRole('button', { name: 'Log attempt' }).click();
    await expect(card.getByRole('radiogroup')).toHaveCount(0);
  }

  test('Call answered saves the responses, unlocks, and the Record shows them, with no axe violations', async ({
    page,
  }) => {
    const card = await openCall(page);
    const save = card.getByRole('button', { name: 'Save Responses' });
    await expect(save).toHaveAttribute('aria-disabled', 'true');
    await save.focus();
    await expect(
      page.getByText('Select a question and enter the claimant response', { exact: true }).last(),
    ).toBeVisible();
    await card.getByRole('checkbox', { name: 'Was Paul available after discharge?' }).check();
    await expect(card.getByRole('radio', { name: 'Call answered' })).toBeChecked();
    await card
      .getByRole('textbox', { name: 'Claimant response to: Was Paul available after discharge?' })
      .fill('Yes, from 08/05.');
    expect(await axeIssues(page)).toEqual([]);
    await save.click();

    await expect(
      page.getByText(/^Reflection questions answered on a call with the claimant/).first(),
    ).toBeVisible();
    await expect(page.locator('#decision-rq-card')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Complete' })).not.toHaveAttribute(
      'aria-disabled',
    );
    await page.getByRole('button', { name: 'View Responses' }).click();
    const record = page.getByRole('region', { name: /^Record of Reflection Questions/ });
    await expect(record).toContainText('Yes, from 08/05.');
    await expect(record).toContainText('Paul Nader (via Sarah Johnson)');
    expect(await axeIssues(page)).toEqual([]);
  });

  test('No answer logs the calls; at the limit the outcomes lock, with no axe violations', async ({
    page,
  }) => {
    const card = await openCall(page);
    await card.getByRole('radio', { name: 'No answer' }).check();
    expect(await axeIssues(page)).toEqual([]);
    await card.getByRole('radio', { name: 'Call answered' }).check();
    await logAttempt(card);
    await expect(card).toContainText(/1 unanswered call · call window ends \d\d\/\d\d\/\d{4}/);
    await card.getByRole('button', { name: 'Call Claimant' }).click();
    await logAttempt(card);
    await expect(card).toContainText(/2 unanswered calls · call window ends/);
    await card.getByRole('button', { name: 'Call Claimant' }).click();
    await expect(card.getByRole('radio', { name: 'No answer' })).toBeDisabled();
    await expect(card).toContainText('Call attempt limit reached (2 of 2).');
    await expect(
      card.getByRole('list', { name: 'Contact attempts' }).getByRole('listitem'),
    ).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Complete' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(await axeIssues(page)).toEqual([]);
  });

  test('the Call row, both outcomes and the limit view sit where the prototype puts them', async ({
    page,
    browser,
  }, testInfo) => {
    const poc = await browser.newPage({ viewport: { width: 1440, height: 1300 } });
    await poc.goto(POC_CLAIM);
    await poc.waitForLoadState('networkidle');
    await page.setViewportSize({ width: 1440, height: 1300 });
    const pocToggle = poc.locator('[data-section-toggle=adjudicator]');
    if ((await pocToggle.getAttribute('aria-expanded')) === 'false') await pocToggle.click();
    const card = await openCall(page);
    await page.evaluate(() => document.fonts.ready);
    const pocCard = poc.locator('#decision-rq-card');
    await poc.locator('[data-rq-head-mode=handle]').click();
    // Positions are compared inside the card.
    const near = async (name: string, ours: Locator, theirs: Locator) => {
      const [s, t] = [await card.boundingBox(), await pocCard.boundingBox()];
      const [a, b] = [await ours.first().boundingBox(), await theirs.first().boundingBox()];
      if (!a || !b || !s || !t) throw new Error(`${name} not visible.`);
      const diffs = {
        x: a.x - s.x - (b.x - t.x),
        y: a.y - s.y - (b.y - t.y),
        width: a.width - b.width,
        height: a.height - b.height,
      };
      for (const [key, diff] of Object.entries(diffs)) {
        expect(Math.abs(diff), `${name} ${key}`).toBeLessThanOrEqual(4);
      }
    };
    const answered = card.locator('label').filter({ has: page.locator('input[value=answered]') });
    const missed = card.locator('label').filter({ has: page.locator('input[value=no_answer]') });
    const chip = card.getByText(/^Call attempt/);

    // The Call view.
    await near('call view', card, pocCard);
    await near('Call answered', answered, poc.locator('[data-rq-call-opt=answered]'));
    await near('No answer', missed, poc.locator('[data-rq-call-opt=no-answer]'));
    await near('attempt chip', chip, poc.locator('[data-rq-attempt-count]'));

    // Call answered, with both responses.
    for (const box of await card.getByRole('checkbox').all()) await box.check();
    for (const box of await pocCard.locator('[data-rq-question]').all()) await box.check();
    await near('answered workspace', card, pocCard);
    const responses = card.getByRole('textbox', { name: /^Claimant response to/ });
    const pocResponses = poc.locator('[data-handle-answer]');
    await near('first response', responses.nth(0), pocResponses.nth(0));
    await near('second response', responses.nth(1), pocResponses.nth(1));
    await near(
      'Save Responses',
      card.getByRole('button', { name: 'Save Responses' }),
      poc.locator('[data-send-rq]'),
    );

    // No answer, with the message ticked.
    await missed.click();
    await poc.locator('[data-rq-call-opt=no-answer]').click();
    await card.getByRole('checkbox', { name: /^I left a message/ }).check();
    await poc.locator('[data-rq-call-ack]').check();
    await near('no-answer workspace', card, pocCard);
    await near(
      'message left',
      card.locator('label').filter({ hasText: /^I left a message/ }),
      poc.locator('.rq-call-ack'),
    );
    await near(
      'additional message',
      card.getByRole('textbox', { name: 'Additional message (optional)' }),
      poc.locator('[data-rq-call-note]'),
    );
    await near(
      'Log attempt',
      card.getByRole('button', { name: 'Log attempt' }),
      poc.locator('[data-rq-call-log-btn]'),
    );

    // Two unanswered calls: the limit view.
    await card.getByRole('button', { name: 'Log attempt' }).click();
    await poc.locator('[data-rq-call-log-btn]').click();
    await expect(card.getByRole('radiogroup')).toHaveCount(0);
    await card.getByRole('button', { name: 'Call Claimant' }).click();
    await poc.locator('[data-rq-head-mode=handle]').click();
    await logAttempt(card);
    await poc.locator('[data-rq-call-opt=no-answer]').click();
    await poc.locator('[data-rq-call-ack]').check();
    await poc.locator('[data-rq-call-log-btn]').click();
    await card.getByRole('button', { name: 'Call Claimant' }).click();
    await poc.locator('[data-rq-head-mode=handle]').click();
    await expect(card).toContainText('Call attempt limit reached');
    await near('limit view', card, pocCard);
    await near('limit chip', chip, poc.locator('[data-rq-attempt-count]'));
    const calls = card.getByRole('list', { name: 'Contact attempts' }).getByRole('listitem');
    const pocCalls = poc.locator('[data-rq-call-log] li');
    await near('first call', calls.nth(0), pocCalls.nth(0));
    await near('second call', calls.nth(1), pocCalls.nth(1));
    await near('limit message', card.locator('footer p'), poc.locator('[data-rq-status]'));
    await near(
      'Cancel',
      card.getByRole('button', { name: 'Cancel' }),
      poc.locator('[data-rq-cancel]'),
    );

    await testInfo.attach('react-call-limit', {
      body: await card.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-call-limit', {
      body: await pocCard.screenshot(),
      contentType: 'image/png',
    });
    await poc.close();
  });
});

test.describe('Decision: one issue at a time (M10a)', () => {
  /** Opens Decision and skips the reflection questions, so the decision is unlocked. */
  async function openUnlocked(page: Page) {
    await openClaim(page);
    await page.getByRole('button', { name: 'Expand Decision' }).click();
    await page.getByRole('button', { name: 'Skip Questions' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(page.locator('#decision-rq-card')).toHaveCount(0);
    return page.locator('section[aria-labelledby=decision-title]');
  }
  const issue = (section: Locator, name: string) => section.getByRole('article', { name });
  const head = (row: Locator) => row.getByRole('button').first();

  test('accepts Able, overrides Available, adds reasoning on Work Refusal, with no axe violations', async ({
    page,
  }) => {
    const section = await openUnlocked(page);
    const notices = page.getByRole('status', { name: 'Notifications' });

    const able = issue(section, 'Able To Work');
    await head(able).click();
    await expect(able.getByRole('checkbox', { name: 'Accept Decision Deny' })).toBeChecked();
    expect(await axeIssues(page)).toEqual([]);
    await able.getByRole('button', { name: 'Submit Able: Illness or Injury, Deny' }).click();
    await expect(notices).toContainText('Able To Work: Denied saved. 2 issues left to decide.');
    await expect(head(able)).toHaveAttribute('aria-expanded', 'false');
    await expect(head(able)).toBeFocused();
    await expect(head(able)).toContainText('Denied');
    await expect(page.getByText('1 issue resolved of 3')).toBeVisible();
    // The green message goes after 6 s (prototype-new.js 3802).
    await expect(notices).not.toContainText('Able To Work: Denied saved.', { timeout: 9_000 });

    const available = issue(section, 'Available For Work');
    await head(available).click();
    await available
      .getByRole('button', { name: 'Change the decision (AI: No issue found)' })
      .click();
    const select = available.getByRole('combobox', { name: 'New decision' });
    await expect(select).toBeFocused();
    await select.selectOption('deny');
    const submit = available.getByRole('button', { name: /^Submit Available/ });
    await expect(submit).toHaveAttribute('aria-disabled', 'true');
    await submit.focus();
    await expect(
      page.getByText('To record the decision, give your reasoning.', { exact: true }).last(),
    ).toBeVisible();
    await available
      .getByRole('textbox', { name: 'Your reasoning for Available For Work' })
      .fill('No childcare in place for the week.');
    await expect(available.getByText('Saved', { exact: true })).toBeVisible();
    expect(await axeIssues(page)).toEqual([]);
    await submit.click();
    await expect(notices).toContainText(
      'Available For Work: Denied (override) saved. 1 issue left to decide.',
    );

    const refusal = issue(section, 'Work Refusal');
    await head(refusal).click();
    const add = refusal.getByRole('button', { name: 'Add to Reasoning' });
    await add.click();
    // Its colours fade in over 150 ms.
    await expect(add).toHaveCSS('background-color', 'rgb(37, 99, 235)');
    await refusal
      .getByRole('textbox', { name: 'Additional Reasoning' })
      .fill('The employer confirmed no offer was made.');
    expect(await axeIssues(page)).toEqual([]);
    await refusal.getByRole('button', { name: 'Save reasoning' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await expect(refusal.getByText('The employer confirmed no offer was made.')).toBeVisible();
    await refusal.getByRole('button', { name: 'Accept Reasoning' }).click();
    await expect(refusal.getByRole('button', { name: 'Reasoning Accepted' })).toBeVisible();
    await refusal.getByRole('button', { name: /^Submit Work Refusal/ }).click();
    await expect(notices).toContainText(
      'Work Refusal: Cleared saved. All issues are decided. Select Complete to finish the decision.',
    );
    await expect(page.getByText('3 issues resolved of 3')).toBeVisible();
    expect(await axeIssues(page)).toEqual([]);
  });

  test('an open issue, an override, Add to Reasoning and a submitted row sit where the prototype puts them', async ({
    page,
    browser,
  }, testInfo) => {
    // Two browsers and four states, so this takes longer than most.
    test.setTimeout(90_000);
    const poc = await browser.newPage({ viewport: { width: 1440, height: 1300 } });
    await poc.goto(POC_CLAIM);
    await poc.waitForLoadState('networkidle');
    const pocToggle = poc.locator('[data-section-toggle=adjudicator]');
    if ((await pocToggle.getAttribute('aria-expanded')) === 'false') await pocToggle.click();
    await poc.locator('[data-rq-head-mode=proceed]').click();
    await poc.getByRole('button', { name: 'Confirm' }).last().click();
    await page.setViewportSize({ width: 1440, height: 1300 });
    const section = await openUnlocked(page);
    await page.evaluate(() => document.fonts.ready);

    const able = issue(section, 'Able To Work');
    const pocAble = poc.locator('[data-decision-card] .issue-card[data-issue=able]');
    await head(able).click();
    await pocAble.locator('[data-issue-toggle]').click();
    // Positions are compared inside the issue, so a difference higher up is not counted twice.
    const near = async (
      name: string,
      [ours, oursIn]: [Locator, Locator],
      [theirs, theirsIn]: [Locator, Locator],
      skip: string[] = [],
    ) => {
      const [s, t] = [await oursIn.boundingBox(), await theirsIn.boundingBox()];
      const [a, b] = [await ours.first().boundingBox(), await theirs.first().boundingBox()];
      if (!a || !b || !s || !t) throw new Error(`${name} not visible.`);
      const diffs = {
        x: a.x - s.x - (b.x - t.x),
        y: a.y - s.y - (b.y - t.y),
        width: a.width - b.width,
        height: a.height - b.height,
      };
      for (const [key, diff] of Object.entries(diffs)) {
        if (skip.includes(key)) continue;
        expect(Math.abs(diff), `${name} ${key}`).toBeLessThanOrEqual(4);
      }
    };
    const inAble = (ours: Locator, theirs: Locator, name: string, skip: string[] = []) =>
      near(name, [ours, able], [theirs, pocAble], skip);

    await inAble(able, pocAble, 'open issue');
    await inAble(head(able), pocAble.locator('[data-issue-toggle]'), 'issue heading');
    await inAble(
      able.getByText(/^Ticked means/).locator('..'),
      pocAble.locator('.ai-accept-help'),
      'hint',
    );
    const cards = able.locator('input[type=checkbox]');
    const pocCards = pocAble.locator('.ai-accept-card');
    await inAble(cards.nth(0).locator('xpath=../..'), pocCards.nth(0), 'Accept Subtype card');
    await inAble(cards.nth(1).locator('xpath=../..'), pocCards.nth(1), 'Accept Decision card');
    await inAble(
      able.getByRole('button', { name: 'Accept Reasoning' }),
      pocAble.locator('[data-reasoning-mode=accept]'),
      'Accept Reasoning',
    );
    await inAble(
      able.getByRole('textbox', { name: 'Determination text for Able To Work' }),
      pocAble.locator('[data-determination-text]'),
      'determination text',
    );
    await inAble(
      able.getByRole('button', { name: /^Submit Able/ }),
      pocAble.locator('[data-issue-submit]'),
      'Submit',
    );
    await testInfo.attach('react-issue', {
      body: await able.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-issue', {
      body: await pocAble.screenshot(),
      contentType: 'image/png',
    });

    // Add to Reasoning.
    await able.getByRole('button', { name: 'Add to Reasoning' }).click();
    await pocAble.locator('[data-reasoning-mode=add]').click();
    await inAble(
      able.getByRole('textbox', { name: 'Additional Reasoning' }),
      pocAble.locator('[data-reasoning-new-text]'),
      'Additional Reasoning',
    );
    await inAble(
      able.getByRole('button', { name: 'Save reasoning' }),
      pocAble.locator('[data-reasoning-save]'),
      'Save reasoning',
    );
    await able.getByRole('button', { name: 'Cancel' }).click();
    await pocAble.locator('[data-reasoning-cancel]').click();

    // The override: Accept Decision unticked, the dropdown in the card.
    await able.getByRole('button', { name: 'Change the decision (AI: Deny)' }).click();
    await pocAble.locator('[data-ai-change=decision]').click();
    await inAble(cards.nth(1).locator('xpath=../..'), pocCards.nth(1), 'override card');
    await inAble(
      able.getByRole('combobox', { name: 'New decision' }),
      pocAble.locator('[data-override-decision]'),
      'New decision',
    );
    await testInfo.attach('react-override', {
      body: await able.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-override', {
      body: await pocAble.screenshot(),
      contentType: 'image/png',
    });

    // Submitted: ticked again, submitted, closed.
    await cards.nth(1).locator('..').click();
    await expect(cards.nth(1)).toBeChecked();
    await pocCards.nth(1).locator('.ai-check').click();
    await expect(pocAble.locator('[data-accept-recommendation]')).toBeChecked();
    await able.getByRole('button', { name: /^Submit Able/ }).click();
    await pocAble.locator('[data-issue-submit]').click();
    await expect(head(able)).toHaveAttribute('aria-expanded', 'false');
    await near(
      'submitted row',
      [able, section],
      [pocAble, poc.locator('[data-decision-card]')],
      ['y'],
    );
    await inAble(
      head(able).getByText('Denied', { exact: true }),
      pocAble.locator('.decision-status'),
      'status',
    );
    await poc.close();
  });
});

test.describe('Complete and the golden path (M10b)', () => {
  const issue = (section: Locator, name: string) => section.getByRole('article', { name });
  const head = (row: Locator) => row.getByRole('button').first();
  const completedCard = (page: Page) =>
    page.locator('article').filter({ hasText: 'Completed today' });

  /** Opens the issue and submits it with the AI's choice. */
  async function submit(section: Locator, name: string) {
    const row = issue(section, name);
    await head(row).click();
    await row.getByRole('button', { name: /^Submit / }).click();
    await expect(head(row)).toHaveAttribute('aria-expanded', 'false');
  }

  async function signIn(page: Page) {
    await page.goto('/login');
    await page.getByLabel('Email address').fill('sarah.johnson@localhost.com');
    await page.getByLabel('Password', { exact: true }).fill('adjudicatordemo');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  }

  test('golden path: sign in, Dashboard, claim, skip, three submits, note, Complete, read-only', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await signIn(page);
    await expect(completedCard(page)).toContainText('Completed today');
    const before = (await completedCard(page).textContent()) ?? '';
    await page.getByRole('link', { name: 'Open Paul Nader claim' }).click();
    await expect(page.getByText('Childcare evidence not collected')).toBeVisible();

    await page.getByRole('button', { name: 'Expand Decision' }).click();
    await page.getByRole('button', { name: 'Skip Questions' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    const section = page.locator('section[aria-labelledby=decision-title]');
    const notices = page.getByRole('status', { name: 'Notifications' });
    const complete = section.getByRole('button', { name: /^Complete/ });

    // Complete too early (N14): nothing saved, the first issue opens.
    await complete.click();
    await expect(notices).toContainText(
      "No decisions yet. Submit each issue's decision before completing.",
    );
    await expect(head(issue(section, 'Able To Work'))).toHaveAttribute('aria-expanded', 'true');
    await head(issue(section, 'Able To Work')).click();

    await submit(section, 'Able To Work');
    await submit(section, 'Available For Work');
    await submit(section, 'Work Refusal');
    await expect(notices).toContainText('All issues are decided.');

    const notes = section.getByRole('textbox', { name: /^Adjudicator Notes/ });
    await notes.fill('Able denied after the hospital stay.');
    await expect(section.getByText('36 / 2000 characters')).toBeVisible();
    await complete.click();
    const confirm = page.getByRole('alertdialog', {
      name: 'Are you sure you want to complete this decision?',
    });
    await expect(confirm).toContainText('1 high-severity flag is still open.');
    await confirm.getByRole('button', { name: 'Confirm' }).click();

    await expect(notices).toContainText(
      'Decision completed — Able: Denied · Available: Cleared · Work Refusal: Cleared. Adjudicator note added to the claim.',
    );
    await expect(complete).toHaveText('Completed');
    await expect(complete).toHaveAttribute('aria-disabled', 'true');
    await expect(section.getByText('0 / 2000 characters • Saved')).toBeVisible();
    await expect(
      page
        .getByRole('list', { name: 'Notes on this claim' })
        .getByText('Able denied after the hospital stay.'),
    ).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'New note' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Resolve: / })).toHaveCount(0);
    expect(await axeIssues(page)).toEqual([]);

    // The Dashboard shows it completed, and Completed today went up.
    await page
      .getByRole('navigation', { name: 'Adjudicator navigation' })
      .getByRole('link', { name: 'Dashboard' })
      .click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(completedCard(page)).not.toHaveText(before);
    await page.getByRole('tab', { name: /^Completed/ }).click();
    await page.getByRole('link', { name: 'Open Paul Nader claim' }).click();

    // Opened again: read-only (N16).
    await expect(page.getByText('Childcare evidence not collected')).toBeVisible();
    await page.getByRole('button', { name: 'Expand Decision' }).click();
    await expect(section.getByRole('button', { name: /^Complete/ })).toHaveText('Completed');
    await expect(head(issue(section, 'Able To Work'))).toContainText('Denied');
    await expect(page.getByRole('textbox', { name: 'New note' })).toHaveCount(0);
  });

  test('a completed Dashboard row opens read-only (N16)', async ({ page }) => {
    await signIn(page);
    await page.getByRole('tab', { name: /^Completed/ }).click();
    await page.getByRole('link', { name: 'Open Nina Patel claim' }).click();
    await expect(page.getByText('Childcare evidence not collected')).toBeVisible();
    await page.getByRole('button', { name: 'Expand Decision' }).click();
    const section = page.locator('section[aria-labelledby=decision-title]');
    const complete = section.getByRole('button', { name: /^Complete/ });
    await expect(complete).toHaveText('Completed');
    await complete.hover();
    // The tip is visual only; screen readers get the same text as the button's description.
    await expect(page.getByText('Decision submitted', { exact: true }).last()).toBeVisible();
    await expect(complete).toHaveAccessibleDescription('Decision submitted');
    await expect(page.getByRole('button', { name: /^Resolve: / })).toHaveCount(0);
    expect(await axeIssues(page)).toEqual([]);
  });

  test('the confirmation and the completed footer sit where the prototype puts them', async ({
    page,
    browser,
  }, testInfo) => {
    test.setTimeout(90_000);
    const poc = await browser.newPage({ viewport: { width: 1440, height: 1300 } });
    await poc.goto(POC_CLAIM);
    await poc.waitForLoadState('networkidle');
    const pocToggle = poc.locator('[data-section-toggle=adjudicator]');
    if ((await pocToggle.getAttribute('aria-expanded')) === 'false') await pocToggle.click();
    await poc.locator('[data-rq-head-mode=proceed]').click();
    await poc.getByRole('button', { name: 'Confirm' }).last().click();
    const pocCard = poc.locator('[data-decision-card]');
    for (const name of ['able', 'available', 'refusal']) {
      const card = pocCard.locator(`.issue-card[data-issue=${name}]`);
      await card.locator('[data-issue-toggle]').click();
      await card.locator('[data-issue-submit]').click();
    }

    await page.setViewportSize({ width: 1440, height: 1300 });
    await openClaim(page);
    await page.getByRole('button', { name: 'Expand Decision' }).click();
    await page.getByRole('button', { name: 'Skip Questions' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    const section = page.locator('section[aria-labelledby=decision-title]');
    for (const name of ['Able To Work', 'Available For Work', 'Work Refusal']) {
      await submit(section, name);
    }
    await page.evaluate(() => document.fonts.ready);

    const near = async (
      name: string,
      [ours, oursIn]: [Locator, Locator],
      [theirs, theirsIn]: [Locator, Locator],
      skip: string[] = [],
    ) => {
      const [s, t] = [await oursIn.boundingBox(), await theirsIn.boundingBox()];
      const [a, b] = [await ours.first().boundingBox(), await theirs.first().boundingBox()];
      if (!a || !b || !s || !t) throw new Error(`${name} not visible.`);
      const diffs = {
        x: a.x - s.x - (b.x - t.x),
        y: a.y - s.y - (b.y - t.y),
        width: a.width - b.width,
        height: a.height - b.height,
      };
      for (const [key, diff] of Object.entries(diffs)) {
        if (skip.includes(key)) continue;
        expect(Math.abs(diff), `${name} ${key}`).toBeLessThanOrEqual(4);
      }
    };
    const notes = section.getByRole('textbox', { name: /^Adjudicator Notes/ });
    const footer = section.locator('[data-decision-footer]');
    const pocFooter = poc.locator('.adjudicator-notes-panel');
    const complete = section.getByRole('button', { name: /^Complete/ });
    const pocComplete = poc.locator('[data-submit-decision-notes]');
    await near('notes panel', [footer, section], [pocFooter, pocCard], ['y']);
    await near('notes box', [notes, footer], [poc.locator('[data-adjudicator-notes]'), pocFooter]);
    await near('Complete', [complete, footer], [pocComplete, pocFooter]);

    // The confirmation, placed against the button.
    await notes.fill('Able denied.');
    await poc.locator('[data-adjudicator-notes]').fill('Able denied.');
    await complete.click();
    await pocComplete.click();
    const confirm = page.getByRole('alertdialog');
    const pocConfirm = poc.locator('[data-confirm-popover]');
    await expect(confirm).toBeVisible();
    await expect(pocConfirm).toBeVisible();
    await testInfo.attach('react-confirm', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-confirm', {
      body: await poc.screenshot(),
      contentType: 'image/png',
    });
    // Our question is the full sentence (as in every confirmation since M9) and adds the
    // High-flag line; the prototype shortens it to "Complete this decision?". So only the gap
    // between the popover and the button, and the popover's side, are compared.
    const gap = async (pop: Locator, button: Locator) => {
      const [p, b] = [await pop.boundingBox(), await button.boundingBox()];
      if (!p || !b) throw new Error('confirmation not visible');
      return { gap: b.y - (p.y + p.height) };
    };
    const [ours, theirs] = [await gap(confirm, complete), await gap(pocConfirm, pocComplete)];
    expect(Math.abs(ours.gap - theirs.gap), 'confirmation gap').toBeLessThanOrEqual(4);
    expect(ours.gap, 'confirmation above the button').toBeGreaterThan(0);
    await confirm.getByRole('button', { name: 'Confirm' }).click();
    await pocConfirm.locator('[data-pop-ok]').click();

    await expect(complete).toHaveText('Completed');
    await near('Completed', [complete, footer], [pocComplete, pocFooter]);
    await near(
      'counter',
      [section.getByText('0 / 2000 characters • Saved'), footer],
      [poc.locator('[data-decision-char-count]'), pocFooter],
    );
    await testInfo.attach('react-completed', {
      body: await footer.screenshot(),
      contentType: 'image/png',
    });
    await testInfo.attach('prototype-completed', {
      body: await pocFooter.screenshot(),
      contentType: 'image/png',
    });
    await poc.close();
  });
});
