import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import '@/i18n';
import { expectNoAxeViolations } from '@/test/axe';
import { SetupStatusPage } from './SetupStatusPage';

describe('SetupStatusPage', () => {
  it('renders a main landmark with one level-1 heading', () => {
    render(<SetupStatusPage />);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('DecisionInsights');
  });

  it('has no automatically detectable WCAG 2.2 AA violations', async () => {
    const { container } = render(<SetupStatusPage />);
    await expectNoAxeViolations(container);
  });

  it('sets the document language', () => {
    expect(document.documentElement.lang).toBe('en');
  });
});
