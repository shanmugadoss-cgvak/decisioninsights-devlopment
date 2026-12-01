import { describe, expect, it } from 'vitest';
import type { Flag } from '@/types/models';
import { noticeId, pickNotice } from './noticeMessages';
import { statusTone } from './overview/ClaimInsightsCard';
import { flagCounts, sortFlags } from './overview/flags';
import { readinessTone } from './overview/ReadinessMeter';

const flag = (id: string, severity: Flag['severity'], state: Flag['state'] = 'open'): Flag => ({
  id,
  severity,
  state,
  title: id,
  text: '',
  resolution: null,
});

describe('notice centre priority (DI-FR-SH-04)', () => {
  // The notice reads only status, lock and last action; the questions don't matter here.
  const questions = { suggested: [], rounds: [], howProceeded: null };
  const locked = { ...questions, status: 'need_review' as const, locked: true, lastAudit: null };
  const received = {
    ...questions,
    status: 'received' as const,
    locked: false,
    lastAudit: { action: 'received', at: '2026-09-04T13:30:00Z' },
  };

  it('shows a Submit / Complete message first, then the lock, then the last action', () => {
    const local = { id: 'done', tone: 'success' as const, text: 'Saved' };
    expect(pickNotice(locked, local)).toEqual({ kind: 'local', notice: local });
    expect(pickNotice(locked, null)).toEqual({ kind: 'lock', status: 'need_review' });
    expect(pickNotice(received, null)).toEqual({
      kind: 'audit',
      action: 'received',
      at: '2026-09-04T13:30:00Z',
    });
  });

  it('uses the status lock text, and the review text for other locked states', () => {
    expect(pickNotice({ ...locked, status: 'sent' }, null)).toMatchObject({ status: 'sent' });
    expect(pickNotice({ ...locked, status: 'received' }, null)).toMatchObject({
      status: 'need_review',
    });
  });

  it('shows nothing for an unknown action or before the data arrives', () => {
    expect(pickNotice({ ...received, lastAudit: { action: 'mystery', at: 'x' } }, null)).toBeNull();
    expect(pickNotice(undefined, null)).toBeNull();
  });

  it('gives each message a stable identity, so a closed one returns only when it changes', () => {
    expect(noticeId({ kind: 'lock', status: 'sent' })).toBe('lock:sent');
    expect(noticeId({ kind: 'audit', action: 'received', at: 'a' })).not.toBe(
      noticeId({ kind: 'audit', action: 'received', at: 'b' }),
    );
  });
});

describe('Attention Required order and counts (DI-FR-OV-06, -07)', () => {
  it('puts open flags first, then High → Medium → Low, then server order', () => {
    const sorted = sortFlags([
      flag('date', 'medium'),
      flag('availability', 'medium'),
      flag('employer', 'low'),
      flag('childcare', 'high'),
      flag('done', 'high', 'resolved'),
    ]);
    expect(sorted.map((item) => item.id)).toEqual([
      'childcare',
      'date',
      'availability',
      'employer',
      'done',
    ]);
  });

  it('counts open, resolved and no-resolution-needed flags', () => {
    expect(
      flagCounts([
        flag('a', 'high'),
        flag('b', 'low', 'resolved'),
        flag('c', 'low', 'no_resolution_needed'),
      ]),
    ).toEqual({ open: 1, resolved: 1, none: 1 });
  });
});

describe('colour rules', () => {
  it('current status: grey at none, amber while some, green when all (DI-FR-OV-04)', () => {
    expect(statusTone(0, 3)).toBe('grey');
    expect(statusTone(2, 3)).toBe('amber');
    expect(statusTone(3, 3)).toBe('green');
  });

  it('readiness: red below 60, amber 60–79, green from 80', () => {
    expect(readinessTone(59)).toBe('bad');
    expect(readinessTone(60)).toBe('warn');
    expect(readinessTone(79)).toBe('warn');
    expect(readinessTone(80)).toBe('ok');
  });
});
