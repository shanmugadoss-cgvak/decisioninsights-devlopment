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
  }, 15_000);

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

  it('History opens Claimant History (M8b) and highlights the button', async () => {
    const { user } = await openClaim();
    const history = screen.getByRole('button', { name: 'History' });
    await user.click(history);
    const drawer = await screen.findByRole('dialog', { name: 'Claimant History' });
    expect(await within(drawer).findByText('Search & Filter')).toBeInTheDocument();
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

  it('lists the documents; View opens the document viewer', async () => {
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
    const viewer = await screen.findByRole('dialog', { name: "Doctor's Note.pdf" });
    expect(viewer).toHaveTextContent(/PDF · 640 KB · Received \d{2}\/\d{2}\/\d{4}/);
    expect(viewer).not.toHaveTextContent('built in a later step');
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

const issueCard = (name: string) => screen.getByRole('article', { name });
/** Opens one issue with Show More and returns its card. */
async function openIssue(user: ReturnType<typeof userEvent.setup>, name: string) {
  const card = issueCard(name);
  await user.click(within(card).getByRole('button', { name: /Show More$/ }));
  return card;
}
const panelOf = (card: HTMLElement) => within(card).getByRole('tabpanel');

describe('Eligibility Recommendation — rows (DI-FR-EL-01 … 06)', () => {
  it('lists the three issues closed, with the claimant answer and the AI recommendation', async () => {
    await openClaim();
    const section = screen.getByRole('region', { name: 'Eligibility Recommendation' });
    expect(section).toHaveTextContent('Review per-issue evidence before determination');
    const cards = within(section).getAllByRole('article');
    expect(cards.map((card) => card.getAttribute('aria-label'))).toEqual([
      'Able To Work',
      'Available For Work',
      'Work Refusal',
    ]);
    const rows = cards.map((card) => within(card).getAllByRole('button')[0]);
    expect(rows.map((row) => row?.textContent)).toEqual([
      'AbleClaimant AnswerYesAI RecommendationAIDenyIllness or Injury98%Show More',
      'AvailableClaimant AnswerYesAI RecommendationAINo issue94%Show More',
      'Work RefusalClaimant AnswerNoAI RecommendationAINo issue88%Show More',
    ]);
    expect(rows.every((row) => row?.getAttribute('aria-expanded') === 'false')).toBe(true);
    expect(rows[0]).toHaveAccessibleDescription(
      'Able To Work. Claimant answer: Yes. AI recommendation: Deny · Sub type: Illness or Injury · AI confidence: 98%',
    );
    expect(rows[2]).toHaveAccessibleDescription(
      'Work Refusal. Claimant answer: No. AI recommendation: No issue found · AI confidence: 88%',
    );
    // Work Refusal "No" is red (the prototype's green is a sample-data defect).
    const refusal = cards[2];
    if (!refusal) throw new Error('Work Refusal missing.');
    expect(within(refusal).getByText('No')).toHaveClass('text-cf-red-800');
    expect(within(section).queryByRole('tablist')).not.toBeInTheDocument();
    await expectNoAxeViolations(section);
  });

  it('shows the AI details on hover and hides them with Esc', async () => {
    const { user } = await openClaim();
    const details = 'AI recommendation: Deny · Sub type: Illness or Injury · AI confidence: 98%';
    await user.hover(within(issueCard('Able To Work')).getByText('Illness or Injury'));
    expect(await screen.findByText(details)).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByText(details)).not.toBeInTheDocument();
    });
    await user.hover(within(issueCard('Able To Work')).getByText('Able'));
    expect(
      await screen.findByText('Able To Work', {
        selector: '[data-radix-popper-content-wrapper] *',
      }),
    ).toBeInTheDocument();
  });

  it('opens and closes an issue with Show More / Show Less', async () => {
    const { user } = await openClaim();
    const card = await openIssue(user, 'Able To Work');
    const row = within(card).getByRole('button', { name: /Show Less$/ });
    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(within(card).getByRole('tablist', { name: 'Able To Work details' })).toBeInTheDocument();
    expect(within(card).getByRole('tab', { name: 'Facts' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await user.click(row);
    expect(row).toHaveAttribute('aria-expanded', 'false');
    expect(within(card).queryByRole('tablist')).not.toBeInTheDocument();
  });
});

describe('Eligibility Recommendation — issue tabs (DI-FR-EL-07 … 12)', () => {
  it('moves between tabs with the arrow keys and remembers the tab per issue', async () => {
    const { user } = await openClaim();
    const card = await openIssue(user, 'Able To Work');
    const facts = within(card).getByRole('tab', { name: 'Facts' });
    facts.focus();
    await user.keyboard('{ArrowRight}');
    const conversation = within(card).getByRole('tab', { name: 'Conversation' });
    expect(conversation).toHaveAttribute('aria-selected', 'true');
    expect(conversation).toHaveFocus();
    await user.keyboard('{End}');
    expect(within(card).getByRole('tab', { name: 'Notes' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(within(card).getByRole('tab', { name: 'Facts' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(within(card).getByRole('tab', { name: 'Conclusion' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(panelOf(card)).toHaveAccessibleName('Conclusion');
    // The panel can take focus, so the keyboard can scroll it.
    expect(panelOf(card)).toHaveAttribute('tabindex', '0');
    // Closing and opening the issue keeps its tab; another issue starts on Facts.
    await user.click(within(card).getByRole('button', { name: /Show Less$/ }));
    await user.click(within(card).getByRole('button', { name: /Show More$/ }));
    expect(within(card).getByRole('tab', { name: 'Conclusion' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const available = await openIssue(user, 'Available For Work');
    expect(within(available).getByRole('tab', { name: 'Facts' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('shows the facts table with "-" for a missing value', async () => {
    const { user } = await openClaim();
    const card = await openIssue(user, 'Able To Work');
    const table = within(card).getByRole('table', { name: 'Able To Work facts' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['ClaimInsights question', 'Claimant Answer', 'Remark', 'Evidence', 'Confidence']);
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(6);
    const missing = rows.find((row) => row.textContent.includes('NOT_PROVIDED'));
    if (!missing) throw new Error('No missing fact.');
    expect(missing.querySelectorAll('td')[1]).toHaveTextContent(/^-$/);
    expect(within(missing).getByText('50%')).toHaveClass('text-cf-red-800');
    await expectNoAxeViolations(card);
  });

  it("shows only the issue's answers in Conversation", async () => {
    const { user } = await openClaim();
    const able = await openIssue(user, 'Able To Work');
    await user.click(within(able).getByRole('tab', { name: 'Conversation' }));
    expect(await within(able).findByText('6 facts from 4 answers')).toBeInTheDocument();
    // No issue chips inside an issue.
    expect(within(able).queryByRole('button', { name: /^All \d+$/ })).not.toBeInTheDocument();
    const available = await openIssue(user, 'Available For Work');
    await user.click(within(available).getByRole('tab', { name: 'Conversation' }));
    expect(await within(available).findByText('3 facts from 3 answers')).toBeInTheDocument();
  });

  it("lists the issue's documents once", async () => {
    const { user } = await openClaim();
    const card = await openIssue(user, 'Able To Work');
    await user.click(within(card).getByRole('tab', { name: 'Documents' }));
    const list = await within(card).findByRole('list', { name: 'Documents' });
    const names = within(list)
      .getAllByRole('listitem')
      .map((item) => item.textContent);
    expect(names).toHaveLength(2);
    expect(names[0]).toMatch(/^Hospital Discharge Summary\.pdf/);
    expect(names[1]).toMatch(/^Doctor's Note\.pdf/);
  });

  it('shows the issue analysis in Analysis (M7)', async () => {
    const { user } = await openClaim();
    const card = await openIssue(user, 'Available For Work');
    await user.click(within(card).getByRole('tab', { name: 'Analysis' }));
    expect(await within(panelOf(card)).findByText('2/5')).toBeInTheDocument();
    expect(panelOf(card)).not.toHaveTextContent('built in a later step');
  });

  it('shows the conclusion, with the sub type only when there is one', async () => {
    const { user } = await openClaim();
    const able = await openIssue(user, 'Able To Work');
    await user.click(within(able).getByRole('tab', { name: 'Conclusion' }));
    const panel = panelOf(able);
    expect(panel).toHaveTextContent(/^SubtypeIllness or InjurySummaryNo disqualifying condition/);
    expect(within(panel).getByRole('heading', { name: 'Reason' })).toBeInTheDocument();
    const findings = within(panel).getAllByRole('listitem');
    expect(findings).toHaveLength(4);
    expect(findings[0]).toHaveTextContent(
      'Hospitalized for 2 days (08/03–08/04) — confirmed via Hospital Discharge Summary',
    );
    const available = await openIssue(user, 'Available For Work');
    await user.click(within(available).getByRole('tab', { name: 'Conclusion' }));
    expect(panelOf(available)).toHaveTextContent(/^SummaryAvailability requirement met/);
  });

  it('saves a note for the issue, newest first; ✕ returns to Facts', async () => {
    const { user } = await openClaim();
    const card = await openIssue(user, 'Able To Work');
    await user.click(within(card).getByRole('tab', { name: 'Notes' }));
    const panel = panelOf(card);
    expect(panel).toHaveTextContent(
      'No notes for this issueNotes added per issue will appear here. Use Adjudicator Decision to add global notes.',
    );
    const input = within(panel).getByRole('textbox', { name: 'Note for Able To Work' });
    expect(input).toHaveAttribute('placeholder', 'Add a note for Able To Work...');
    expect(input).toHaveAttribute('maxlength', '500');
    // An empty note isn't sent.
    await user.type(input, '   ');
    await user.click(within(panel).getByRole('button', { name: 'Save Note' }));
    expect(input).toHaveFocus();
    expect(within(panel).queryByRole('list')).not.toBeInTheDocument();

    await user.clear(input);
    await user.type(input, 'Checked the discharge date');
    await user.click(within(panel).getByRole('button', { name: 'Save Note' }));
    await user.type(input, 'Asked for the clearance letter');
    await user.click(within(panel).getByRole('button', { name: 'Save Note' }));
    const list = await within(panel).findByRole('list', { name: 'Notes for Able To Work' });
    await waitFor(() => {
      expect(
        within(list)
          .getAllByRole('listitem')
          .map((item) => item.lastChild?.textContent),
      ).toEqual(['Asked for the clearance letter', 'Checked the discharge date']);
    });
    expect(input).toHaveValue('');
    expect(list).toHaveTextContent(adjudicator.user.name);
    await expectNoAxeViolations(card);

    // Notes belong to their issue.
    const available = await openIssue(user, 'Available For Work');
    await user.click(within(available).getByRole('tab', { name: 'Notes' }));
    expect(panelOf(available)).toHaveTextContent('Availability notes will appear here.');

    await user.click(within(card).getByRole('button', { name: 'Close notes and return to Facts' }));
    const facts = within(card).getByRole('tab', { name: 'Facts' });
    expect(facts).toHaveAttribute('aria-selected', 'true');
    expect(facts).toHaveFocus();
  });

  it('takes the note back and says so when it cannot be saved', async () => {
    const { user } = await openClaim({ scenario: 'note-save-fails' });
    const card = await openIssue(user, 'Work Refusal');
    await user.click(within(card).getByRole('tab', { name: 'Notes' }));
    const panel = panelOf(card);
    await user.type(within(panel).getByRole('textbox'), 'Employer called back');
    await user.click(within(panel).getByRole('button', { name: 'Save Note' }));
    expect(
      await screen.findByText("We couldn't save this note. Please try again."),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(panel).toHaveTextContent('Refusal-related notes will appear here.');
    });
  });
});

/** The first match (a link can appear in both Analysis tables). */
function firstOf(items: HTMLElement[]): HTMLElement {
  const item = items[0];
  if (!item) throw new Error('No match.');
  return item;
}

/** Opens Able and its Analysis tab; returns the card and the briefing panel. */
async function openAnalysis(user: ReturnType<typeof userEvent.setup>, name = 'Able To Work') {
  const card = await openIssue(user, name);
  await user.click(within(card).getByRole('tab', { name: 'Analysis' }));
  const panel = panelOf(card);
  await within(panel).findByRole('table', { name: `${name} facts with evidence` });
  return { card, panel };
}

// Four drawer journeys with axe: close to the 5 s default on a busy machine.
describe('Analysis tab (DI-FR-AN-01 … 07)', { timeout: 15_000 }, () => {
  it('shows the summary chips, the facts and the findings', async () => {
    const { user } = await openClaim();
    const { card, panel } = await openAnalysis(user);
    expect(panel).toHaveTextContent('AI confidence 98%');
    expect(panel).toHaveTextContent('4/7 facts established');
    expect(panel).toHaveTextContent('4 findings · 3 policies cited');
    const facts = within(panel).getByRole('table', { name: 'Able To Work facts with evidence' });
    expect(
      within(facts)
        .getAllByRole('columnheader')
        .map((cell) => cell.textContent),
    ).toEqual(['ID', 'Fact', 'Finding', 'Status', 'Evidence', 'Policy', 'Confidence']);
    const rows = within(facts).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(7);
    // Status by text, with the note for a disputed fact.
    expect(rows[2]).toHaveTextContent(
      'A3Dates unable to workHospitalized 08/03–08/04 (2 days) Claimant also said "entire week"DisputedDischargeConversationPOL-AB-00272%',
    );
    expect(rows[5]).toHaveTextContent('MissingNone');
    const findings = within(panel).getByRole('table', { name: 'Able To Work findings' });
    expect(within(findings).getAllByRole('row').slice(1)).toHaveLength(4);
    expect(
      within(findings).getByRole('button', { name: 'Full trace: finding 4' }),
    ).toBeInTheDocument();
    expect(within(panel).getByRole('region', { name: 'Facts' })).toHaveTextContent(/^Facts7/);
    await expectNoAxeViolations(card);
  });

  it('opens the fact, the policy, a document and a quote in the drawer', async () => {
    const { user } = await openClaim();
    const { panel } = await openAnalysis(user);

    // A3 is linked from both tables; the Facts table comes first.
    const factLink = firstOf(within(panel).getAllByRole('button', { name: 'A3: open the fact' }));
    await user.click(factLink);
    let drawer = await screen.findByRole('dialog', { name: 'Fact A3' });
    expect(drawer).toHaveTextContent('Dates unable to work');
    expect(within(drawer).getByRole('heading', { name: 'Claimant said' })).toBeInTheDocument();
    expect(within(drawer).getAllByText('Paul Nader', { exact: false })).toHaveLength(2);
    expect(within(drawer).getAllByText('· earlier than the 08/03 injury')).toHaveLength(2);
    expect(within(drawer).getByText('hospitalized Monday and Tuesday').tagName).toBe('MARK');
    await expectNoAxeViolations(drawer);
    await user.click(within(drawer).getByRole('button', { name: 'Close' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(factLink).toHaveFocus();

    await user.click(
      firstOf(within(panel).getAllByRole('button', { name: 'POL-AB-002: open the policy clause' })),
    );
    drawer = await screen.findByRole('dialog', { name: 'POL-AB-002' });
    expect(drawer).toHaveTextContent('Illness or Injury — Partial Week');
    expect(drawer).toHaveTextContent('Highlighted text is the clause the AI relied on.');
    expect(within(drawer).getByText('including release to light or restricted duty').tagName).toBe(
      'MARK',
    );
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await user.click(
      firstOf(within(panel).getAllByRole('button', { name: 'Discharge: open the source text' })),
    );
    drawer = await screen.findByRole('dialog', { name: 'Evidence E-001' });
    expect(drawer).toHaveTextContent('Facts this evidence touches');
    expect(drawer).toHaveTextContent('A5 Medical work restrictions partly supports');
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    await user.click(
      firstOf(within(panel).getAllByRole('button', { name: 'Conversation: open the source text' })),
    );
    drawer = await screen.findByRole('dialog', { name: 'Conversation M-0044' });
    expect(drawer).toHaveTextContent('Verbatim claimant statement');
    expect(drawer).toHaveTextContent(
      'Supports factsA1 What made claimant unable to workA2 Date incapacity began',
    );
  });

  it('traces a finding: related facts, a jump that selects a step, and Esc', async () => {
    const { user } = await openClaim();
    const { panel } = await openAnalysis(user);
    const fullTrace = within(panel).getByRole('button', { name: 'Full trace: finding 1' });
    await user.click(fullTrace);
    const drawer = await screen.findByRole('dialog', { name: 'Finding 1' });
    expect(drawer).toHaveTextContent('Claimant was able to work for most of the claim week');
    expect(within(drawer).getByText('AI Reasoning').parentElement).toHaveTextContent(
      /Hospitalization covered only 08\/03–08\/04/,
    );
    const tabs = within(drawer).getByRole('tablist', { name: 'Related facts' });
    expect(
      within(tabs)
        .getAllByRole('tab')
        .map((tab) => tab.textContent),
    ).toEqual(['A3', 'A4', 'A7']);
    // The lead fact opens first.
    const a4 = within(tabs).getByRole('tab', { name: 'A4' });
    expect(a4).toHaveAttribute('aria-selected', 'true');
    a4.focus();
    await user.keyboard('{ArrowRight}');
    expect(within(tabs).getByRole('tab', { name: 'A7' })).toHaveFocus();
    expect(within(drawer).getByRole('tabpanel')).toHaveTextContent('Work Search Record');

    // A chip jumps to its step and keeps it selected; it switches to a fact that has the step.
    const doctor = within(drawer).getByRole('button', {
      name: "Doctor's Note: Show in the trace path",
    });
    await user.click(doctor);
    expect(doctor).toHaveAttribute('aria-pressed', 'true');
    expect(within(tabs).getByRole('tab', { name: 'A3' })).toHaveAttribute('aria-selected', 'true');
    expect(within(drawer).getByRole('status')).toHaveTextContent(
      'Selected in the trace path: Evidence E-002',
    );
    const clear = within(drawer).getByRole('button', { name: 'Selected: Clear highlight' });
    expect(document.activeElement).toContainElement(clear);
    expect(drawer.querySelectorAll('[data-dimmed]')).toHaveLength(5);
    await expectNoAxeViolations(drawer);

    // The chip again clears; Esc clears first, then closes.
    await user.click(doctor);
    expect(doctor).toHaveAttribute('aria-pressed', 'false');
    await user.click(
      within(drawer).getByRole('button', {
        name: 'View policy in context: Show in the trace path',
      }),
    );
    expect(
      within(drawer).getByRole('button', { name: 'POL-AB-001: Show in the trace path' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Finding 1' })).toBeInTheDocument();
    expect(within(drawer).queryByRole('button', { name: 'Selected: Clear highlight' })).toBeNull();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(fullTrace).toHaveFocus();
  });

  it('shows an error with Retry when the analysis cannot load', async () => {
    const { user } = await openClaim({ scenario: 'analysis-error' });
    const card = await openIssue(user, 'Work Refusal');
    await user.click(within(card).getByRole('tab', { name: 'Analysis' }));
    const alert = await within(card).findByRole('alert', {}, { timeout: 5000 });
    expect(alert).toHaveTextContent('Something went wrong on our side. Please try again.');
    setMockScenario('');
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(
      await within(card).findByRole('table', { name: 'Work Refusal facts with evidence' }),
    ).toBeInTheDocument();
  }, 15_000);
});

const rail = () => screen.getByRole('complementary', { name: 'Claim details' });
const widget = (name: RegExp) => within(rail()).getByRole('region', { name });

describe('Right rail (DI-FR-RL-01 … 03, -10)', () => {
  it('shows the four widgets; each collapses to its header', async () => {
    const { user } = await openClaim();
    await within(rail()).findByText('Childcare evidence');
    expect(
      within(rail())
        .getAllByRole('region')
        .map((region) => region.querySelector('h3')?.firstChild?.textContent),
    ).toEqual([
      'Relevant Timeline',
      'Document List / Evidence Gap',
      'Reflection Questions',
      'Notes',
    ]);
    for (const name of ['timeline', 'document list', 'reflection questions', 'notes']) {
      const collapse = within(rail()).getByRole('button', { name: `Collapse ${name}` });
      expect(collapse).toHaveAttribute('aria-expanded', 'true');
      await user.click(collapse);
      const expand = within(rail()).getByRole('button', { name: `Expand ${name}` });
      expect(expand).toHaveAttribute('aria-expanded', 'false');
      expect(document.getElementById(expand.getAttribute('aria-controls') ?? '')).not.toBeVisible();
      await user.click(expand);
    }
    await expectNoAxeViolations(rail());
  });

  it('lists the timeline events with where each was collected; View more shows them in full', async () => {
    const { user } = await openClaim();
    const timeline = widget(/^Relevant Timeline/);
    const events = await within(timeline).findAllByRole('listitem');
    expect(events).toHaveLength(8);
    expect(events[2]).toHaveTextContent(
      '08/04/2026 - 08/05/2026Hospitalized for 2 days — ER admission, right wrist fracture',
    );
    const info = within(firstOf(events)).getByRole('button', {
      name: 'Collected: 08/09/2026 10:05 AM · Employer Separation Notice',
    });
    info.focus();
    expect(
      await screen.findByText('Collected: 08/09/2026 10:05 AM · Employer Separation Notice', {
        selector: '[data-radix-popper-content-wrapper] *',
      }),
    ).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(
        screen.queryByText('Collected: 08/09/2026 10:05 AM · Employer Separation Notice', {
          selector: '[data-radix-popper-content-wrapper] *',
        }),
      ).not.toBeInTheDocument();
    });
    const more = within(timeline).getByRole('button', { name: 'View more' });
    await user.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(more).toHaveTextContent('View less');
  });

  it('shows the evidence gap with text as well as colour', async () => {
    await openClaim();
    const evidence = widget(/^Document List/);
    expect(evidence).toHaveTextContent('2 of 3 received · 1 gap');
    const rows = within(evidence).getAllByRole('row').slice(1);
    expect(rows.map((row) => row.textContent)).toEqual([
      'Hospital record11Complete',
      'Employer statement11Complete',
      'Childcare evidence10Not received',
    ]);
  });
});

describe('Right rail — Reflection Questions (DI-FR-RL-04 … 07)', () => {
  it('lists the questions to review; Review opens Decision at the step', async () => {
    const { user } = await openClaim();
    const questions = widget(/^Reflection Questions/);
    const items = await within(questions).findAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Was Paul available after discharge?AI Generated',
      'Did Paul refuse suitable work?AI Generated',
    ]);
    await user.click(
      within(questions).getByRole('button', { name: 'Review Reflection Questions' }),
    );
    expect(screen.getByRole('button', { name: 'Collapse Decision' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    // The rail widget is also a region called Reflection Questions; the Decision step card has the id.
    await waitFor(() => {
      expect(document.getElementById('decision-rq-card')).toHaveFocus();
    });
    expect(document.getElementById('decision-rq-card')).toHaveAccessibleName(
      /^Reflection Questions/,
    );
  });

  it('marks sent questions', async () => {
    await openClaim({ scenario: 'reflection-sent' });
    const questions = widget(/^Reflection Questions/);
    await waitFor(() => {
      expect(within(questions).getAllByText('Sent')).toHaveLength(2);
    });
    expect(
      within(questions).getByRole('button', { name: 'Review Reflection Questions' }),
    ).toBeInTheDocument();
  });

  it('opens an answer from the Answered badge; Esc closes it and focus returns', async () => {
    const { user } = await openClaim({ scenario: 'reflection-received' });
    const questions = widget(/^Reflection Questions/);
    const badges = await within(questions).findAllByRole('button', {
      name: 'Answered: view the answer',
    });
    expect(questions).toHaveTextContent('How we proceededSent to claimant');
    expect(
      within(questions).queryByRole('button', { name: 'Review Reflection Questions' }),
    ).not.toBeInTheDocument();
    const badge = firstOf(badges);
    await user.click(badge);
    const answer = await screen.findByRole('dialog', { name: 'Reflection question answer' });
    expect(badge).toHaveAttribute('aria-expanded', 'true');
    expect(answer).toHaveTextContent('Claimant response');
    expect(answer).toHaveTextContent('Was Paul available after discharge?');
    expect(answer).toHaveTextContent(
      'Yes, available after discharge on 08/05 with no restrictions.',
    );
    expect(
      within(answer).getByRole('list', { name: 'Uploaded by the claimant' }),
    ).toHaveTextContent('Discharge clearance note');
    expect(answer).toHaveTextContent('PNPaul NaderClaimant');
    await waitFor(() => {
      expect(answer).toHaveFocus();
    });
    await expectNoAxeViolations(answer);
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Reflection question answer' })).toBeNull();
    });
    expect(badge).toHaveFocus();
  });

  it('shows an answer recorded on a call, and closes with ✕', async () => {
    const { user } = await openClaim({ scenario: 'reflection-handled' });
    const questions = widget(/^Reflection Questions/);
    const badges = await within(questions).findAllByRole('button', {
      name: 'Answered: view the answer',
    });
    expect(questions).toHaveTextContent('How we proceededCalled claimant');
    await user.click(firstOf(badges.slice(1)));
    const answer = await screen.findByRole('dialog', { name: 'Reflection question answer' });
    expect(answer).toHaveTextContent('Answered on call');
    expect(answer).toHaveTextContent('Claimant · recorded by Sarah Johnson');
    expect(within(answer).queryByRole('list')).not.toBeInTheDocument();
    await user.click(within(answer).getByRole('button', { name: 'Close' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Reflection question answer' })).toBeNull();
    });
  });

  it('fades skipped questions and says how the step ended', async () => {
    await openClaim({ scenario: 'reflection-skipped' });
    const questions = widget(/^Reflection Questions/);
    await waitFor(() => {
      expect(questions).toHaveTextContent('How we proceededSkipped questions');
    });
    const items = within(questions).getAllByRole('listitem');
    expect(items.every((item) => item.hasAttribute('data-dimmed'))).toBe(true);
  });
});

describe('Right rail — Notes (DI-FR-RL-08, -09)', () => {
  it('saves a General note with Enter; Shift+Enter adds a line; issue notes show too', async () => {
    const { user } = await openClaim();
    const notes = widget(/^Notes/);
    expect(await within(notes).findByText('No notes available')).toBeInTheDocument();
    const input = within(notes).getByRole('textbox', { name: 'New note' });
    expect(input).toHaveAccessibleDescription('Enter to add · Shift+Enter for a new line');
    expect(input).toHaveAttribute('maxlength', '500');
    const save = within(notes).getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    await user.type(input, '   ');
    expect(save).toBeDisabled();
    await user.clear(input);
    await user.type(input, 'Supervisor review{Shift>}{Enter}{/Shift}not required.');
    expect(input).toHaveValue('Supervisor review\nnot required.');
    await user.keyboard('{Enter}');
    expect(input).toHaveValue('');
    const feed = await within(notes).findByRole('list', { name: 'Notes on this claim' });
    expect(within(feed).getAllByRole('listitem')[0]).toHaveTextContent(
      /^General\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2} [AP]MSJAdded by Sarah JohnsonSupervisor review\s*not required\.$/,
    );

    // A note from an issue's Notes tab shows in the rail with the issue name, newest first.
    const able = await openIssue(user, 'Able To Work');
    await user.click(within(able).getByRole('tab', { name: 'Notes' }));
    await user.type(within(panelOf(able)).getByRole('textbox'), 'Clearance confirmed.');
    await user.click(within(panelOf(able)).getByRole('button', { name: 'Save Note' }));
    await waitFor(() => {
      expect(
        within(feed)
          .getAllByRole('listitem')
          .map((item) => item.firstElementChild?.firstElementChild?.textContent),
      ).toEqual(['Able To Work', 'General']);
    });
    expect(notes.querySelector('h3')).toHaveTextContent('Notes2');
    // The issue tab lists only its own notes.
    expect(within(panelOf(able)).getAllByRole('listitem')).toHaveLength(1);
    await expectNoAxeViolations(notes);
  });

  it('takes a note back and says so when it cannot be saved', async () => {
    const { user } = await openClaim({ scenario: 'note-save-fails' });
    const notes = widget(/^Notes/);
    await user.type(within(notes).getByRole('textbox'), 'Will not save{Enter}');
    expect(
      await screen.findByText("We couldn't save this note. Please try again."),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(notes).toHaveTextContent('No notes available');
    });
  });
});

/** Opens Claimant History from the top bar; returns the drawer and its list of weeks. */
async function openHistory(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'History' }));
  const drawer = await screen.findByRole('dialog', { name: 'Claimant History' });
  const list = await within(drawer).findByRole('list', { name: 'Previous weeks' });
  return { drawer, list };
}
const weeksIn = (list: HTMLElement) =>
  within(list)
    .getAllByRole('listitem')
    .map((row) => /Week Ending (\S+)/.exec(row.textContent)?.[1]);

describe('Claimant History (DI-FR-HI-01 … 15)', () => {
  it('opens on the default view; ✕ and Esc close it and focus returns to History', async () => {
    const { user } = await openClaim();
    const history = screen.getByRole('button', { name: 'History' });
    const { drawer, list } = await openHistory(user);
    expect(history).toHaveAttribute('aria-expanded', 'true');
    expect(drawer).toHaveTextContent('Paul Nader · Search and review previous claims');
    expect(weeksIn(list)).toEqual([
      '08/01/2026',
      '07/25/2026',
      '07/18/2026',
      '07/11/2026',
      '07/04/2026',
    ]);
    expect(within(drawer).getByRole('status')).toHaveTextContent(
      'BYE: December 31, 2026 · newest first',
    );
    expect(within(drawer).getByRole('button', { name: 'Reset filters' })).toBeDisabled();
    expect(within(drawer).getByRole('button', { name: /^Week Ending/ })).toHaveAccessibleName(
      'Week Ending 08/01/2026 +4',
    );
    const row = firstOf(within(list).getAllByRole('listitem').slice(2));
    expect(row).toHaveTextContent('Week Ending 07/18/2026 (BYE: 12/31/2026)');
    expect(row).toHaveTextContent('Available Childcare Deny');
    expect(row).toHaveTextContent('Adjudicator: Priya Raman');
    expect(row).toHaveTextContent('Final decision: Decision Changed');
    expect(row).toHaveTextContent('Date discrepancy');
    expect(row).toHaveTextContent('Conversation quality: 2 / 5 (Poor)');
    expect(
      within(row).getByRole('link', {
        name: 'View week ending 07/18/2026 (opens in a new tab, view only)',
      }),
    ).toHaveAttribute('href', '/claims/CLM-H-20260718/view');
    await expectNoAxeViolations(drawer);

    await user.click(within(drawer).getByRole('button', { name: 'Close claimant history' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Claimant History' })).toBeNull();
    });
    expect(history).toHaveFocus();
    await openHistory(user);
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Claimant History' })).toBeNull();
    });
  });

  it('filters by Decision, dims the other issues, and resets', async () => {
    const { user } = await openClaim();
    const { drawer, list } = await openHistory(user);
    await user.click(within(drawer).getByRole('button', { name: /^Decision/ }));
    await user.click(within(drawer).getByRole('option', { name: 'Deny' }));
    await waitFor(() => {
      expect(weeksIn(list)).toEqual(['07/18/2026']);
    });
    expect(within(drawer).getByRole('status')).toHaveTextContent(
      'BYE: December 31, 2026 · 1 filter on · newest first',
    );
    expect(list.querySelectorAll('[data-dimmed]')).toHaveLength(2);
    const reset = within(drawer).getByRole('button', { name: 'Reset filters' });
    expect(reset).toBeEnabled();
    await user.click(reset);
    await waitFor(() => {
      expect(weeksIn(list)).toHaveLength(5);
    });
    expect(reset).toBeDisabled();
  });

  it('works from the keyboard; Esc closes only the dropdown', async () => {
    const { user } = await openClaim();
    const { drawer } = await openHistory(user);
    const years = within(drawer).getByRole('button', { name: /^Benefit year/ });
    years.focus();
    await user.keyboard('{ArrowDown}');
    const listbox = within(drawer).getByRole('listbox', { name: 'Benefit year' });
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
    const options = within(listbox).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'BYE: December 31, 2026 (current)',
      'BYE: December 31, 2025',
      'BYE: December 31, 2024',
      'BYE: December 31, 2023',
      'BYE: December 31, 2022',
    ]);
    expect(options[0]).toHaveFocus();
    await user.keyboard('{ArrowDown}{ }');
    expect(options[1]).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Escape}');
    expect(within(drawer).queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Claimant History' })).toBeInTheDocument();
    expect(years).toHaveFocus();
    expect(years).toHaveAccessibleName('Benefit year BYE: December 31, 2026 +1');
  });

  it('lists sub-issues only for the picked issue types, grouped, with Match Any / All', async () => {
    const { user } = await openClaim();
    const { drawer } = await openHistory(user);
    await user.click(within(drawer).getByRole('button', { name: /^Sub-issue/ }));
    expect(drawer).toHaveTextContent('Choose an issue type to list its sub-issues.');
    await user.click(within(drawer).getByRole('button', { name: /^Issue type/ }));
    await user.click(within(drawer).getByRole('option', { name: 'Able' }));
    await user.click(within(drawer).getByRole('option', { name: 'Available' }));
    const match = within(drawer).getByRole('group', {
      name: 'Match any or all of the selected issue types',
    });
    await user.click(within(match).getByRole('button', { name: 'All' }));
    expect(within(match).getByRole('button', { name: 'All' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(within(drawer).getByRole('button', { name: /^Sub-issue/ }));
    const subs = within(drawer).getByRole('listbox', { name: 'Sub-issue' });
    expect(
      within(subs)
        .getAllByRole('group')
        .map((group) => group.firstElementChild?.textContent),
    ).toEqual(['Able', 'Available']);
    expect(within(drawer).getByRole('button', { name: /^Issue type/ })).toHaveAccessibleName(
      'Issue type 2 selected',
    );
  });

  it('needs a benefit year for the week list, shows the empty state, and sorts', async () => {
    const { user } = await openClaim();
    const { drawer, list } = await openHistory(user);
    await user.click(within(drawer).getByRole('button', { name: /^Sort by/ }));
    await user.click(within(drawer).getByRole('option', { name: 'Oldest first' }));
    await waitFor(() => {
      expect(weeksIn(list)[0]).toBe('07/04/2026');
    });
    expect(within(drawer).getByRole('status')).toHaveTextContent('oldest first');

    await user.click(within(drawer).getByRole('button', { name: /^Final Decision/ }));
    await user.click(within(drawer).getByRole('option', { name: 'Subtype Changed' }));
    expect(
      await within(drawer).findByText(
        'No weeks match these filters. Reset the filters to see every week.',
      ),
    ).toBeInTheDocument();

    await user.click(within(drawer).getByRole('button', { name: /^Benefit year/ }));
    await user.click(
      within(drawer).getByRole('option', { name: 'BYE: December 31, 2026 (current)' }),
    );
    await user.click(within(drawer).getByRole('button', { name: /^Week Ending/ }));
    expect(drawer).toHaveTextContent('Choose a benefit year to list its week-ending dates.');
    expect(within(drawer).getByRole('button', { name: /^Week Ending/ })).toHaveAccessibleName(
      'Week Ending',
    );
  });

  it('shows an error with Retry when the history cannot load', async () => {
    const { user } = await openClaim({ scenario: 'history-error' });
    await user.click(screen.getByRole('button', { name: 'History' }));
    const drawer = await screen.findByRole('dialog', { name: 'Claimant History' });
    const alert = await within(drawer).findByRole('alert', {}, { timeout: 5000 });
    setMockScenario('');
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(await within(drawer).findByRole('list', { name: 'Previous weeks' })).toBeInTheDocument();
  }, 15_000);
});

describe('Previous week, read-only (DI-FR-HI-14)', () => {
  it('shows the banner and nothing that saves', async () => {
    const { router, user } = await openClaim();
    await router.navigate('/claims/CLM-H-20260718/view');
    expect(
      await screen.findByText(
        'Previous claim · Week ending 07/18/2026 · View only. Close this tab to return to the current adjudication.',
      ),
    ).toBeInTheDocument();
    await screen.findByText('Childcare evidence not collected');
    expect(document.title).toBe('Previous claim, week ending 07/18/2026 | DecisionInsights');
    expect(screen.queryByRole('status', { name: 'Notifications' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Resolve:/ })).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'New note' })).toBeNull();
    // No Decision and no Review link on a previous week.
    expect(screen.queryByRole('heading', { name: 'Decision' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Review Reflection Questions' })).toBeNull();
    const able = await openIssue(user, 'Able To Work');
    await user.click(within(able).getByRole('tab', { name: 'Notes' }));
    expect(within(panelOf(able)).queryByRole('textbox')).toBeNull();
    expect(within(panelOf(able)).queryByRole('button', { name: 'Save Note' })).toBeNull();
  });
});
