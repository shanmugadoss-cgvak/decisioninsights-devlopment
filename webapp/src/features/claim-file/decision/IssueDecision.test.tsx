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
const SAVE_WAIT = { timeout: 3000 };

afterEach(() => {
  setMockScenario('');
});

/** The i-th match; fails the test clearly when it is missing. */
function at<T>(list: readonly T[], i: number): T {
  const item = list[i];
  if (item === undefined) throw new Error(`No element at ${String(i)}`);
  return item;
}

/**
 * Signs in, opens Paul's claim, expands Decision and skips the reflection questions, so the
 * decision is unlocked (docs/03 §9.6).
 */
async function openUnlocked(scenario?: MockScenario) {
  const rendered = renderApp('/login');
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Email address'), adjudicator?.email ?? '');
  await user.type(screen.getByLabelText('Password'), adjudicator?.password ?? '');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('heading', { name: 'Adjudicator Workspace' });
  if (scenario) setMockScenario(scenario);
  await rendered.router.navigate(`/claims/${PAUL}`);
  await screen.findByText('Childcare evidence not collected');
  await user.click(await screen.findByRole('button', { name: 'Expand Decision' }));
  await user.click(await screen.findByRole('button', { name: 'Skip Questions' }));
  await user.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Confirm' }),
  );
  await screen.findByText(/^Proceeded without reflection questions · /);
  return { ...rendered, user };
}

const decision = () => screen.getByRole('region', { name: 'Decision' });
const issueRow = (name: string) => within(decision()).getByRole('article', { name });
const rowButton = (name: string) => at(within(issueRow(name)).getAllByRole('button'), 0);
const valueOf = (element: HTMLElement) => (element as HTMLTextAreaElement).value;
const notices = () => screen.getByRole('status', { name: 'Notifications' });

async function openIssue(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(rowButton(name));
  const row = issueRow(name);
  await within(row).findByRole('checkbox', { name: /^Accept Subtype/ });
  return row;
}

describe('Decision — one issue (DI-FR-DC-01 … -18; docs/03 §10)', () => {
  it('accepts the AI on Able and submits; the row, notice and Overview update', async () => {
    const { user, container } = await openUnlocked();
    const row = await openIssue(user, 'Able To Work');
    expect(rowButton('Able To Work')).toHaveAttribute('aria-expanded', 'true');
    expect(row).toHaveTextContent(
      'Ticked means you agree with the AI. Select the edit icon to choose a different subtype or decision.',
    );
    const subtype = within(row).getByRole('checkbox', { name: 'Accept Subtype Illness or Injury' });
    const choice = within(row).getByRole('checkbox', { name: 'Accept Decision Deny' });
    expect(subtype).toBeChecked();
    expect(choice).toBeChecked();
    expect(within(row).getByRole('heading', { name: 'AI REASONING' })).toBeInTheDocument();
    expect(
      valueOf(within(row).getByRole('textbox', { name: 'Determination text for Able To Work' })),
    ).toMatch(/^Based on the collected facts/);
    const submit = within(row).getByRole('button', {
      name: 'Submit Able: Illness or Injury, Deny',
    });
    expect(submit).not.toHaveAttribute('aria-disabled');
    expect(submit).toHaveAccessibleDescription('Saves the decision for this issue only.');
    await expectNoAxeViolations(container);

    await user.click(submit);
    await waitFor(() => {
      expect(rowButton('Able To Work')).toHaveAttribute('aria-expanded', 'false');
    });
    expect(rowButton('Able To Work')).toHaveFocus();
    expect(rowButton('Able To Work')).toHaveTextContent('Denied');
    expect(notices()).toHaveTextContent('Able To Work: Denied saved. 2 issues left to decide.');
    await waitFor(() => {
      expect(screen.getByText(/issue resolved of 3/)).toHaveTextContent('1 issue resolved of 3');
    });

    // Opened again, the issue is read-only and says what was saved.
    await user.click(rowButton('Able To Work'));
    const done = issueRow('Able To Work');
    expect(await within(done).findByRole('button', { name: 'Submitted' })).toBeDisabled();
    expect(done).toHaveTextContent(/Denied · saved \d\d\/\d\d\/\d{4}, \d\d:\d\d [AP]M/);
    expect(done).not.toHaveTextContent('Ticked means you agree');
    expect(within(done).getByRole('checkbox', { name: /^Accept Subtype/ })).toBeDisabled();
    expect(
      within(done).getByRole('textbox', { name: 'Determination text for Able To Work' }),
    ).toHaveAttribute('readonly');
    await expectNoAxeViolations(container);
  }, 20_000);

  it('overrides the decision: the dropdown, your reasoning, the summary and Submit', async () => {
    const { user, container } = await openUnlocked();
    const row = await openIssue(user, 'Able To Work');
    await user.click(within(row).getByRole('button', { name: 'Change the decision (AI: Deny)' }));
    const select = await within(row).findByRole('combobox', { name: 'New decision' });
    await waitFor(() => {
      expect(select).toHaveFocus();
    });
    expect(within(row).getByRole('checkbox', { name: 'Accept Decision Deny' })).not.toBeChecked();
    // The AI reasoning makes way for Your reasoning.
    expect(within(row).queryByRole('heading', { name: 'AI REASONING' })).toBeNull();
    const reasoning = within(row).getByRole('textbox', { name: 'Your reasoning for Able To Work' });
    expect(reasoning).toBeRequired();
    const submit = within(row).getByRole('button', { name: /^Submit Able/ });
    expect(submit).toHaveAttribute('aria-disabled', 'true');
    expect(submit).toHaveAccessibleName('Submit Able: Illness or Injury, Decision not chosen');
    expect(submit).toHaveAccessibleDescription(
      'To record the decision, choose the decision and give your reasoning.',
    );
    // Unavailable Submit does nothing.
    await user.click(submit);
    expect(rowButton('Able To Work')).toHaveAttribute('aria-expanded', 'true');

    await user.selectOptions(select, 'allow');
    expect(submit).toHaveAccessibleDescription('To record the decision, give your reasoning.');
    await user.type(reasoning, 'Cleared by the doctor on 08/05.');
    expect(within(row).getByText('31 / 2000 characters')).toBeInTheDocument();
    expect(submit).toHaveAccessibleName('Submit Able: Illness or Injury, Allow');
    expect(submit).not.toHaveAttribute('aria-disabled');
    expect(await within(row).findByText('Saved', {}, SAVE_WAIT)).toBeInTheDocument();
    await expectNoAxeViolations(container);

    await user.click(submit);
    expect(
      await screen.findByText('Able To Work: Allowed (override) saved. 2 issues left to decide.'),
    ).toBeInTheDocument();
    expect(rowButton('Able To Work')).toHaveTextContent('Allowed');
  }, 20_000);

  it('ticking again brings back the AI value; "No issue" unticks the decision too', async () => {
    const { user } = await openUnlocked();
    const row = await openIssue(user, 'Available For Work');
    const subtype = within(row).getByRole('checkbox', { name: 'Accept Subtype No issue' });
    const choice = within(row).getByRole('checkbox', { name: 'Accept Decision No issue found' });
    await user.click(subtype);
    expect(subtype).not.toBeChecked();
    expect(choice).not.toBeChecked();
    expect(within(row).getByRole('combobox', { name: 'New subtype' })).toBeInTheDocument();
    expect(within(row).getByRole('combobox', { name: 'New decision' })).toBeInTheDocument();
    await user.selectOptions(
      within(row).getByRole('combobox', { name: 'New subtype' }),
      'Childcare',
    );
    expect(within(row).getByRole('button', { name: /^Submit Available/ })).toHaveAccessibleName(
      'Submit Available: Childcare, Decision not chosen',
    );

    await user.click(subtype);
    await user.click(choice);
    expect(subtype).toBeChecked();
    expect(choice).toBeChecked();
    expect(within(row).queryByRole('combobox')).toBeNull();
    expect(within(row).getByRole('button', { name: /^Submit Available/ })).toHaveAccessibleName(
      'Submit Available: No issue, No issue found',
    );
  }, 20_000);

  it('adds to the AI reasoning after a confirmation, then accepts it (final)', async () => {
    const { user, container } = await openUnlocked();
    const row = await openIssue(user, 'Able To Work');
    const add = within(row).getByRole('button', { name: 'Add to Reasoning' });
    await user.click(add);
    expect(add).toHaveAttribute('aria-expanded', 'true');
    const text = within(row).getByRole('textbox', { name: 'Additional Reasoning' });
    await waitFor(() => {
      expect(text).toHaveFocus();
    });
    // Nothing to save: focus stays on the box.
    await user.click(within(row).getByRole('button', { name: 'Save reasoning' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();

    await user.type(text, 'The discharge note confirms the clearance.');
    await user.keyboard('{Control>}{Enter}{/Control}');
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Are you sure you want to save this reasoning?',
    });
    await expectNoAxeViolations(container);
    await user.click(within(confirm).getByRole('button', { name: 'Confirm' }));
    expect(
      await within(row).findByText('The discharge note confirms the clearance.'),
    ).toBeInTheDocument();
    expect(row).toHaveTextContent(new RegExp(`${adjudicator.user.name} · \\d\\d/\\d\\d/`));
    expect(within(row).queryByRole('textbox', { name: 'Additional Reasoning' })).toBeNull();
    // Never copied into the determination text.
    expect(
      valueOf(within(row).getByRole('textbox', { name: 'Determination text for Able To Work' })),
    ).not.toContain('discharge note confirms');

    await user.click(within(row).getByRole('button', { name: 'Accept Reasoning' }));
    expect(await within(row).findByRole('button', { name: 'Reasoning Accepted' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(row).getByRole('button', { name: 'Add to Reasoning' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  }, 20_000);

  it('Reset asks first, then puts the AI text back; it does nothing when unchanged', async () => {
    const { user } = await openUnlocked();
    const row = await openIssue(user, 'Able To Work');
    const text = within(row).getByRole('textbox', { name: 'Determination text for Able To Work' });
    const original = (text as HTMLTextAreaElement).value;
    const reset = within(row).getByRole('button', { name: 'Reset' });
    await user.click(reset);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(text).toHaveFocus();

    await user.clear(text);
    await user.type(text, 'My own text.');
    await user.click(reset);
    const confirm = await screen.findByRole('alertdialog', {
      name: 'Are you sure you want to reset the determination text?',
    });
    await user.click(within(confirm).getByRole('button', { name: 'Confirm' }));
    expect(text).toHaveValue(original);
  }, 20_000);

  it('shows the AI reasoning on keyboard focus of the row', async () => {
    const { user } = await openUnlocked();
    const row = rowButton('Work Refusal');
    while (document.activeElement !== row) await user.tab();
    const pop = await screen.findByText('AI Reasoning', {
      selector: '[data-radix-popper-content-wrapper] *',
    });
    expect(pop).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(
        screen.queryByText('AI Reasoning', { selector: '[data-radix-popper-content-wrapper] *' }),
      ).toBeNull();
    });
  }, 20_000);

  it('after the last issue the notice turns amber and asks for Complete', async () => {
    const { user } = await openUnlocked();
    for (const [name, short] of [
      ['Able To Work', 'Able'],
      ['Available For Work', 'Available'],
      ['Work Refusal', 'Work Refusal'],
    ] as const) {
      const row = await openIssue(user, name);
      await user.click(within(row).getByRole('button', { name: new RegExp(`^Submit ${short}`) }));
      await waitFor(() => {
        expect(rowButton(name)).toHaveAttribute('aria-expanded', 'false');
      });
    }
    expect(notices()).toHaveTextContent(
      'Work Refusal: Cleared saved. All issues are decided. Select Complete to finish the decision.',
    );
  }, 30_000);
});

describe('Decision — saving (DI-FR-DC-18; N12, N13)', () => {
  it('applies the edit on top of a newer draft after a 412 (N13)', async () => {
    const { user } = await openUnlocked('decision-stale');
    const row = await openIssue(user, 'Able To Work');
    const text = within(row).getByRole('textbox', { name: 'Determination text for Able To Work' });
    await user.type(text, ' Reviewed.');
    expect(await within(row).findByText('Saved', {}, SAVE_WAIT)).toBeInTheDocument();
    expect(screen.queryByText(/could not be saved/)).toBeNull();
    // Closed and opened again, the edit is still there.
    await user.click(rowButton('Able To Work'));
    await user.click(rowButton('Able To Work'));
    expect(
      valueOf(
        await within(issueRow('Able To Work')).findByRole('textbox', {
          name: 'Determination text for Able To Work',
        }),
      ),
    ).toMatch(/ Reviewed\.$/);
  }, 20_000);

  it('keeps the edit and offers Retry when a save fails', async () => {
    const { user } = await openUnlocked('decision-save-fails');
    const row = await openIssue(user, 'Able To Work');
    const text = within(row).getByRole('textbox', { name: 'Determination text for Able To Work' });
    await user.type(text, ' Reviewed.');
    expect(await within(row).findByText('Not saved.', {}, SAVE_WAIT)).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(valueOf(text)).toMatch(/ Reviewed\.$/);
    expect(
      await screen.findByText(
        'The decision could not be saved. Your changes are still here — please try again.',
      ),
    ).toBeInTheDocument();
  }, 20_000);

  it('explains a 409 and leaves the issue as the server has it (N12)', async () => {
    const { user } = await openUnlocked('decision-locked');
    const row = await openIssue(user, 'Able To Work');
    await user.click(within(row).getByRole('button', { name: /^Submit Able/ }));
    expect(
      await screen.findByText('The decision changed elsewhere. The latest status is shown.'),
    ).toBeInTheDocument();
    expect(rowButton('Able To Work')).toHaveTextContent('Pending');
    expect(rowButton('Able To Work')).toHaveAttribute('aria-expanded', 'true');
  }, 20_000);

  it('shows Retry when the draft cannot be loaded', async () => {
    const { user } = await openUnlocked('decision-error');
    await user.click(rowButton('Able To Work'));
    const alert = await within(issueRow('Able To Work')).findByRole('alert', {}, { timeout: 5000 });
    expect(within(alert).getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  }, 20_000);
});
