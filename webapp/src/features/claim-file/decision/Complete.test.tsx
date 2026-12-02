import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { setMockScenario } from '@/mocks';
import { demoAccounts } from '@/mocks/fixtures/provisional/auth';
import { expectNoAxeViolations } from '@/test/axe';
import { renderApp } from '@/test/renderApp';

const adjudicator = demoAccounts.find((account) => account.kind === 'adjudicator');
if (!adjudicator) throw new Error('Demo account missing.');
const PAUL = 'CLM-2024-0520-001234';
/** A completed row in the sample Dashboard (Nina Patel). */
const NINA = 'CLM-2024-0517-001141';
const ISSUES = ['Able To Work', 'Available For Work', 'Work Refusal'] as const;

afterEach(() => {
  setMockScenario('');
});

async function signIn() {
  const rendered = renderApp('/login');
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Email address'), adjudicator?.email ?? '');
  await user.type(screen.getByLabelText('Password'), adjudicator?.password ?? '');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('heading', { name: 'Adjudicator Workspace' });
  return { ...rendered, user };
}

/** Opens Paul's claim, expands Decision and skips the questions (the decision unlocks). */
async function openUnlocked() {
  const rendered = await signIn();
  const { user } = rendered;
  await rendered.router.navigate(`/claims/${PAUL}`);
  await screen.findByText('Childcare evidence not collected');
  await user.click(await screen.findByRole('button', { name: 'Expand Decision' }));
  await user.click(await screen.findByRole('button', { name: 'Skip Questions' }));
  await user.click(
    within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Confirm' }),
  );
  await screen.findByText(/^Proceeded without reflection questions · /);
  return rendered;
}

const decision = () => screen.getByRole('region', { name: 'Decision' });
const issueRow = (name: string) => within(decision()).getByRole('article', { name });
const rowButton = (name: string) => {
  const [first] = within(issueRow(name)).getAllByRole('button');
  if (!first) throw new Error(`No row button for ${name}`);
  return first;
};
const notices = () => screen.getByRole('status', { name: 'Notifications' });
const completeButton = () => within(decision()).getByRole('button', { name: /^Complete/ });
const notesBox = () => within(decision()).getByRole('textbox', { name: /^Adjudicator Notes/ });

/** Opens an issue and submits it with the AI's choice. */
async function submit(user: ReturnType<typeof userEvent.setup>, name: string) {
  if (rowButton(name).getAttribute('aria-expanded') !== 'true') await user.click(rowButton(name));
  const row = issueRow(name);
  const button = await within(row).findByRole('button', { name: /^Submit / });
  await waitFor(() => {
    expect(button).not.toHaveAttribute('aria-disabled');
  });
  await user.click(button);
  await waitFor(() => {
    expect(rowButton(name)).toHaveAttribute('aria-expanded', 'false');
  });
}

describe('Complete (DI-FR-CP-01 … -08; docs/03 §11)', () => {
  it('says what is still pending and opens the first pending issue (N14)', async () => {
    const { user } = await openUnlocked();
    await user.click(completeButton());
    expect(notices()).toHaveTextContent(
      "No decisions yet. Submit each issue's decision before completing.",
    );
    await waitFor(() => {
      expect(rowButton('Able To Work')).toHaveAttribute('aria-expanded', 'true');
    });
    expect(rowButton('Able To Work')).toHaveFocus();
    expect(screen.queryByRole('alertdialog')).toBeNull();

    await submit(user, 'Able To Work');
    await user.click(completeButton());
    expect(notices()).toHaveTextContent(
      'Available, Work Refusal are still pending. Submit their decision before completing.',
    );
    await waitFor(() => {
      expect(rowButton('Available For Work')).toHaveAttribute('aria-expanded', 'true');
    });
    expect(rowButton('Available For Work')).toHaveFocus();

    await submit(user, 'Available For Work');
    await user.click(completeButton());
    expect(notices()).toHaveTextContent(
      'Work Refusal is still pending. Submit its decision before completing.',
    );
    expect(screen.queryByRole('alertdialog')).toBeNull();
  }, 30_000);

  it('completes with a note: one determination, the note tagged Decision, all read-only (N15)', async () => {
    const { user, container } = await openUnlocked();
    for (const name of ISSUES) await submit(user, name);

    await user.type(notesBox(), 'Able denied.');
    expect(notesBox()).toHaveAccessibleDescription('12 / 2000 characters');

    // Cancel saves nothing.
    await user.click(completeButton());
    let confirm = await screen.findByRole('alertdialog', {
      name: 'Are you sure you want to complete this decision?',
    });
    // The open High flag warns but does not block (DI-FR-CP-08, Q6).
    expect(confirm).toHaveAccessibleDescription('1 high-severity flag is still open.');
    expect(confirm).toHaveTextContent('Please confirm');
    await user.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull();
    });
    expect(completeButton()).toHaveTextContent('Complete');

    await user.click(completeButton());
    confirm = await screen.findByRole('alertdialog');
    await user.dblClick(within(confirm).getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(notices()).toHaveTextContent(
        'Decision completed — Able: Denied · Available: Cleared · Work Refusal: Cleared. Adjudicator note added to the claim.',
      );
    });
    const done = completeButton();
    expect(done).toHaveTextContent('Completed');
    expect(done).toHaveAttribute('aria-disabled', 'true');
    expect(done).toHaveAccessibleDescription('Decision submitted');
    expect(notesBox()).toHaveValue('');
    expect(notesBox()).toHaveAttribute('aria-disabled', 'true');
    expect(notesBox()).toHaveAccessibleDescription(
      '0 / 2000 characters • Saved Decision submitted',
    );

    // The note appears once in the Notes widget, tagged Decision.
    const feed = await screen.findByRole('list', { name: 'Notes on this claim' });
    await waitFor(() => {
      expect(within(feed).getAllByText('Able denied.')).toHaveLength(1);
    });
    expect(feed).toHaveTextContent('Decision');

    // The whole claim is read-only now (project owner decision, 2 Dec 2026).
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'New note' })).toBeNull();
    });
    expect(screen.queryByRole('button', { name: /^Resolve: / })).toBeNull();
    // The rows are not faded, and can still be opened and read.
    expect(decision().querySelector('[data-locked-fade]')).toBeNull();
    await user.click(rowButton('Able To Work'));
    expect(
      await within(issueRow('Able To Work')).findByRole('button', { name: 'Submitted' }),
    ).toBeDisabled();
    await expectNoAxeViolations(container);
  }, 40_000);

  it('keeps the note when Complete fails, and explains a conflict', async () => {
    const { user } = await openUnlocked();
    for (const name of ISSUES) await submit(user, name);
    await user.type(notesBox(), 'Keep me.');

    setMockScenario('complete-fails');
    await user.click(completeButton());
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Confirm' }),
    );
    expect(
      await screen.findByText(
        'The decision could not be saved. Your changes are still here — please try again.',
      ),
    ).toBeInTheDocument();
    expect(notesBox()).toHaveValue('Keep me.');
    expect(completeButton()).toHaveTextContent('Complete');
    expect(completeButton()).not.toHaveAttribute('aria-disabled');

    setMockScenario('decision-locked');
    await user.click(completeButton());
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Confirm' }),
    );
    expect(
      await screen.findByText('The decision changed elsewhere. The latest status is shown.'),
    ).toBeInTheDocument();
    expect(notesBox()).toHaveValue('Keep me.');
  }, 40_000);

  it('opens an already completed claim read-only (N16)', async () => {
    const { user, router, container } = await signIn();
    await router.navigate(`/claims/${NINA}`);
    await screen.findByText('Childcare evidence not collected');
    await user.click(await screen.findByRole('button', { name: 'Expand Decision' }));
    await waitFor(() => {
      expect(completeButton()).toHaveTextContent('Completed');
    });
    expect(completeButton()).toHaveAccessibleDescription('Decision submitted');
    expect(notesBox()).toHaveAttribute('aria-disabled', 'true');
    await waitFor(() => {
      expect(rowButton('Able To Work')).toHaveTextContent('Denied');
    });
    expect(rowButton('Work Refusal')).toHaveTextContent('Cleared');
    expect(screen.queryByRole('button', { name: 'Skip Questions' })).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'New note' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Resolve: / })).toBeNull();
    await user.click(completeButton());
    expect(screen.queryByRole('alertdialog')).toBeNull();
    await expectNoAxeViolations(container);
  }, 30_000);
});
