import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { setMockScenario, type MockScenario } from '@/mocks';
import { demoAccounts } from '@/mocks/fixtures/provisional/auth';
import { expectNoAxeViolations } from '@/test/axe';
import { renderApp } from '@/test/renderApp';

const adjudicator = demoAccounts.find((account) => account.kind === 'adjudicator');
if (!adjudicator) throw new Error('Demo account missing.');
const PAUL = 'CLM-2024-0520-001234';

afterEach(() => {
  setMockScenario('');
});

/** Signs in on the mock layer and opens a claim file. */
async function openClaim(
  options: { scenario?: MockScenario; claimId?: string; waitForFlags?: boolean } = {},
) {
  const rendered = renderApp('/login');
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Email address'), adjudicator?.email ?? '');
  await user.type(screen.getByLabelText('Password'), adjudicator?.password ?? '');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('heading', { name: 'Adjudicator Workspace' });
  if (options.scenario) setMockScenario(options.scenario);
  await rendered.router.navigate(`/claims/${options.claimId ?? PAUL}`);
  if (options.waitForFlags !== false) await screen.findByText('Childcare evidence not collected');
  return { ...rendered, user };
}

const attention = () => screen.getByRole('region', { name: 'Attention Required' });
const flagRows = () => within(attention()).getAllByRole('listitem');

describe('Claim file — top bar and notice centre (DI-FR-SH-02 … 04)', () => {
  it('shows the claimant, dates, History and the lock message', async () => {
    const { container } = await openClaim();
    expect(document.title).toBe('Claim file | DecisionInsights');
    expect(screen.getByRole('heading', { level: 1, name: 'Paul Nader' })).toBeInTheDocument();
    expect(screen.getByText('Week Ending').nextSibling?.textContent).toMatch(
      /^\d{2}\/\d{2}\/\d{4}$/,
    );
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute(
      'href',
      '/dashboard',
    );
    const notices = screen.getByRole('status', { name: 'Notifications' });
    expect(notices).toHaveTextContent(
      'Adjudication process locked — review reflection questions to proceed.',
    );
    // The Dashboard link stays current: a claim belongs to its section.
    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'true');
    await expectNoAxeViolations(container);
  });

  it('shows the full notice on keyboard focus and closes it with ✕', async () => {
    const { user } = await openClaim();
    const notices = screen.getByRole('status', { name: 'Notifications' });
    const notice = notices.firstElementChild as HTMLElement;
    notice.focus();
    await waitFor(() => {
      expect(notice.querySelectorAll('span[aria-hidden="true"]').length).toBeGreaterThan(1);
    });
    await user.keyboard('{Escape}');
    await user.click(within(notices).getByRole('button', { name: 'Dismiss notification' }));
    expect(notices).toBeEmptyDOMElement();
  });

  it('shows "Response Not Received" while the questions are out, and the reply time after', async () => {
    await openClaim({ scenario: 'reflection-sent' });
    expect(await screen.findByText(/Response Not Received/)).toBeInTheDocument();
    expect(screen.getByText('Awaiting Response')).toBeInTheDocument();
  });

  it('shows the last action with its date and time once unlocked', async () => {
    await openClaim({ scenario: 'reflection-received' });
    expect(
      await screen.findByText(
        /^Reflection question response received · \d{2}\/\d{2}\/\d{4}, \d{2}:\d{2} [AP]M$/,
      ),
    ).toBeInTheDocument();
    expect(screen.getByText('Response Received')).toBeInTheDocument();
  });

  it('History opens the "later step" note and highlights the button', async () => {
    const { user } = await openClaim();
    const history = screen.getByRole('button', { name: 'History' });
    await user.click(history);
    const drawer = await screen.findByRole('dialog', { name: 'Claimant History' });
    expect(drawer).toHaveTextContent('This part is built in a later step (milestone M8).');
    expect(history).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(history).toHaveAttribute('aria-expanded', 'false');
    });
    expect(history).toHaveFocus();
  });
});

describe('Overview (DI-FR-OV-01 … 05)', () => {
  it('shows the Claim Insights values', async () => {
    await openClaim();
    const insights = screen.getByRole('region', { name: 'Claim Insights' });
    expect(within(insights).getByText('Hospitalization + childcare')).toBeInTheDocument();
    expect(
      within(insights).getByRole('img', { name: 'Conversation quality: 4 out of 5, Good' }),
    ).toBeInTheDocument();
    expect(
      within(insights).getByRole('img', { name: 'Document quality: 3 out of 5, Fair' }),
    ).toBeInTheDocument();
    expect(insights).toHaveTextContent('18 critical facts · 2 unresolved');
    expect(insights).toHaveTextContent('0 issues resolved of 3');
    expect(insights).toHaveTextContent('6 of 7 received · 1 missing');
    expect(within(insights).getByText('Open')).toBeInTheDocument();
    const meter = within(insights).getByRole('meter', {
      name: 'Adjudication Readiness: 76%. Hover or focus for how it is calculated',
    });
    expect(meter).toHaveAttribute('aria-valuenow', '76');
  });

  it('opens the readiness breakdown on focus and closes it with Escape', async () => {
    const { user } = await openClaim();
    const meter = screen.getByRole('meter');
    meter.focus();
    const breakdown = await screen.findByRole('tooltip');
    expect(breakdown).toHaveTextContent('How Adjudication Readiness is calculated');
    const rows = within(breakdown).getAllByRole('row').slice(1);
    expect(rows.map((row) => row.textContent)).toEqual([
      'Able5/72/3None79%',
      'Available2/41/21/167%',
      'Work Refusal3/42/31/181%',
    ]);
    expect(meter).toHaveAttribute('aria-describedby', breakdown.id);
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
    expect(meter).toHaveFocus();
  });

  it('opens a tab, returns with ✕, and collapses / expands to the summary', async () => {
    const { user } = await openClaim();
    await user.click(screen.getByRole('tab', { name: /Documents/ }));
    const panel = screen.getByRole('tabpanel', { name: /Documents/ });
    expect(await within(panel).findByText('Hospital Discharge Summary.pdf')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Claim Insights' })).not.toBeInTheDocument();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Conclusion' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Close and go back to the overview' }));
    expect(screen.getByRole('region', { name: 'Claim Insights' })).toBeInTheDocument();

    const collapse = screen.getByRole('button', { name: 'Collapse Overview' });
    await user.click(collapse);
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Claim Insights' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Expand Overview' }));
    expect(screen.getByRole('region', { name: 'Claim Insights' })).toBeInTheDocument();
  });
});

describe('Attention Required (DI-FR-OV-06 … 10)', () => {
  it('lists the flags High → Medium → Low with the open count', async () => {
    await openClaim();
    expect(flagRows().map((row) => within(row).getAllByRole('button')[0]?.textContent)).toEqual([
      'Childcare evidence not collected',
      'Date discrepancy',
      'Availability not verified',
      'Unsigned employer response',
    ]);
    expect(
      within(attention()).getByTitle('4 open · 0 resolved · 0 no resolution needed'),
    ).toHaveTextContent('4');
  });

  it('expands a flag to show its description', async () => {
    const { user } = await openClaim();
    const title = screen.getByRole('button', { name: 'Date discrepancy' });
    await user.click(title);
    expect(title).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(/Hospital Discharge Summary lists admission on 08\/04/),
    ).toBeInTheDocument();
  });

  it('resolves a flag with a note (Ctrl+Enter) and moves it to the bottom', async () => {
    const { user, container } = await openClaim();
    const resolve = screen.getByRole('button', {
      name: 'Resolve: Childcare evidence not collected',
    });
    await user.click(resolve);
    const pop = await screen.findByRole('dialog', { name: 'Childcare evidence not collected' });
    expect(resolve).toHaveTextContent('Resolving…');
    const note = within(pop).getByRole('textbox', { name: /Resolution Note/ });
    await waitFor(() => {
      expect(note).toHaveFocus();
    });
    await expectNoAxeViolations(container.ownerDocument.body);
    await user.type(note, 'Childcare letter requested.');
    expect(pop).toHaveTextContent('27 / 200');
    await user.keyboard('{Control>}{Enter}{/Control}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    const last = flagRows().at(-1);
    if (!last) throw new Error('No flags.');
    expect(last).toHaveTextContent('Childcare evidence not collected');
    expect(
      within(last).getByRole('button', { name: 'Resolved: Childcare evidence not collected' }),
    ).toBeDisabled();
    expect(
      within(attention()).getByTitle('3 open · 1 resolved · 0 no resolution needed'),
    ).toBeInTheDocument();
    await user.click(
      within(last).getByRole('button', { name: 'Childcare evidence not collected' }),
    );
    expect(last).toHaveTextContent('Childcare letter requested.');
    expect(within(last).getByRole('img', { name: 'Resolved by Sarah Johnson' })).toHaveTextContent(
      'SJ',
    );
  });

  it('marks a flag as no resolution needed (the note is disabled)', async () => {
    const { user } = await openClaim();
    await user.click(screen.getByRole('button', { name: 'Resolve: Date discrepancy' }));
    const pop = await screen.findByRole('dialog', { name: 'Date discrepancy' });
    await user.click(within(pop).getByRole('checkbox', { name: 'No resolution needed' }));
    expect(within(pop).getByRole('textbox')).toBeDisabled();
    await user.click(within(pop).getByRole('button', { name: 'Mark no resolution needed' }));
    expect(
      await screen.findByRole('button', { name: 'No action needed: Date discrepancy' }),
    ).toHaveTextContent('No action needed');
  });

  it('asks before cancelling when something was typed; cancels at once otherwise', async () => {
    const { user } = await openClaim();
    await user.click(screen.getByRole('button', { name: 'Resolve: Availability not verified' }));
    let pop = await screen.findByRole('dialog', { name: 'Availability not verified' });
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Resolve: Availability not verified' }));
    pop = await screen.findByRole('dialog', { name: 'Availability not verified' });
    await user.type(within(pop).getByRole('textbox'), 'draft');
    await user.click(within(pop).getByRole('button', { name: 'Cancel' }));
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Are you sure you want to cancel? Everything you entered will be cleared.',
    });
    expect(confirm).toHaveTextContent("This can't be undone");
    await user.click(within(confirm).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole('button', { name: 'Resolve: Availability not verified' }),
    ).toHaveTextContent('Resolve');
  });

  it('undoes a resolve the server refuses and says so', async () => {
    const { user } = await openClaim({ scenario: 'flag-resolve-fails' });
    await user.click(screen.getByRole('button', { name: 'Resolve: Unsigned employer response' }));
    const pop = await screen.findByRole('dialog', { name: 'Unsigned employer response' });
    await user.click(within(pop).getByRole('button', { name: 'Resolve' }));
    expect(
      await screen.findByText("We couldn't save this flag. Please try again."),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Resolve: Unsigned employer response' }),
    ).toBeEnabled();
  });
});

describe('Claim file — failures', () => {
  it('shows an error panel with Retry when the claim cannot load', async () => {
    await openClaim({ scenario: 'claim-error', waitForFlags: false });
    const alerts = await screen.findAllByRole('alert', {}, { timeout: 5000 });
    expect(alerts[0]).toHaveTextContent('Something went wrong on our side. Please try again.');
    expect(screen.getAllByRole('button', { name: 'Retry' }).length).toBeGreaterThan(0);
  }, 15_000);

  it('shows not found for a claim that does not exist', async () => {
    await openClaim({ claimId: 'CLM-unknown', waitForFlags: false });
    expect(
      await screen.findByText("We couldn't find what you were looking for."),
    ).toBeInTheDocument();
  });
});

describe('Overview tabs (DI-FR-OV-11 … 14)', () => {
  it('shows the conversation with the fact lines open by default', async () => {
    const { user } = await openClaim();
    await user.click(screen.getByRole('tab', { name: 'Conversation' }));
    const panel = screen.getByRole('tabpanel', { name: 'Conversation' });
    expect(await within(panel).findByText('17 facts from 12 answers')).toBeInTheDocument();
    const turns = within(panel).getByRole('list', { name: 'Conversation' });
    expect(turns.children).toHaveLength(24);
    const toggles = within(panel).getAllByRole('button', { name: /facts? found$/ });
    expect(toggles).toHaveLength(12);
    expect(toggles.every((toggle) => toggle.getAttribute('aria-expanded') === 'true')).toBe(true);
    expect(within(panel).getByText('hospitalized Monday and Tuesday').tagName).toBe('MARK');
    expect(within(panel).getByText('Not provided')).toHaveTextContent('Not providedGap');
    expect(within(panel).getByText('No document uploaded')).toBeInTheDocument();
    // The "Conversation" source is implied under an answer and not shown.
    expect(within(panel).queryByText('Conversation only')).not.toBeInTheDocument();
    await expectNoAxeViolations(panel);

    const first = toggles[0];
    if (!first) throw new Error('No answers.');
    await user.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(within(panel).getByRole('button', { name: 'Expand all' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await user.click(within(panel).getByRole('button', { name: 'Expand all' }));
    expect(first).toHaveAttribute('aria-expanded', 'true');
    await user.click(within(panel).getByRole('button', { name: 'Collapse all' }));
    expect(
      within(panel)
        .getAllByRole('button', { name: /facts? found$/ })
        .every((toggle) => toggle.getAttribute('aria-expanded') === 'false'),
    ).toBe(true);
  });

  it('filters the facts by issue and dims the other answers', async () => {
    const { user } = await openClaim();
    await user.click(screen.getByRole('tab', { name: 'Conversation' }));
    const panel = screen.getByRole('tabpanel', { name: 'Conversation' });
    const chip = await within(panel).findByRole('button', { name: 'Available For Work 4' });
    await user.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    // The first answer keeps only its Available For Work fact.
    const firstFacts = within(panel).getAllByRole('list')[1];
    if (!firstFacts) throw new Error('No facts.');
    expect(within(firstFacts).getAllByRole('listitem')).toHaveLength(1);
    expect(firstFacts).toHaveTextContent('Available after discharge');
    // An answer with only Work Refusal facts is dimmed.
    const refusal = within(panel)
      .getByText(/completed both required job contacts/)
      .closest('li');
    expect(refusal).toHaveClass('opacity-40');
    await user.click(chip);
    expect(within(panel).getByRole('button', { name: 'All 17' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('shows an error with Retry when the conversation cannot load', async () => {
    const { user } = await openClaim({ scenario: 'conversation-error' });
    await user.click(screen.getByRole('tab', { name: 'Conversation' }));
    const alert = await screen.findByRole('alert', {}, { timeout: 5000 });
    expect(alert).toHaveTextContent('Something went wrong on our side. Please try again.');
    setMockScenario('');
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('17 facts from 12 answers')).toBeInTheDocument();
  }, 15_000);

  it('lists the documents; View opens the later-step note', async () => {
    const { user } = await openClaim();
    const tab = await screen.findByRole('tab', { name: 'Documents 6' });
    await user.click(tab);
    const list = await screen.findByRole('list', { name: 'Documents' });
    const cards = within(list).getAllByRole('listitem');
    expect(cards).toHaveLength(6);
    expect(cards[0]).toHaveTextContent(
      /Hospital Discharge Summary\.pdf\d{2}\/\d{2}\/\d{4} · 1\.8 MB/,
    );
    expect(cards[2]).toHaveTextContent('Transcript');
    await expectNoAxeViolations(list);
    await user.click(within(list).getByRole('button', { name: "View Doctor's Note.pdf" }));
    const note = await screen.findByRole('dialog', { name: 'Document viewer' });
    expect(note).toHaveTextContent('This part is built in a later step (milestone M8).');
  });

  it('shows the conclusion', async () => {
    const { user } = await openClaim();
    await user.click(screen.getByRole('tab', { name: 'Conclusion' }));
    const panel = screen.getByRole('tabpanel', { name: 'Conclusion' });
    expect(within(panel).getByRole('heading', { name: 'Overall Conclusion' })).toBeInTheDocument();
    expect(panel).toHaveTextContent(/^Overall ConclusionBased on the collected facts/);
    const summary = within(panel).getByRole('heading', { name: 'Review Claim Summary' });
    expect(summary.parentElement?.querySelectorAll('p')).toHaveLength(2);
  });
});
