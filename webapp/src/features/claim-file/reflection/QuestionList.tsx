import { Check, MessageCircleQuestion, Trash2, User } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmPopover } from '@/components/ui/ConfirmPopover';
import { CALL_ANSWER_MAX } from '@/types/api/claims';
import type { RqQuestion } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';

/** The label column and row of the card body (prototype `.decision-rq-row`, app-new.css 9699–9702). */
export const rqRow =
  'grid grid-cols-[150px_minmax(0,1fr)] items-start gap-3 border-dashed border-cf-blue-100 py-2.5';
export const rqLabel = 'pt-[7px] text-[13px] leading-[1.5] font-semibold text-cf-blue-800';

/** "AI Generated" / "Adjudicator" (prototype `.rq-origin`). */
export function OriginBadge({ origin }: { readonly origin: RqQuestion['origin'] }) {
  const { t } = useTranslation();
  return (
    <em
      className={cn(
        'inline-flex items-center rounded-pill border px-2 py-[3px] text-[10px] leading-none font-bold whitespace-nowrap not-italic',
        origin === 'ai'
          ? 'border-cf-blue-200 bg-cf-blue-50 text-cf-blue-700'
          : 'border-cf-slate-200 bg-cf-slate-100 text-cf-slate-600',
      )}
    >
      {t(`claimFile.rail.reflection.origin.${origin}`)}
    </em>
  );
}

/**
 * The questions row (docs/03 §9.1 #5–#6; prototype `.rq-question-list`, app-new.css 6603–6911,
 * 10544, 10576). A read-only preview until Send to Claimant or Call Claimant is open; then tick
 * boxes, and a trash button on unsent questions the adjudicator added (red confirmation first).
 * In Call Claimant each ticked question gets a box for the claimant's answer (docs/03 §9.3 #10).
 */
export function QuestionList({
  questions,
  selectable,
  ticked,
  onTick,
  onRemove,
  busy,
  answers,
  divided = false,
}: {
  readonly questions: readonly RqQuestion[];
  readonly selectable: boolean;
  readonly ticked: ReadonlySet<string>;
  readonly onTick: (id: string, ticked: boolean) => void;
  readonly onRemove: (id: string) => void;
  readonly busy: boolean;
  /** Call Claimant: the typed answers; a box shows under each ticked question. */
  readonly answers?: {
    readonly values: Readonly<Record<string, string>>;
    readonly onChange: (id: string, text: string) => void;
  };
  /** A dashed line above, when the Call claimant row comes first. */
  readonly divided?: boolean;
}) {
  const { t } = useTranslation();
  const labelId = useId();
  return (
    <div className={cn(rqRow, divided && 'border-t')}>
      <span className={rqLabel} id={labelId}>
        {t('claimFile.reflection.questions')}
      </span>
      {questions.length === 0 ? (
        <p className="m-0 grid gap-0.5 pt-[7px] text-xs leading-[1.4]">
          <strong className="text-text">{t('claimFile.rail.reflection.emptyTitle')}</strong>
          <span className="text-muted">{t('claimFile.rail.reflection.emptyText')}</span>
        </p>
      ) : (
        <ul aria-labelledby={labelId} className="m-0 grid list-none gap-2.5 p-0 pr-1">
          {questions.map((question) => (
            <QuestionRow
              key={question.id}
              question={question}
              selectable={selectable}
              ticked={ticked.has(question.id)}
              onTick={(value) => {
                onTick(question.id, value);
              }}
              onRemove={() => {
                onRemove(question.id);
              }}
              busy={busy}
              answer={
                answers && selectable && ticked.has(question.id)
                  ? {
                      value: answers.values[question.id] ?? '',
                      onChange: (text: string) => {
                        answers.onChange(question.id, text);
                      },
                    }
                  : null
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function QuestionRow({
  question,
  selectable,
  ticked,
  onTick,
  onRemove,
  busy,
  answer,
}: {
  readonly question: RqQuestion;
  readonly selectable: boolean;
  readonly ticked: boolean;
  readonly onTick: (ticked: boolean) => void;
  readonly onRemove: () => void;
  readonly busy: boolean;
  readonly answer: { readonly value: string; readonly onChange: (text: string) => void } | null;
}) {
  const { t } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const id = `rq-${question.id}`;
  const removable =
    selectable && question.origin === 'adjudicator' && question.state === 'suggested';
  return (
    <li
      className={cn(
        'grid items-start gap-2.5 border-b border-dashed border-cf-blue-100 py-[7px] last:border-b-0',
        removable
          ? 'grid-cols-[18px_minmax(0,1fr)_auto_28px]'
          : 'grid-cols-[18px_minmax(0,1fr)_auto]',
      )}
    >
      {selectable ? (
        <span className="relative mt-px grid size-[18px] place-items-center">
          <input
            id={id}
            type="checkbox"
            checked={ticked}
            disabled={busy}
            onChange={(event) => {
              onTick(event.target.checked);
            }}
            className="peer size-[18px] cursor-pointer appearance-none rounded-[5px] border border-[var(--pv-rq-check-border)] bg-card shadow-[var(--shadow-xs)] checked:border-[var(--pv-rq-check-on)] checked:bg-[var(--pv-rq-check-on)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-70"
          />
          <Check
            aria-hidden="true"
            strokeWidth={3}
            className="pointer-events-none absolute hidden size-3 text-text-inverse peer-checked:block"
          />
        </span>
      ) : (
        <span aria-hidden="true" />
      )}
      {selectable ? (
        <label htmlFor={id} className="min-w-0 cursor-pointer">
          <strong className="block text-[13px] leading-[1.5] font-semibold text-cf-slate-900">
            {question.text}
          </strong>
        </label>
      ) : (
        <strong className="block min-w-0 text-[13px] leading-[1.5] font-semibold text-cf-slate-900">
          {question.text}
        </strong>
      )}
      <span className="mt-px inline-flex">
        <OriginBadge origin={question.origin} />
      </span>
      {removable && (
        <ConfirmPopover
          open={confirming}
          onOpenChange={setConfirming}
          danger
          icon={<Trash2 />}
          message={t('claimFile.reflection.removeConfirm')}
          onConfirm={() => {
            setConfirming(false);
            onRemove();
          }}
        >
          <button
            type="button"
            aria-label={t('claimFile.reflection.remove')}
            aria-haspopup="dialog"
            aria-expanded={confirming}
            disabled={busy}
            onClick={() => {
              setConfirming(true);
            }}
            className="grid size-7 cursor-pointer place-items-center rounded-[7px] text-muted hover:bg-[var(--pv-rq-remove-hover-bg)] hover:text-[var(--pv-rq-remove-hover)] focus-visible:bg-[var(--pv-rq-remove-hover-bg)] focus-visible:text-[var(--pv-rq-remove-hover)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none disabled:cursor-not-allowed [&_svg]:size-3.5"
          >
            <Trash2 aria-hidden="true" />
          </button>
        </ConfirmPopover>
      )}
      {answer && (
        // The prototype's response box (app-new.css 9131–9135, 9721): under the question text.
        <label className="col-start-2 col-end-[-1] mt-1 grid gap-[5px] text-[11px] leading-[1.5] font-bold tracking-[0.04em] text-cf-slate-600 uppercase">
          <span aria-hidden="true">{t('claimFile.reflection.call.response')}</span>
          <textarea
            value={answer.value}
            maxLength={CALL_ANSWER_MAX}
            rows={2}
            disabled={busy}
            aria-label={t('claimFile.reflection.call.responseFor', { question: question.text })}
            placeholder={t('claimFile.reflection.call.responsePlaceholder')}
            onChange={(event) => {
              answer.onChange(event.target.value);
            }}
            className="min-h-[60px] w-full resize-y rounded-[8px] border border-cf-slate-300 bg-card px-2.5 py-2 text-[12.5px] leading-[1.5] font-medium tracking-normal text-cf-slate-900 normal-case placeholder:text-muted focus:border-[var(--pv-rq-answer-focus)] focus:shadow-[var(--pv-rq-answer-focus-ring)] focus:outline-none"
          />
        </label>
      )}
    </li>
  );
}

/** A sent question, or one with its answer (prototype `.decision-rq-record .response-rq-item`, app-new.css 9746–9751). */
export function RecordItem({
  question,
  sentAt,
  closed,
}: {
  readonly question: RqQuestion;
  readonly sentAt: string | null;
  readonly closed: boolean;
}) {
  const { t } = useTranslation();
  const answer = question.answer;
  return (
    <li className="grid gap-1 border-b border-dashed border-cf-blue-100 py-2.5 last:border-b-0">
      <p className="m-0 flex flex-wrap items-center gap-1.5 text-[13px] leading-[1.5] font-bold text-cf-slate-900">
        <MessageCircleQuestion aria-hidden="true" className="size-[13px] text-cf-blue-600" />
        {question.text}
        <span className="ml-0.5 inline-flex items-center rounded-pill border border-cf-blue-200 bg-cf-blue-50 px-[7px] py-0.5 text-[10px] leading-[1.5] font-bold text-cf-blue-800">
          {t(`claimFile.rail.reflection.origin.${question.origin}`)}
        </span>
      </p>
      {answer ? (
        <>
          <p className="m-0 ml-[19px] text-[13px] leading-[1.6] whitespace-pre-wrap text-cf-slate-700">
            {answer.text}
          </p>
          <p className="m-0 ml-[19px] flex flex-wrap items-center gap-1.5 text-[11px] leading-[1.5] text-cf-slate-500">
            <span className="inline-flex items-center gap-1">
              <User aria-hidden="true" className="size-[11px]" />
              {answer.onBehalfOf
                ? t('claimFile.reflection.via', { by: answer.by, adjudicator: answer.onBehalfOf })
                : answer.by}
            </span>
            <span>{t('claimFile.reflection.answeredBy', { date: formatDateTime(answer.at) })}</span>
          </p>
        </>
      ) : (
        <p className="m-0 ml-[19px] flex flex-wrap items-center gap-1.5 text-[11px] leading-[1.5] text-cf-slate-500">
          {sentAt && (
            <span>{t('claimFile.reflection.sentAt', { date: formatDateTime(sentAt) })}</span>
          )}
          <span>
            {t(closed ? 'claimFile.reflection.windowClosed' : 'claimFile.reflection.viewOnly')}
          </span>
        </p>
      )}
    </li>
  );
}
