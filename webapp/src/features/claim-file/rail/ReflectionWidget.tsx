import * as RadixPopover from '@radix-ui/react-popover';
import {
  Check,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  Clock,
  CornerDownRight,
  Eye,
  Inbox,
  MessageCircleQuestion,
  MessageSquareReply,
  Paperclip,
  PhoneCall,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ReflectionState, RqQuestion } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDateTime, initialsOf } from '@/utils/format';
import { howProceeded, widgetQuestions } from './railRules';
import { RailCount, railLink, RailWidget } from './RailWidget';
import { RailSkeleton } from './TimelineWidget';

const CLOSE_DELAY_MS = 220;

/**
 * Reflection Questions (docs/03 §12; DI-FR-RL-04 … 07; prototype claim-file-process-new.html
 * 900–916; prototype-new.js 1800–1850, 2025–2046, 2826–2912). The questions follow the
 * reflection step; an Answered badge opens the answer.
 */
export function ReflectionWidget({
  reflection,
  onReview,
}: {
  readonly reflection: ReflectionState | undefined;
  /** Review Reflection Questions: opens the step in Decision; absent on a read-only page. */
  readonly onReview?: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const items = reflection ? widgetQuestions(reflection) : [];
  const how = reflection ? howProceeded(reflection) : null;
  return (
    <RailWidget
      icon={MessageCircleQuestion}
      title={t('claimFile.rail.reflection.title')}
      count={
        reflection && (
          <RailCount title={t('claimFile.rail.reflection.countTitle')}>{items.length}</RailCount>
        )
      }
      subtitle={t('claimFile.rail.reflection.subtitle')}
      name={t('claimFile.rail.reflection.name')}
      footer={
        !reflection ? null : how ? (
          <div className="flex min-h-[38px] items-center justify-between gap-2.5 border-t border-line-soft bg-card px-3.5 text-[11px]">
            <span className="font-bold text-cf-slate-500">
              {t('claimFile.rail.reflection.howProceeded')}
            </span>
            <strong className="truncate font-extrabold text-navy-900">
              {t(`claimFile.rail.reflection.how.${how}`)}
            </strong>
          </div>
        ) : onReview ? (
          <button type="button" onClick={onReview} className={railLink}>
            {t('claimFile.rail.reflection.review')}
            <ChevronRight aria-hidden="true" />
          </button>
        ) : null
      }
    >
      {!reflection ? (
        <RailSkeleton rows={2} />
      ) : (
        <div className="px-[13px] pt-1 pb-2">
          {items.length === 0 ? (
            <div className="grid place-items-center gap-1.5 rounded-sm border border-dashed border-line bg-surface-subtle px-4 py-7 text-center">
              <span className="grid size-9 place-items-center rounded-full bg-brand-50 text-brand-600 [&_svg]:size-[18px]">
                <Inbox aria-hidden="true" />
              </span>
              <strong className="text-xs text-text">
                {t('claimFile.rail.reflection.emptyTitle')}
              </strong>
              <span className="text-[11px] leading-[1.4] text-muted">
                {t('claimFile.rail.reflection.emptyText')}
              </span>
            </div>
          ) : (
            <ul
              aria-label={t('claimFile.rail.reflection.listLabel')}
              className="m-0 grid max-h-[210px] [scrollbar-width:thin] [scrollbar-color:var(--brand-200)_transparent] list-none overflow-x-hidden overflow-y-auto p-0 pr-1"
            >
              {items.map(({ question, faded }) => (
                <QuestionItem key={question.id} question={question} faded={faded} />
              ))}
            </ul>
          )}
        </div>
      )}
    </RailWidget>
  );
}

const LEAD = {
  suggested: { icon: MessageCircleQuestion, className: 'bg-brand-50 text-brand-600' },
  sent: { icon: Clock, className: 'bg-[var(--pv-rail-sent-bg)] text-[var(--pv-rail-sent-icon)]' },
  answered: {
    icon: CircleCheck,
    className: 'bg-[var(--pv-rail-answered-bg)] text-[var(--pv-rail-answered-icon)]',
  },
} as const;

const badge =
  'inline-flex min-h-5 flex-none items-center gap-1 rounded-pill border py-0 pr-2 pl-1.5 text-[9.5px] leading-none font-extrabold tracking-[0.02em] not-italic [&_svg]:size-[11px]';

function QuestionItem({
  question,
  faded,
}: {
  readonly question: RqQuestion;
  readonly faded: boolean;
}) {
  const { t } = useTranslation();
  const lead = LEAD[question.state];
  const LeadIcon = lead.icon;
  return (
    <li
      {...(faded ? { 'data-dimmed': '' } : {})}
      className={cn(
        'grid grid-cols-[28px_minmax(0,1fr)] items-start gap-2.5 border-b border-line-soft py-2 first:pt-0.5 last:border-b-0',
        faded && 'pointer-events-none opacity-55',
      )}
    >
      <LeadIcon aria-hidden="true" className={cn('size-7 rounded-full p-1.5', lead.className)} />
      <span className="min-w-0">
        <strong className="block text-xs leading-[1.35] font-bold text-text">
          {question.text}
        </strong>
        <span className="mt-[5px] flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
          <em
            className={cn(
              'inline-flex min-h-5 flex-none items-center rounded-pill border px-[7px] text-[9px] font-bold not-italic',
              question.origin === 'ai'
                ? 'border-cf-blue-200 bg-cf-blue-50 text-cf-blue-700'
                : 'border-cf-amber-200 bg-cf-amber-100 text-cf-amber-800',
            )}
          >
            {t(`claimFile.rail.reflection.origin.${question.origin}`)}
          </em>
          {question.state === 'sent' && (
            <span
              className={cn(
                badge,
                'border-[var(--pv-rail-sent-line)] bg-[var(--pv-rail-sent-bg)] text-[var(--pv-rail-sent-text)]',
              )}
            >
              <Send aria-hidden="true" />
              {t('claimFile.rail.reflection.state.sent')}
            </span>
          )}
          {question.state === 'answered' && question.answer && (
            <AnswerBadge question={question} answer={question.answer} />
          )}
        </span>
      </span>
    </li>
  );
}

/**
 * The Answered badge and its answer (DI-FR-RL-05; prototype-new.js 2826–2912): hover or
 * keyboard focus shows it; a click (or Enter) keeps it open and moves focus into it so the
 * answer can be selected and copied; ✕, Esc or a click outside closes it and focus returns.
 */
function AnswerBadge({
  question,
  answer,
}: {
  readonly question: RqQuestion;
  readonly answer: NonNullable<RqQuestion['answer']>;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const badgeRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const call = answer.source === 'call';

  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  const show = () => {
    cancel();
    setOpen(true);
  };
  const hideSoon = () => {
    cancel();
    timer.current = window.setTimeout(() => {
      setOpen(false);
    }, CLOSE_DELAY_MS);
  };
  const close = (returnFocus: boolean) => {
    cancel();
    setOpen(false);
    setPinned(false);
    if (returnFocus) badgeRef.current?.focus();
  };

  useEffect(() => cancel, []);
  useEffect(() => {
    if (open && pinned) contentRef.current?.focus();
  }, [open, pinned]);

  const width = Math.min(640, Math.max(440, 380 + answer.text.length * 1.6));
  const edge = call ? 'bg-green' : 'bg-brand-600';
  return (
    <RadixPopover.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) close(pinned);
      }}
    >
      <RadixPopover.Anchor asChild>
        <button
          ref={badgeRef}
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={t('claimFile.rail.reflection.viewAnswer')}
          onMouseEnter={() => {
            if (!pinned) show();
          }}
          onMouseLeave={() => {
            if (!pinned) hideSoon();
          }}
          onFocus={(event) => {
            let keyboard = false;
            try {
              keyboard = event.currentTarget.matches(':focus-visible');
            } catch {
              keyboard = false;
            }
            if (keyboard && !pinned) show();
          }}
          onBlur={(event) => {
            if (!pinned && !contentRef.current?.contains(event.relatedTarget)) hideSoon();
          }}
          onClick={() => {
            show();
            setPinned(true);
          }}
          className={cn(
            badge,
            'cursor-pointer border-[var(--pv-rail-answered-line)] bg-[var(--pv-rail-answered-bg)] text-[var(--pv-rail-answered-text)] transition-[background,box-shadow,transform] hover:-translate-y-px hover:bg-[var(--pv-rail-answered-hover)] focus-visible:shadow-[var(--pv-rail-answered-ring)] focus-visible:outline-none aria-expanded:-translate-y-px aria-expanded:bg-[var(--pv-rail-answered-hover)] aria-expanded:shadow-[var(--pv-rail-answered-ring)]',
          )}
        >
          <Check aria-hidden="true" />
          {t('claimFile.rail.reflection.state.answered')}
          <Eye
            aria-hidden="true"
            className="ml-0.5 box-content size-3! border-l border-green-line pl-1 opacity-85"
          />
        </button>
      </RadixPopover.Anchor>
      <RadixPopover.Portal>
        <RadixPopover.Content
          ref={contentRef}
          role="dialog"
          aria-label={t('claimFile.rail.reflection.popover.label')}
          side="left"
          align="start"
          // The prototype puts the top 30 px above the badge's middle (prototype-new.js 2852).
          alignOffset={-20}
          sideOffset={14}
          collisionPadding={8}
          tabIndex={-1}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
          }}
          // The badge is an anchor, not a Radix trigger: a press on it is not "outside".
          onInteractOutside={(event) => {
            if (event.target instanceof Node && badgeRef.current?.contains(event.target))
              event.preventDefault();
          }}
          onMouseEnter={() => {
            cancel();
            setPinned(true);
          }}
          style={{ width: `min(${String(width)}px, calc(100vw - 16px))` }}
          className="z-[1200] animate-pop-in rounded-md border border-line bg-card shadow-[var(--pv-rail-pop-shadow)] focus-visible:outline-none"
        >
          <RadixPopover.Arrow width={14} height={7} className="fill-card" />
          <header className="flex items-center gap-2 pt-2.5 pr-2.5 pb-2 pl-3.5">
            <span
              className={cn(
                'inline-flex items-center gap-[5px] rounded-pill px-[9px] py-0.5 text-[11px] font-extrabold [&_svg]:size-[13px]',
                call ? 'bg-green-bg text-green-strong' : 'bg-brand-50 text-brand-700',
              )}
            >
              {call ? <PhoneCall aria-hidden="true" /> : <MessageSquareReply aria-hidden="true" />}
              {t(`claimFile.rail.reflection.popover.source.${answer.source}`)}
            </span>
            <time dateTime={answer.at} className="ml-auto text-[11px] text-muted tabular-nums">
              {formatDateTime(answer.at)}
            </time>
            <button
              type="button"
              aria-label={t('claimFile.rail.reflection.popover.close')}
              onClick={() => {
                close(true);
              }}
              className="ml-1 grid size-[26px] cursor-pointer place-items-center rounded-full border border-line bg-card p-0 text-muted hover:border-cf-red-300 hover:bg-cf-red-50 hover:text-cf-red-700 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3.5"
            >
              <X aria-hidden="true" />
            </button>
          </header>
          <div className="grid gap-2.5 px-3.5 pt-0.5 pb-3">
            <div className="grid grid-cols-[24px_minmax(0,1fr)] items-start gap-2.5">
              <span
                title={t('claimFile.rail.reflection.popover.question')}
                className="grid size-6 place-items-center rounded-xs border border-brand-200 bg-brand-50 text-brand-700 [&_svg]:size-3.5"
              >
                <CircleHelp aria-hidden="true" />
                <span className="sr-only">{t('claimFile.rail.reflection.popover.question')}</span>
              </span>
              <p className="m-0 mt-0.5 text-[13.5px] leading-[1.4] font-extrabold text-navy-900">
                {question.text}
              </p>
            </div>
            <div className="grid grid-cols-[24px_minmax(0,1fr)] items-start gap-2.5">
              <span
                title={t('claimFile.rail.reflection.popover.answer')}
                className={cn(
                  'grid size-6 place-items-center rounded-xs text-text-inverse [&_svg]:size-3.5',
                  edge,
                )}
              >
                <CornerDownRight aria-hidden="true" />
                <span className="sr-only">{t('claimFile.rail.reflection.popover.answer')}</span>
              </span>
              <div className="rounded-sm border border-line bg-cf-slate-50 px-3 py-2.5">
                <p className="m-0 text-md leading-[1.55] break-words whitespace-pre-wrap text-text select-text">
                  {answer.text}
                </p>
                {answer.documents.length > 0 && (
                  <div className="mt-2 border-t border-dashed border-cf-slate-300 pt-2">
                    <ul
                      aria-label={t('claimFile.rail.reflection.popover.uploaded')}
                      className="m-0 flex list-none flex-wrap gap-1.5 p-0"
                    >
                      {answer.documents.map((name) => (
                        <li
                          key={name}
                          className="inline-flex max-w-full items-center gap-[5px] rounded-lg bg-[var(--pv-rail-doc-bg)] px-[9px] py-[3px] text-xs font-bold text-cf-blue-800 [&_svg]:size-[13px] [&_svg]:flex-none"
                        >
                          <Paperclip aria-hidden="true" />
                          <span className="truncate">{name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
          <footer className="flex items-center gap-[9px] rounded-b-md border-t border-line-soft bg-[var(--pv-rail-pop-foot-bg)] px-3.5 py-[9px]">
            <span
              aria-hidden="true"
              className="grid size-7 flex-none place-items-center rounded-full border border-brand-200 bg-[image:var(--pv-cf-card-head-bg)] text-[10.5px] font-extrabold text-navy-900"
            >
              {initialsOf(answer.by)}
            </span>
            <span>
              <b className="block text-xs font-bold text-text">{answer.by}</b>
              <small className="block text-[11px] text-muted">
                {answer.onBehalfOf
                  ? t('claimFile.rail.reflection.popover.recordedBy', { name: answer.onBehalfOf })
                  : t('claimFile.rail.reflection.popover.claimant')}
              </small>
            </span>
          </footer>
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
