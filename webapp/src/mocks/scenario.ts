/**
 * Mock scenarios for the golden path and the negative paths (docs/09 §4.2). Chosen with
 * VITE_MOCK_SCENARIO (development only) or setMockScenario() in tests.
 * Each page adds the scenarios it needs.
 */
export const MOCK_SCENARIOS = {
  default: 'Golden path: everything succeeds.',
  slow: 'Golden path with four times the usual delay (loading states).',
  offline: 'Every call fails as if the network were down.',
  'sign-in-fails': 'Sign in fails with 401 (wrong email or password).',
  'sign-in-locked': 'Sign in fails with 423 (account locked).',
  'sign-in-rate-limited': 'Sign in fails with 429 (too many attempts).',
  'queue-empty': 'Dashboard: the adjudicator has no claims.',
  'queue-error': 'Dashboard: the queue and summary fail with 500 (error panels with Retry).',
  'pin-fails': 'Dashboard: pinning fails with 500; the pin is undone with a message.',
  'claim-error':
    'Claim file: the claim, reflection and flags fail with 500 (error panels with Retry).',
  'flag-resolve-fails': 'Claim file: resolving a flag fails with 500; it is undone with a message.',
  'conversation-error': 'Claim file: the Conversation tab fails with 500 (error panel with Retry).',
  'analysis-error':
    'Claim file: the Analysis tab of an issue fails with 500 (error panel with Retry).',
  'document-error': 'Claim file: a document file fails to load (error with Retry in the viewer).',
  'history-error': 'Claim file: Claimant History fails with 500 (error panel with Retry).',
  'note-save-fails': 'Claim file: saving a note fails with 500; it is undone with a message.',
  'reflection-sent': 'Claim file: questions sent, awaiting the claimant (locked).',
  'reflection-received':
    'Claim file: the claimant replied (unlocked; the notice shows the reply time).',
  'reflection-handled':
    'Claim file: the claimant was called and the answers recorded (unlocked; Called claimant).',
  'reflection-skipped': 'Claim file: the questions were skipped (unlocked; Skipped questions).',
  'reflection-deadline-passed':
    'Claim file: sent 49 hours ago; the server closes the request without a reply (N10).',
  'reflection-call-logged':
    'Claim file: one unanswered call logged; the call-back window is open (locked).',
  'reflection-call-limit':
    'Claim file: two unanswered calls logged; the call attempt limit is reached (locked).',
  'reflection-call-window-passed':
    'Claim file: the call-back window ended with no contact; the server closes the request (N7).',
  'reflection-no-questions': 'Claim file: no reflection questions for this claim (locked).',
  'reflection-error': 'Claim file: the reflection state fails with 500 (error panel with Retry).',
  'reflection-save-fails':
    'Claim file: every reflection action (add, remove, send, skip, log a call, save responses) fails with 500; nothing changes.',
  'decision-error': 'Claim file: the decision draft fails with 500 (error panel with Retry).',
  'decision-stale':
    'Claim file: the first draft save answers 412 (changed elsewhere); the latest draft is fetched and the edits applied again (N13).',
  'decision-locked':
    'Claim file: every decision write (save, reasoning, Submit, Complete) answers 409; the latest state is shown (N12).',
  'decision-save-fails':
    'Claim file: every decision write (save, reasoning, Submit) fails with 500; the edits stay on screen.',
  'complete-fails':
    'Claim file: Complete fails with 500; nothing is completed and the Adjudicator note stays in its box.',
  'session-expired': 'Every data call fails with 401 after the refresh failed (N4).',
} as const;

export type MockScenario = keyof typeof MOCK_SCENARIOS;

export function isMockScenario(value: string): value is MockScenario {
  return Object.hasOwn(MOCK_SCENARIOS, value);
}

let current: MockScenario = 'default';

export function getMockScenario(): MockScenario {
  return current;
}

/** Sets the scenario. An empty value means "default"; an unknown value is an error. */
export function setMockScenario(value: string): void {
  const name = value.trim() === '' ? 'default' : value.trim();
  if (!isMockScenario(name)) {
    throw new Error(
      `Unknown mock scenario "${name}". Use one of: ${Object.keys(MOCK_SCENARIOS).join(', ')}.`,
    );
  }
  current = name;
}
