import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setMockScenario, type MockScenario } from '@/mocks';
import { demoAccounts } from '@/mocks/fixtures/provisional/auth';
import { SIDEBAR_COLLAPSED_KEY } from '@/hooks/useSidebarCollapsed';
import { expectNoAxeViolations } from '@/test/axe';
import { renderApp } from '@/test/renderApp';

const adjudicator = demoAccounts.find((account) => account.kind === 'adjudicator');
if (!adjudicator) throw new Error('Demo account missing.');

beforeEach(() => {
  window.localStorage.clear();
});
afterEach(() => {
  setMockScenario('');
  window.localStorage.clear();
});

/** Signs in on the mock layer and waits for the Dashboard rows. */
async function openDashboard(
  options: { scenario?: MockScenario; latencyMs?: number; waitForRows?: boolean } = {},
) {
  const rendered = renderApp('/login', {
    ...(options.latencyMs === undefined ? {} : { latencyMs: options.latencyMs }),
  });
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Email address'), adjudicator?.email ?? '');
  await user.type(screen.getByLabelText('Password'), adjudicator?.password ?? '');
  // The scenario applies to the Dashboard calls, after the sign-in itself.
  if (options.scenario) setMockScenario(options.scenario);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('heading', { level: 1, name: 'Adjudicator Workspace' });
  if (options.waitForRows !== false) await screen.findByText('Paul Nader');
  return { ...rendered, user };
}

const table = () => screen.getByRole('table', { name: 'Assigned claims' });
const bodyRows = () => within(table()).getAllByRole('row').slice(1);
function firstRow(): HTMLElement {
  const row = bodyRows()[0];
  if (!row) throw new Error('No rows.');
  return row;
}
const names = () =>
  bodyRows().map(
    (row) => within(row).getAllByRole('cell')[1]?.querySelector('strong')?.textContent,
  );

describe('Dashboard (DI-FR-DB-01 … 14)', () => {
  it('shows the header, summary cards, tabs with counts and the first page', async () => {
    const { container } = await openDashboard();
    expect(document.title).toBe('Dashboard | DecisionInsights');
    expect(screen.getByText('8 claims')).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Queue summary' });
    expect(within(summary).getByText('My queue').parentElement).toHaveTextContent(
      'My queue8claims assigned',
    );
    expect(within(summary).getByText('Due today').parentElement).toHaveTextContent('2');
    expect(screen.getByRole('tab', { name: 'All Claims 8' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Pinned Claims 0' })).toBeInTheDocument();
    expect(screen.getByText('Claims from last 30 days')).toBeInTheDocument();
    expect(names()).toEqual([
      'Paul Nader',
      'Maria Garcia',
      'Robert Davis',
      'Linda Martinez',
      'David Wilson',
    ]);
    const paul = firstRow();
    expect(paul).toHaveTextContent('XXX-XX-4821');
    expect(paul).toHaveTextContent('Today');
    expect(paul).toHaveTextContent('92%');
    expect(screen.getByText('Showing 1–5 of 8 claims')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open Paul Nader claim' })).toHaveAttribute(
      'href',
      '/claims/CLM-2024-0520-001234',
    );
    await expectNoAxeViolations(container);
  });

  it('shows skeletons while loading', async () => {
    await openDashboard({ latencyMs: 200, waitForRows: false });
    expect(screen.getByText('Loading claims')).toBeInTheDocument();
    expect(table()).toHaveAttribute('aria-busy', 'true');
    expect(await screen.findByText('Paul Nader', {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it('searches 300 ms after typing stops, and ✕ clears and refocuses', async () => {
    const { user, router } = await openDashboard();
    const box = screen.getByRole('searchbox', { name: 'Claimant name' });
    await user.type(box, 'garcia');
    expect(names()).toHaveLength(5);
    await waitFor(() => {
      expect(names()).toEqual(['Maria Garcia']);
    });
    // The name is never written to the address bar.
    expect(router.state.location.search).toBe('');
    await user.click(screen.getByRole('button', { name: 'Clear claimant name search' }));
    expect(box).toHaveValue('');
    expect(box).toHaveFocus();
    await waitFor(() => {
      expect(names()).toHaveLength(5);
    });
  });

  it('applies the filters with Search, keeps them in the URL, and Clear all resets', async () => {
    const { user, router } = await openDashboard();
    const filters = screen.getByRole('button', { name: 'Filters' });
    await user.click(filters);
    expect(filters).toHaveAttribute('aria-expanded', 'true');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Priority' }), 'high');
    // Not applied until Search.
    expect(names()).toHaveLength(5);
    await user.type(screen.getByRole('searchbox', { name: 'General search' }), 'new');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => {
      expect(names()).toEqual(['Maria Garcia']);
    });
    expect(router.state.location.search).toBe('?priority=high');
    expect(screen.getByRole('tab', { name: 'All Claims 1' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    await waitFor(() => {
      expect(screen.getByText('Showing 1–5 of 8 claims')).toBeInTheDocument();
    });
    expect(screen.getByRole('searchbox', { name: 'General search' })).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Priority' })).toHaveValue('');
    expect(router.state.location.search).toBe('');
  });

  it('switches tabs with the mouse and the arrow keys', async () => {
    const { user, router } = await openDashboard();
    await user.click(screen.getByRole('tab', { name: 'Completed 2' }));
    await waitFor(() => {
      expect(names()).toEqual(['Nina Patel', 'Marcus Brown']);
    });
    expect(router.state.location.search).toBe('?tab=completed');
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'In Progress 3' })).toHaveFocus();
    await waitFor(() => {
      expect(names()).toEqual(['Paul Nader', 'Robert Davis', 'Emily Chen']);
    });
  });

  it('sorts by a column and reverses on the second click', async () => {
    const { user } = await openDashboard();
    const header = screen.getByRole('columnheader', { name: /Claimant/ });
    await user.click(within(header).getByRole('button'));
    await waitFor(() => {
      expect(names()[0]).toBe('David Wilson');
    });
    expect(header).toHaveAttribute('aria-sort', 'ascending');
    await user.click(within(header).getByRole('button'));
    await waitFor(() => {
      expect(names()[0]).toBe('Robert Davis');
    });
    expect(header).toHaveAttribute('aria-sort', 'descending');
  });

  it('pages through the claims', async () => {
    const { user } = await openDashboard();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('Showing 6–8 of 8 claims')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('pins a claim into Pinned Claims; the Pinned tab is empty before', async () => {
    const { user } = await openDashboard();
    await user.click(screen.getByRole('tab', { name: 'Pinned Claims 0' }));
    expect(await screen.findByText('No claims here yet')).toBeInTheDocument();
    expect(
      screen.getByText('Pin a claim from another tab to keep it close at hand.'),
    ).toBeInTheDocument();
    expect(screen.getByText('No claims to show')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'All Claims 8' }));
    await screen.findByText('Paul Nader');
    const pin = screen.getByRole('button', { name: 'Pin Paul Nader claim' });
    await user.click(pin);
    expect(await screen.findByRole('button', { name: 'Unpin Paul Nader claim' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(await screen.findByRole('tab', { name: 'Pinned Claims 1' }));
    await waitFor(() => {
      expect(names()).toEqual(['Paul Nader']);
    });
  });

  it('undoes a pin the server refuses and says so', async () => {
    const { user } = await openDashboard({ scenario: 'pin-fails' });
    await user.click(screen.getByRole('button', { name: 'Pin Paul Nader claim' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      "We couldn't update the pin. Please try again.",
    );
    expect(screen.getByRole('button', { name: 'Pin Paul Nader claim' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('opens the claim drawer from a row, traps focus and returns it on Escape', async () => {
    const { user } = await openDashboard();
    const row = firstRow();
    row.focus();
    await user.keyboard('{Enter}');
    const drawer = await screen.findByRole('dialog', { name: 'Paul Nader' });
    expect(drawer).toHaveTextContent('Selected claim');
    expect(drawer).toHaveTextContent('CLM-2024-0520-001234');
    expect(drawer).toHaveTextContent('Northstar Logistics');
    expect(drawer).toHaveTextContent('$486.00');
    expect(drawer).toHaveTextContent('4 documents');
    expect(within(drawer).getByRole('link', { name: /Review claim/ })).toHaveAttribute(
      'href',
      '/claims/CLM-2024-0520-001234',
    );
    await waitFor(() => {
      expect(drawer).toContainElement(document.activeElement as HTMLElement);
    });
    await expectNoAxeViolations(drawer);
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(row).toHaveFocus();
  });

  it('does not open the drawer from the pin button', async () => {
    const { user } = await openDashboard();
    await user.click(screen.getByRole('button', { name: 'Pin Maria Garcia claim' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('Claim Adjudication opens the first not-completed claim, due soonest (A10)', async () => {
    const { user, router } = await openDashboard();
    await user.click(screen.getByRole('button', { name: 'Claim Adjudication' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Claim file' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/claims/CLM-2024-0520-001234');
    await user.click(screen.getByRole('link', { name: 'Back to the Dashboard' }));
    expect(
      await screen.findByRole('heading', { name: 'Adjudicator Workspace' }),
    ).toBeInTheDocument();
  });

  it('shows error panels with Retry and the reference when the queue fails', async () => {
    const { user } = await openDashboard({ scenario: 'queue-error', waitForRows: false });
    const alerts = await screen.findAllByRole('alert', {}, { timeout: 5000 });
    expect(alerts).toHaveLength(2);
    expect(alerts[0]).toHaveTextContent('Something went wrong on our side. Please try again.');
    expect(alerts[0]).toHaveTextContent(/Reference: [0-9a-f-]{36}/);
    setMockScenario('');
    for (const retry of screen.getAllByRole('button', { name: 'Retry' })) await user.click(retry);
    expect(await screen.findByText('Paul Nader')).toBeInTheDocument();
  }, 15_000);

  it('shows "No claims to show" when there are none', async () => {
    await openDashboard({ scenario: 'queue-empty', waitForRows: false });
    expect(await screen.findAllByText('No claims to show')).toHaveLength(2);
  });

  it('signs out and keeps the way back when the session has expired (N4)', async () => {
    const { router } = await openDashboard({ scenario: 'session-expired', waitForRows: false });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/login');
    });
    expect(router.state.location.search).toBe('?returnTo=%2Fdashboard');
  });
});

describe('Sidebar (DI-FR-SH-01)', () => {
  it('collapses to icons, remembers it, and signs out', async () => {
    const { user, router } = await openDashboard();
    const sidebar = screen.getByRole('complementary', { name: 'Adjudicator sidebar' });
    expect(within(sidebar).getByRole('link', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    const toggle = screen.getByRole('button', { name: 'Collapse adjudicator sidebar' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(toggle);
    const expand = screen.getByRole('button', { name: 'Expand adjudicator sidebar' });
    expect(expand).toHaveAttribute('aria-expanded', 'false');
    expect(window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY)).toBe('true');
    // Still named for screen readers when only the icon shows.
    expect(within(sidebar).getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
    expect(within(sidebar).getByRole('link', { name: 'DecisionInsights' })).toBeInTheDocument();

    await user.click(within(sidebar).getByRole('button', { name: 'Sign Out' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/login');
    });
    expect(router.state.location.search).toBe('');
  });
});
