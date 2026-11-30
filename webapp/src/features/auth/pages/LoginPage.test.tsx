import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { getAccessToken } from '@/api/token';
import { registerDemoAccounts } from '@/app/devTools';
import { setMockScenario } from '@/mocks';
import { demoAccounts } from '@/mocks/fixtures/provisional/auth';
import { expectNoAxeViolations } from '@/test/axe';
import { renderApp } from '@/test/renderApp';

const adjudicator = demoAccounts.find((account) => account.kind === 'adjudicator');
const claimant = demoAccounts.find((account) => account.kind === 'claimant');
if (!adjudicator || !claimant) throw new Error('Demo accounts missing.');

afterEach(() => {
  setMockScenario('');
  registerDemoAccounts(null);
});

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Email address'), email);
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  return user;
}

describe('Sign in page (DI-FR-LG-01 … 08)', () => {
  it('shows the prototype card with the DecisionInsights wordmark as the only h1', async () => {
    renderApp('/login');
    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent('DecisionInsights');
    expect(screen.getByText('Sign in to continue to your workspace')).toBeInTheDocument();
    expect(screen.getByLabelText('Email address')).toHaveValue('');
    expect(screen.getByLabelText('Email address')).toHaveAttribute('autocomplete', 'username');
    expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'current-password');
    expect(screen.getByText('Secure prototype access')).toBeInTheDocument();
    expect(document.title).toBe('Sign in | DecisionInsights');
  });

  it('has no automatically detectable WCAG 2.2 AA violations', async () => {
    const { container } = renderApp('/login');
    await screen.findByRole('heading', { level: 1 });
    await expectNoAxeViolations(container);
  });

  it('validates the fields and links the errors to them', async () => {
    renderApp('/login');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Sign in' }));
    const email = screen.getByLabelText('Email address');
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('Enter your email address.');
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
    await user.type(email, 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(email).toHaveAccessibleDescription('Enter a valid email address.');
  });

  it('shows and hides the password', async () => {
    renderApp('/login');
    const user = userEvent.setup();
    const password = await screen.findByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('signs the adjudicator in and opens the Dashboard', async () => {
    renderApp('/login');
    await fillAndSubmit(adjudicator.email, adjudicator.password);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Adjudicator Workspace' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Signed in as Sarah Johnson · Adjudicator')).toBeInTheDocument();
    expect(getAccessToken()).not.toBeNull();
  });

  it('returns to the page asked for (safe returnTo)', async () => {
    const { router } = renderApp('/login?returnTo=%2Fdashboard%3Ftab%3Dnew');
    await fillAndSubmit(adjudicator.email, adjudicator.password);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/dashboard');
    });
    expect(router.state.location.search).toBe('?tab=new');
  });

  it('sends a user without the adjudicator role to access denied (LG-03)', async () => {
    renderApp('/login');
    await fillAndSubmit(claimant.email, claimant.password);
    expect(await screen.findByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('says the email or password is incorrect (401), announced', async () => {
    renderApp('/login');
    await fillAndSubmit(adjudicator.email, 'wrong-password');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your email or password is incorrect.',
    );
  });

  it.each([
    ['sign-in-locked', 'Too many attempts. Please wait a moment and try again.'],
    ['sign-in-rate-limited', 'Too many attempts. Please wait a moment and try again.'],
  ] as const)('scenario %s shows the retry hint', async (scenario, message) => {
    renderApp('/login', { scenario });
    await fillAndSubmit(adjudicator.email, adjudicator.password);
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it('fills the fields from a Demo account (development only, LG-08)', async () => {
    renderApp('/login');
    const user = userEvent.setup();
    const panel = await screen.findByRole('region', { name: 'Demo accounts' });
    expect(panel).toHaveAttribute('data-dev-only', 'decisioninsights-dev-demo-accounts');
    await user.click(screen.getByRole('button', { name: /Adjudicator/ }));
    expect(screen.getByLabelText('Email address')).toHaveValue(adjudicator.email);
    expect(screen.getByRole('button', { name: /Adjudicator/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('has no Demo accounts panel when none is registered (production builds)', async () => {
    renderApp('/login', { demoAccounts: false });
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('region', { name: 'Demo accounts' })).not.toBeInTheDocument();
  });

  it('signs out from the Dashboard and clears the session (LG-06)', async () => {
    const { router } = renderApp('/login');
    const user = await fillAndSubmit(adjudicator.email, adjudicator.password);
    await user.click(await screen.findByRole('button', { name: 'Sign Out' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/login');
    });
    // A deliberate sign-out lands on plain sign-in, with no way back in the URL.
    expect(router.state.location.search).toBe('');
    expect(getAccessToken()).toBeNull();
    await router.navigate('/dashboard');
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/login');
    });
  });
});

describe('route guard (docs/04 §6)', () => {
  it('sends signed-out visitors to sign in with a returnTo', async () => {
    const { router } = renderApp('/dashboard');
    await screen.findByRole('heading', { level: 1 });
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toBe('?returnTo=%2Fdashboard');
  });

  it('redirects the root to the Dashboard', async () => {
    const { router } = renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toBe('?returnTo=%2Fdashboard');
  });

  it('shows not found for unknown paths', async () => {
    renderApp('/nowhere');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('offers sign-in on access denied when signed out', async () => {
    renderApp('/forbidden');
    expect(await screen.findByRole('link', { name: 'Back to sign in' })).toHaveAttribute(
      'href',
      '/login',
    );
  });
});
