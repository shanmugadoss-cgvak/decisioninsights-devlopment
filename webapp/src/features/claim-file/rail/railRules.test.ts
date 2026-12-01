import { afterEach, describe, expect, it } from 'vitest';
import { setMockScenario, type MockScenario } from '@/mocks';
import { createMockClaimsService } from '@/mocks/services/claims.mock';
import { evidenceSummary, howProceeded, isStepDone, noteTag, widgetQuestions } from './railRules';

const NOW = new Date('2026-09-04T14:00:00Z');
const PAUL = 'CLM-2024-0520-001234';
const reflectionFor = async (scenario: MockScenario) => {
  setMockScenario(scenario);
  return createMockClaimsService({
    latencyMs: 0,
    now: () => NOW,
    timeZone: 'America/New_York',
  }).getReflection(PAUL);
};

afterEach(() => {
  setMockScenario('');
});

describe('Reflection Questions widget (DI-FR-RL-04, -06)', () => {
  it.each([
    ['default', ['suggested', 'suggested'], false, null],
    ['reflection-sent', ['sent', 'sent'], false, null],
    ['reflection-received', ['answered', 'answered'], false, 'sent_to_claimant'],
    ['reflection-handled', ['answered', 'answered'], false, 'called_claimant'],
    ['reflection-skipped', ['suggested', 'suggested'], true, 'skipped'],
  ] as const)('%s', async (scenario, states, faded, how) => {
    const reflection = await reflectionFor(scenario);
    const items = widgetQuestions(reflection);
    expect(items.map((item) => item.question.state)).toEqual(states);
    expect(items.every((item) => item.faded === faded)).toBe(true);
    expect(howProceeded(reflection)).toBe(how);
  });

  it('lists only the asked questions once something is sent', async () => {
    const reflection = await reflectionFor('reflection-sent');
    expect(
      widgetQuestions({
        ...reflection,
        suggested: [
          {
            id: 'x',
            text: 'Unsent draft',
            origin: 'adjudicator',
            followUp: false,
            state: 'suggested',
            answer: null,
          },
        ],
      }).map((item) => item.question.text),
    ).toEqual(['Was Paul available after discharge?', 'Did Paul refuse suitable work?']);
  });

  it('shows "How we proceeded" only once the step is complete', async () => {
    const reflection = await reflectionFor('reflection-received');
    expect(howProceeded({ ...reflection, status: 'sent' })).toBeNull();
    expect(isStepDone('closed')).toBe(true);
    expect(isStepDone('need_review')).toBe(false);
    expect(isStepDone('deadline_expired')).toBe(false);
  });
});

describe('evidence summary and note tags (DI-FR-RL-03, -09)', () => {
  it('counts received rows and gaps', () => {
    expect(
      evidenceSummary([
        { description: 'a', required: 1, received: 1, complete: true },
        { description: 'b', required: 1, received: 0, complete: false },
        { description: 'c', required: 2, received: 2, complete: true },
      ]),
    ).toEqual({ received: 2, total: 3, gaps: 1 });
    expect(evidenceSummary([])).toEqual({ received: 0, total: 0, gaps: 0 });
  });

  it('names General, Decision and the issue', () => {
    const issues = [{ area: 'ABLE', label: 'Able To Work' }];
    expect(noteTag('general', issues)).toEqual({ kind: 'general', label: null, area: null });
    expect(noteTag('decision', issues)).toMatchObject({ kind: 'decision' });
    expect(noteTag('ABLE', issues)).toEqual({ kind: 'issue', label: 'Able To Work', area: 'ABLE' });
    expect(noteTag('OTHER', issues)).toEqual({ kind: 'other', label: 'OTHER', area: null });
  });
});
