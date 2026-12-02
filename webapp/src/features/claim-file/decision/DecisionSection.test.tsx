import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { setMockScenario, type MockScenario } from '@/mocks';
import { demoAccounts } from '@/mocks/fixtures/provisional/auth';
import { expectNoAxeViolations } from '@/test/axe';
import { renderApp } from '@/test/renderApp';

/** The i-th match; fails the test clearly when it is missing. */
function at<T>(list: readonly T[], i: number): T {
  const item = list[i];
  if (item === undefined) throw new Error(`No element at ${String(i)}`);
  return item;
}

const adjudicator = demoAccounts.find((account) => account.kind === 'adjudicator');
if (!adjudicator) throw new Error('Demo account missing.');
const PAUL = 'CLM-2024-0520-001234';
const LOCKED = 'Adjudication process locked';

afterEach(() => {
  setMockScenario('');
});

/** Signs in, opens Paul's claim and expands Decision (it opens collapsed, as in the prototype). */
async function openDecision(
  options: { scenario?: MockScenario; reflectionReplyMs?: number; expand?: boolean } = {},
) {
  let clock = Date.now();
  const rendered = renderApp('/login', {
    now: () => new Date(clock),
    ...(options.reflectionReplyMs ? { reflectionReplyMs: options.reflectionReplyMs } : {}),
  });
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Email address'), adjudicator?.email ?? '');
  await user.type(screen.getByLabelText('Password'), adjudicator?.password ?? '');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('heading', { name: 'Adjudicator Workspace' });
  if (options.scenario) setMockScenario(options.scenario);
  await rendered.router.navigate(`/claims/${PAUL}`);
  await screen.findByText('Childcare evidence not collected');
  const expand = await screen.findByRole('button', { name: 'Expand Decision' });
  if (options.expand !== false) await user.click(expand);
  return {
    ...rendered,
    user,
    /** Moves the mock server's clock on, then lets the page check again (as its poll would). */
    advance: async (ms: number) => {
      clock += ms;
      await rendered.queryClient.invalidateQueries();
    },
  };
}

const decision = () => screen.getByRole('region', { name: 'Decision' });
const step = () => within(decision()).getByRole('region', { name: /^Reflection Questions/ });
const notices = () => screen.getByRole('status', { name: 'Notifications' });

describe('Decision — the frame and the lock (DI-FR-SH-07; docs/03 §2.5, §10.1)', () => {
  it('opens collapsed; expanded it shows the step, three locked rows, notes and Complete', async () => {
    const { container, user } = await openDecision({ expand: false });
    expect(screen.getByRole('heading', { name: 'Decision' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /^Reflection Questions 2/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Expand Decision' }));

    const card = step();
    expect(within(card).getByText('Resolve before making a decision')).toBeInTheDocument();
    expect(within(card).getByText('AI Generated', { selector: 'span' })).toBeInTheDocument();
    for (const name of ['Send to Claimant', 'Call Claimant', 'Skip Questions']) {
      expect(within(card).getByRole('button', { name })).toBeInTheDocument();
    }
    // A read-only preview: no tick boxes until Send to Claimant is open.
    expect(within(card).queryByRole('checkbox')).toBeNull();
    expect(
      within(card)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Was Paul available after discharge?AI Generated',
      'Did Paul refuse suitable work?AI Generated',
    ]);

    const rows = within(decision()).getAllByRole('article');
    expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual([
      'Able To Work',
      'Available For Work',
      'Work Refusal',
    ]);
    expect(within(at(rows, 0)).getByRole('button')).toHaveAccessibleDescription(
      'Sub type: Illness or Injury. AI recommendation: Deny. Adjudicator decision: Pending.',
    );
    expect(screen.getByText('0 / 2000 characters')).toBeInTheDocument();
    const complete = within(decision()).getByRole('button', { name: 'Complete' });
    expect(complete).toHaveAttribute('aria-disabled', 'true');
    expect(complete).toHaveAccessibleDescription(LOCKED);
    expect(within(decision()).getByRole('textbox', { name: /Adjudicator Notes/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    // Locked controls do nothing; the rows can still be opened (M10 note for now).
    await user.click(complete);
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(within(at(rows, 0)).getByRole('button'));
    expect(await screen.findByRole('dialog', { name: 'Able To Work' })).toHaveTextContent(
      'milestone M10',
    );
    await user.keyboard('{Escape}');
    await expectNoAxeViolations(container);
  }, 15_000);

  it('shows the lock reason on keyboard focus', async () => {
    const { user } = await openDecision();
    const complete = within(decision()).getByRole('button', { name: 'Complete' });
    while (document.activeElement !== complete) await user.tab();
    expect(await screen.findByText(LOCKED, { selector: '[data-radix-popper-content-wrapper] *' }));
  });
});

describe('Reflection Questions — Send to Claimant (DI-FR-RQ-06 … 09)', () => {
  it('ticks, adds, removes and sends; then waits with a countdown', async () => {
    const { container, user } = await openDecision();
    const card = step();
    const send = within(card).getByRole('button', { name: 'Send to Claimant' });
    await user.click(send);
    expect(send).toHaveAttribute('aria-pressed', 'true');

    // AI questions start unticked; the footer Send says why it is unavailable.
    const boxes = within(card).getAllByRole('checkbox');
    expect(boxes.map((box) => (box as HTMLInputElement).checked)).toEqual([false, false]);
    const footerSend = at(within(card).getAllByRole('button', { name: 'Send to Claimant' }), 1);
    expect(footerSend).toHaveAttribute('aria-disabled', 'true');
    expect(footerSend).toHaveAccessibleDescription('Select at least one question');
    await user.click(footerSend);
    expect(notices()).toHaveTextContent('review reflection questions to proceed');

    // An added question is saved, ticked, removable and shown in the rail.
    const box = within(card).getByRole('textbox', { name: 'Add question' });
    await user.type(box, '   ');
    await user.click(within(card).getByRole('button', { name: 'Add' }));
    expect(within(card).getAllByRole('checkbox')).toHaveLength(2);
    await user.clear(box);
    await user.type(box, '  Did you look for work this week?  ');
    await user.click(within(card).getByRole('button', { name: 'Add' }));
    const added = await within(card).findByRole('checkbox', {
      name: 'Did you look for work this week?',
    });
    expect(added).toBeChecked();
    expect(box).toHaveValue('');
    const rail = screen.getByRole('complementary', { name: 'Claim details' });
    expect(within(rail).getByText('Did you look for work this week?')).toBeInTheDocument();
    expect(within(card).getAllByRole('button', { name: 'Remove question' })).toHaveLength(1);

    await user.click(within(card).getByRole('button', { name: 'Remove question' }));
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Are you sure you want to remove this question?',
    });
    await user.click(within(confirm).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => {
      expect(within(card).getAllByRole('checkbox')).toHaveLength(2);
    });

    await user.click(at(within(card).getAllByRole('checkbox'), 0));
    expect(footerSend).not.toHaveAttribute('aria-disabled');
    await user.click(footerSend);

    expect(await screen.findByText('Send to Claimant: 1 question sent.')).toBeInTheDocument();
    const sent = step();
    expect(within(sent).getByText('Awaiting response')).toBeInTheDocument();
    expect(
      within(sent).getByText(
        /^Sent \d{2}\/\d{2}\/\d{4}, \d{2}:\d{2} [AP]M · response due in (48h 00m|47h 59m)$/,
      ),
    ).toBeInTheDocument();
    expect(within(sent).getByText(/Response due in about (47|48) hours\./)).toBeInTheDocument();
    expect(within(sent).getAllByRole('listitem')).toHaveLength(1);
    expect(within(sent).getByText('• View-only')).toBeInTheDocument();
    expect(within(sent).queryByRole('checkbox')).toBeNull();
    expect(notices()).toHaveTextContent(
      'Adjudication process locked — Response Not Received. Awaiting claimant response or deadline.',
    );
    expect(within(rail).getAllByText('Sent')).toHaveLength(1);
    expect(within(decision()).getByRole('button', { name: 'Complete' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expectNoAxeViolations(container);

    // The chevron hides and shows the sent questions.
    await user.click(within(sent).getByRole('button', { name: 'Collapse reflection questions' }));
    expect(within(sent).queryByRole('listitem')).toBeNull();
    await user.click(within(sent).getByRole('button', { name: 'Expand reflection questions' }));
    expect(within(sent).getAllByRole('listitem')).toHaveLength(1);
  });

  it('Cancel goes straight back when nothing was entered, and asks first otherwise', async () => {
    const { user } = await openDecision();
    const card = step();
    await user.click(within(card).getByRole('button', { name: 'Send to Claimant' }));
    await user.click(within(card).getByRole('button', { name: 'Cancel' }));
    expect(within(card).queryByRole('checkbox')).toBeNull();

    await user.click(within(card).getByRole('button', { name: 'Send to Claimant' }));
    await user.type(within(card).getByRole('textbox', { name: 'Add question' }), 'Extra?');
    await user.click(within(card).getByRole('button', { name: 'Add' }));
    await within(card).findByRole('checkbox', { name: 'Extra?' });
    await user.click(within(card).getByRole('button', { name: 'Cancel' }));
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Are you sure you want to cancel? Everything you entered will be cleared.',
    });
    // Red confirmation: focus starts on Cancel.
    expect(within(confirm).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.click(within(confirm).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => {
      expect(within(card).getAllByRole('listitem')).toHaveLength(2);
    });
    expect(within(card).queryByRole('checkbox')).toBeNull();
  });

  it('keeps everything as it was when a save fails', async () => {
    const { user } = await openDecision();
    const card = step();
    await user.click(within(card).getByRole('button', { name: 'Send to Claimant' }));
    await user.click(at(within(card).getAllByRole('checkbox'), 0));
    setMockScenario('reflection-save-fails');
    await user.click(at(within(card).getAllByRole('button', { name: 'Send to Claimant' }), 1));
    expect(
      await screen.findByText("We couldn't save this change. Please try again."),
    ).toBeInTheDocument();
    expect(within(card).getAllByRole('checkbox')[0]).toBeChecked();
    expect(within(card).queryByText('Awaiting response')).toBeNull();
  });
});

describe('Reflection Questions — reply, View Responses and NEW (DI-FR-RQ-19, -20)', () => {
  it('unlocks when the claimant replies; NEW goes once the responses are opened', async () => {
    const { container, user, advance } = await openDecision({ reflectionReplyMs: 60_000 });
    const card = step();
    await user.click(within(card).getByRole('button', { name: 'Send to Claimant' }));
    for (const box of within(card).getAllByRole('checkbox')) await user.click(box);
    await user.click(at(within(card).getAllByRole('button', { name: 'Send to Claimant' }), 1));
    await within(step()).findByText('Awaiting response');

    await advance(30_000);
    expect(within(step()).getByText('Awaiting response')).toBeInTheDocument();
    await advance(31_000);
    const view = await screen.findByRole('button', {
      name: 'View Responses, new claimant response',
    });
    expect(view).toHaveAccessibleDescription('New claimant response received');
    expect(view).toHaveTextContent('New');
    expect(within(decision()).queryByRole('region', { name: /^Reflection Questions/ })).toBeNull();
    expect(notices()).toHaveTextContent(/^Reflection question response received · /);
    const complete = within(decision()).getByRole('button', { name: 'Complete' });
    expect(complete).not.toHaveAttribute('aria-disabled');

    await user.click(view);
    const responses = within(decision()).getByRole('region', {
      name: /^Reflection Question Responses/,
    });
    expect(responses).toHaveTextContent('Claimant responses received (view-only)');
    expect(within(responses).getAllByRole('listitem')).toHaveLength(2);
    expect(responses).toHaveTextContent(
      'Yes, available after discharge on 08/05 with no restrictions.',
    );
    expect(responses).toHaveTextContent('Paul Nader');
    const hide = screen.getByRole('button', { name: 'Hide Responses' });
    expect(hide).toHaveAttribute('aria-expanded', 'true');
    expect(hide).not.toHaveTextContent('New');
    await expectNoAxeViolations(container);

    // Viewed is saved on the server: NEW stays gone after the next check.
    await advance(1_000);
    await user.click(hide);
    expect(screen.getByRole('button', { name: 'View Responses' })).not.toHaveTextContent('New');
    expect(within(decision()).queryByRole('region', { name: /^Reflection Question/ })).toBeNull();

    // Unlocked: Complete leads to the M10 note for now.
    await user.click(complete);
    expect(await screen.findByRole('dialog', { name: 'Decision' })).toHaveTextContent(
      'milestone M10',
    );
  });

  it('closes on its own when the deadline passes; the page learns it from its check', async () => {
    await openDecision({ scenario: 'reflection-deadline-passed' });
    expect(
      await screen.findByText(/^Reflection question request closed without response · /),
    ).toBeInTheDocument();
    expect(within(decision()).queryByRole('region', { name: /^Reflection Questions/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Responses/ })).toBeNull();
    expect(within(decision()).getByRole('button', { name: 'Complete' })).not.toHaveAttribute(
      'aria-disabled',
    );
  });
});

describe('Reflection Questions — Skip, Call, states', () => {
  it('Skip Questions asks first, then unlocks', async () => {
    const { user } = await openDecision();
    await user.click(within(step()).getByRole('button', { name: 'Skip Questions' }));
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Are you sure you want to proceed to adjudication without considering the reflection questions?',
    });
    expect(confirm).toHaveTextContent('Please confirm');
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    expect(step()).toBeInTheDocument();

    await user.click(within(step()).getByRole('button', { name: 'Skip Questions' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Confirm' }),
    );
    expect(
      await screen.findByText(/^Proceeded without reflection questions · /),
    ).toBeInTheDocument();
    expect(within(decision()).queryByRole('region', { name: /^Reflection Questions/ })).toBeNull();
    expect(screen.getByText('Skipped questions')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Responses/ })).toBeNull();
  });

  it('Call Claimant opens the later-step note (9b)', async () => {
    const { user } = await openDecision();
    await user.click(within(step()).getByRole('button', { name: 'Call Claimant' }));
    expect(await screen.findByRole('dialog', { name: 'Call Claimant' })).toHaveTextContent(
      'milestone M9b',
    );
  });

  it('shows the empty text when there are no questions, and stays locked', async () => {
    await openDecision({ scenario: 'reflection-no-questions' });
    expect(
      within(step()).getByText('No reflection questions available', { selector: 'strong' }),
    ).toBeInTheDocument();
    expect(within(decision()).getByRole('button', { name: 'Complete' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('shows an error with Retry when the step cannot load', async () => {
    const { user } = await openDecision({ scenario: 'reflection-error' });
    const alert = await within(decision()).findByRole('alert', {}, { timeout: 5000 });
    setMockScenario('');
    await user.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(
      await within(decision()).findByText('Resolve before making a decision'),
    ).toBeInTheDocument();
  }, 15_000);
});
