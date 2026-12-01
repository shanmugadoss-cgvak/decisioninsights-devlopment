import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '@/i18n';
import { NotesWidget } from './NotesWidget';
import { ReflectionWidget } from './ReflectionWidget';
import { EvidenceWidget, TimelineWidget } from './TimelineWidget';

describe('Right rail states (DI-FR-RL-07, -10)', () => {
  it('shows the empty Reflection Questions state', () => {
    render(
      <ReflectionWidget
        reflection={{
          status: 'no_questions',
          locked: false,
          lastAudit: null,
          suggested: [],
          rounds: [],
          howProceeded: null,
        }}
        onReview={vi.fn()}
      />,
    );
    const widget = screen.getByRole('region', { name: /^Reflection Questions/ });
    expect(widget).toHaveTextContent(
      'No reflection questions availableNo AI or adjudicator questions to display.',
    );
    expect(within(widget).queryByRole('list')).not.toBeInTheDocument();
    expect(widget.querySelector('h3')).toHaveTextContent('Reflection Questions0');
  });

  it('shows skeleton rows while each widget loads', () => {
    const { container } = render(
      <>
        <TimelineWidget events={undefined} />
        <EvidenceWidget rows={undefined} />
        <ReflectionWidget reflection={undefined} onReview={vi.fn()} />
        <NotesWidget notes={undefined} issues={[]} onSave={vi.fn()} />
      </>,
    );
    expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(4);
    expect(screen.queryByRole('button', { name: 'View more' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Review Reflection Questions' }),
    ).not.toBeInTheDocument();
  });
});
