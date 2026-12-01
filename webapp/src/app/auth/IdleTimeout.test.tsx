import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import '@/i18n';
import { installServices, resetServices } from '@/api';
import { createMockServices } from '@/mocks';
import { demoAccounts } from '@/mocks/fixtures/provisional/auth';
import { expectNoAxeViolations } from '@/test/axe';
import { AuthProvider, useAuth } from './AuthContext';
import { IdleTimeout } from './IdleTimeout';

const adjudicator = demoAccounts.find((account) => account.kind === 'adjudicator');
if (!adjudicator) throw new Error('Demo account missing.');

function SignedInProbe() {
  const { status, signIn } = useAuth();
  return (
    <>
      <p>status: {status}</p>
      <button
        type="button"
        onClick={() => void signIn(adjudicator?.email ?? '', adjudicator?.password ?? '')}
      >
        sign in
      </button>
      <IdleTimeout warnAfterMs={200} signOutAfterMs={2000} />
    </>
  );
}

beforeEach(() => {
  resetServices();
  installServices(
    createMockServices({ resources: ['auth', 'queue', 'claims'], scenario: '', latencyMs: 0 }),
  );
});
afterEach(() => {
  resetServices();
});

describe('IdleTimeout dialog (DI-FR-LG-05)', () => {
  it('warns, focuses "Stay signed in" and keeps the session when chosen', async () => {
    render(
      <AuthProvider>
        <SignedInProbe />
      </AuthProvider>,
    );
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'sign in' }));
    await screen.findByText('status: signedIn');

    const dialog = await screen.findByRole('alertdialog', { name: 'Are you still there?' });
    expect(dialog).toHaveTextContent('you will be signed out in 0:02');
    const stay = screen.getByRole('button', { name: 'Stay signed in' });
    await waitFor(() => {
      expect(stay).toHaveFocus();
    });
    await expectNoAxeViolations(dialog);

    await user.click(stay);
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });
    expect(screen.getByText('status: signedIn')).toBeInTheDocument();
  });

  it('signs out when the countdown runs out', async () => {
    render(
      <AuthProvider>
        <SignedInProbe />
      </AuthProvider>,
    );
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'sign in' }));
    await screen.findByRole('alertdialog');
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 2300));
    });
    expect(await screen.findByText('status: signedOut')).toBeInTheDocument();
  });
});
