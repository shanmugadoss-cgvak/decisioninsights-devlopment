import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '@/i18n';
import { createMockClaimsService } from '@/mocks/services/claims.mock';
import type { IssueAnalysis } from '@/types/models';
import { AnalysisBriefing } from './AnalysisBriefing';
import { TraceDrawer } from './TraceDrawer';

const sample = () =>
  createMockClaimsService({
    latencyMs: 0,
    now: () => new Date('2026-09-04T14:00:00Z'),
    timeZone: 'America/New_York',
  }).getAnalysis('CLM-2024-0520-001234', 'ABLE');

describe('Analysis briefing states (DI-FR-AN-01, -13)', () => {
  it('shows skeleton chips and rows while loading', () => {
    const { container } = render(
      <AnalysisBriefing
        issueLabel="Able To Work"
        analysis={undefined}
        error={null}
        onRetry={vi.fn()}
        onOpen={vi.fn()}
      />,
    );
    expect(container.querySelector('[aria-busy="true"]')).toHaveTextContent('Loading');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows "--" when a confidence is unavailable', async () => {
    const analysis = await sample();
    const [first, ...rest] = analysis.facts;
    if (!first) throw new Error('No facts.');
    render(
      <AnalysisBriefing
        issueLabel="Able To Work"
        analysis={{
          ...analysis,
          confidence: null,
          facts: [{ ...first, confidence: null }, ...rest],
        }}
        error={null}
        onRetry={vi.fn()}
        onOpen={vi.fn()}
      />,
    );
    expect(screen.getByText('AI confidence').parentElement).toHaveTextContent('AI confidence --');
    const firstRow = screen.getAllByRole('row')[1];
    if (!firstRow) throw new Error('No rows.');
    expect(within(firstRow).getByText('--')).toBeInTheDocument();
  });
});

describe('Trace drawer — a document not on file (DI-FR-AN-11)', () => {
  it('says so in the summary and in the trace path', async () => {
    const analysis = await sample();
    // As if the Doctor's Note were missing (the sample never shows this case).
    const missing: IssueAnalysis = {
      ...analysis,
      evidence: analysis.evidence.map((item) =>
        item.id === 'E-002'
          ? { ...item, missing: true, source: { ...item.source, name: 'Employer records' } }
          : item,
      ),
    };
    render(
      <TraceDrawer
        analysis={missing}
        target={{ kind: 'finding', id: 'AB-1' }}
        claimantName="Paul Nader"
        onClose={vi.fn()}
      />,
    );
    const drawer = screen.getByRole('dialog', { name: 'Finding 1' });
    expect(drawer).toHaveTextContent('Employer records — not on file');
    expect(drawer).toHaveTextContent(/Employer records is not on file\./);
  });
});
