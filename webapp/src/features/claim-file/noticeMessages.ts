/**
 * The notice centre shows one message at a time (DI-FR-SH-04; docs/03 §2.4–§2.5), in this
 * order: a Submit or Complete message → the adjudication lock reason → the last
 * reflection-question action with its date and time. Texts come from the i18n file; the
 * lock is derived from server state and never stored (docs/04 §7.3).
 */
import type { RqStatus, ReflectionState } from '@/types/models';

export type NoticeTone = 'lock' | 'audit' | 'success' | 'warning';

/** A message raised on this page (Submit / Complete, M10). */
export interface LocalNotice {
  readonly id: string;
  readonly tone: 'success' | 'warning';
  readonly text: string;
  /** A green message clears after this many milliseconds; an amber one stays. */
  readonly ms?: number;
}

export type NoticeChoice =
  | { readonly kind: 'local'; readonly notice: LocalNotice }
  | { readonly kind: 'lock'; readonly status: LockTextKey }
  | { readonly kind: 'audit'; readonly action: AuditAction; readonly at: string };

/** Lock texts per status (docs/03 §2.5; prototype updateAdjudicationLock, 2111–2146). */
export const LOCK_TEXT_KEYS = ['need_review', 'sent', 'deadline_expired', 'handled'] as const;
export type LockTextKey = (typeof LOCK_TEXT_KEYS)[number];

/** Last reflection-question actions with a message (prototype updateAuditDisplays). */
export const AUDIT_ACTIONS = [
  'sent',
  'handled',
  'proceeded',
  'received',
  'deadline_expired',
  'follow_up',
  'closed_deadline',
  'closed_call_window',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

function lockKey(status: RqStatus): LockTextKey {
  return (LOCK_TEXT_KEYS as readonly string[]).includes(status)
    ? (status as LockTextKey)
    : 'need_review';
}

function isAuditAction(value: string): value is AuditAction {
  return (AUDIT_ACTIONS as readonly string[]).includes(value);
}

/** Picks the one message to show, or null when there is nothing to say. */
export function pickNotice(
  reflection: ReflectionState | undefined,
  local: LocalNotice | null,
): NoticeChoice | null {
  if (local) return { kind: 'local', notice: local };
  if (!reflection) return null;
  if (reflection.locked) return { kind: 'lock', status: lockKey(reflection.status) };
  const audit = reflection.lastAudit;
  if (audit && isAuditAction(audit.action))
    return { kind: 'audit', action: audit.action, at: audit.at };
  return null;
}

/** A stable identity, so a closed message comes back only when it changes. */
export function noticeId(choice: NoticeChoice): string {
  if (choice.kind === 'local') return `local:${choice.notice.id}`;
  if (choice.kind === 'lock') return `lock:${choice.status}`;
  return `audit:${choice.action}:${choice.at}`;
}
