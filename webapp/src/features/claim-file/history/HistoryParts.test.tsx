import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import { toClaimantHistory } from '@/api/mappers/claims';
import { claimantHistory } from '@/mocks/fixtures/placeholder/history';
import { HistoryRow } from './HistoryRow';
import { EMPTY_FILTERS } from './historyRules';

const history = toClaimantHistory(claimantHistory(EMPTY_FILTERS));

describe('Previous-week row and the switch (DI-FR-HI-13, -14; Q15)', () => {
  it.each([
    [true, 1],
    [false, 0],
  ])('switch on = %s shows %i View link', (showView, links) => {
    const week = history.weeks[5];
    if (!week) throw new Error('No sample week.');
    render(
      <ul>
        <HistoryRow
          week={week}
          options={history.options}
          filters={EMPTY_FILTERS}
          showView={showView}
        />
      </ul>,
    );
    expect(screen.queryAllByRole('link')).toHaveLength(links);
    // 06/27/2026: a previous appeal and an employer-vs-claimant discrepancy.
    expect(screen.getByRole('listitem')).toHaveTextContent('Previous appeal: Appeal');
    expect(screen.getByRole('listitem')).toHaveTextContent('Employer vs claimant');
    expect(screen.getByRole('listitem')).toHaveTextContent('Not eligible');
  });
});
