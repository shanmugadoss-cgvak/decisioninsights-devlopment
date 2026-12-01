import { CircleCheck, Lock, TriangleAlert, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ReflectionSummary } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';
import {
  noticeId,
  pickNotice,
  type LocalNotice,
  type NoticeChoice,
  type NoticeTone,
} from '../noticeMessages';

const TONES: Record<NoticeTone, { box: string; icon: string }> = {
  lock: { box: 'border-cf-red-200 bg-cf-red-50 text-cf-red-800', icon: 'bg-cf-red-600' },
  audit: { box: 'border-cf-blue-200 bg-cf-blue-50 pl-3 text-cf-blue-900', icon: '' },
  success: {
    box: 'border-green-line bg-[image:var(--pv-cf-success-bg)] text-green-strong',
    icon: 'bg-green',
  },
  warning: { box: 'border-cf-amber-200 bg-cf-amber-50 text-cf-amber-800', icon: 'bg-cf-amber-600' },
};

/**
 * Notice centre, right of the top bar (DI-FR-SH-04; prototype `[data-notice-center]`,
 * app-new.css 9636–9674): one message at a time, in priority order. One line, cut off with
 * an ellipsis; the full text shows on hover and on keyboard focus (the prototype only had a
 * mouse `title`, WCAG 1.4.13). Each message can be closed with ✕ and returns when it changes.
 */
export function NoticeCentre({
  reflection,
  local = null,
}: {
  readonly reflection: ReflectionSummary | undefined;
  readonly local?: LocalNotice | null;
}) {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [tipOpen, setTipOpen] = useState(false);
  const choice = pickNotice(reflection, local);
  const visible = choice && noticeId(choice) !== dismissed ? choice : null;

  const content = visible ? describe(visible) : null;
  const tone = content ? TONES[content.tone] : null;

  function describe(notice: NoticeChoice): { tone: NoticeTone; text: string } {
    if (notice.kind === 'local') return { tone: notice.notice.tone, text: notice.notice.text };
    if (notice.kind === 'lock') {
      return { tone: 'lock', text: t(`claimFile.notices.lock.${notice.status}`) };
    }
    return {
      tone: 'audit',
      text: t('claimFile.notices.withTime', {
        text: t(`claimFile.notices.audit.${notice.action}`),
        when: formatDateTime(notice.at),
      }),
    };
  }

  const Icon =
    content?.tone === 'lock' ? Lock : content?.tone === 'warning' ? TriangleAlert : CircleCheck;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t('claimFile.notices.label')}
      className="flex max-w-[min(620px,44vw)] min-w-0 justify-end gap-2"
    >
      {visible && content && tone && (
        // Focusable so keyboard users can reach the full text (WCAG 2.1.1, 1.4.13); the
        // mouse handlers only show and hide that same text.
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          onMouseEnter={() => {
            setTipOpen(true);
          }}
          onMouseLeave={() => {
            setTipOpen(false);
          }}
          onFocus={() => {
            setTipOpen(true);
          }}
          onBlur={() => {
            setTipOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setTipOpen(false);
          }}
          className={cn(
            'relative flex max-w-full min-w-0 items-center gap-2 rounded-pill border py-[5px] pr-3 pl-1.5 text-xs leading-[1.3] font-semibold focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
            tone.box,
          )}
        >
          {content.tone !== 'audit' && (
            <span
              aria-hidden="true"
              className={cn(
                'grid size-[22px] flex-none place-items-center rounded-full text-text-inverse [&_svg]:size-3',
                tone.icon,
              )}
            >
              <Icon />
            </span>
          )}
          <span className="min-w-0 truncate">{content.text}</span>
          <button
            type="button"
            aria-label={t('claimFile.notices.dismiss')}
            onClick={() => {
              setDismissed(noticeId(visible));
              setTipOpen(false);
            }}
            className="grid size-5 flex-none cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-current opacity-70 hover:opacity-100 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3"
          >
            <X aria-hidden="true" />
          </button>
          {tipOpen && (
            <span
              aria-hidden="true"
              className="absolute top-full right-0 z-30 mt-2 w-max max-w-[min(440px,80vw)] rounded-sm bg-navy-900 px-3 py-2 text-xs leading-[1.45] font-medium whitespace-normal text-text-inverse shadow-lg"
            >
              {content.text}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
