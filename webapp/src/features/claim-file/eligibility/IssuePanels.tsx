import { Save, StickyNote } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@/components/ui/Button';
import { NOTE_MAX } from '@/types/api/claims';
import type { Issue, Note } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatConfidence, formatDateTime } from '@/utils/format';
import { confidenceTone, subIssueRule } from './issueRules';

const CONFIDENCE = {
  high: 'border-green-line bg-green-bg text-green-strong',
  medium: 'border-cf-amber-200 bg-cf-amber-50 text-cf-amber-800',
  low: 'border-cf-red-200 bg-cf-red-50 text-cf-red-800',
} as const;

const STATUS: Record<string, string> = {
  ESTABLISHED: 'border-green-line bg-green-bg text-green-strong',
  NOT_PROVIDED: 'border-cf-red-200 bg-cf-red-50 text-cf-red-800',
};

/** Facts (DI-FR-EL-08; prototype `.facts-table`, app-new.css 7483–7599, 7827–7831). */
export function FactsTable({ issue }: { readonly issue: Issue }) {
  const { t } = useTranslation();
  const head =
    'border-b border-line-soft bg-surface-subtle px-2.5 py-2 text-left text-[10px] leading-[1.5] font-bold tracking-[0.06em] whitespace-nowrap text-muted uppercase';
  const cell = 'border-b border-line-soft px-2.5 py-[9px] align-top leading-[1.5] text-text';
  return (
    <div className="mt-3.5 overflow-x-auto rounded-xs border border-line-soft bg-card shadow-xs">
      {/* mb-5: the prototype table keeps Pico's 20 px bottom margin inside its frame. */}
      <table
        aria-label={t('claimFile.eligibility.facts.label', { issue: issue.label })}
        className="mb-5 w-full min-w-[680px] border-collapse text-xs"
      >
        <thead>
          <tr>
            <th scope="col" className={head}>
              {t('claimFile.eligibility.facts.question')}
            </th>
            <th scope="col" className={head}>
              {t('claimFile.eligibility.facts.answer')}
            </th>
            <th scope="col" className={head}>
              {t('claimFile.eligibility.facts.remark')}
            </th>
            <th scope="col" className={head}>
              {t('claimFile.eligibility.facts.evidence')}
            </th>
            <th scope="col" className={cn(head, 'text-center')}>
              {t('claimFile.eligibility.facts.confidence')}
            </th>
          </tr>
        </thead>
        <tbody>
          {issue.facts.map((fact, index) => (
            <tr key={index} className="hover:[&>td]:bg-surface-subtle">
              <td className={cell}>{fact.question}</td>
              <td className={cn(cell, fact.answer === null && 'text-muted')}>
                {fact.answer ?? t('claimFile.eligibility.facts.missing')}
              </td>
              <td className={cell}>
                <span
                  className={cn(
                    'inline-flex items-center justify-center rounded-pill border px-2 py-[3px] text-[10px] leading-[15px] font-extrabold tracking-[0.03em] whitespace-nowrap',
                    STATUS[fact.status] ?? 'border-line bg-surface-subtle text-text-soft',
                  )}
                >
                  {fact.status}
                </span>
              </td>
              <td className={cn(cell, 'whitespace-nowrap')}>
                {fact.evidence ?? t('claimFile.eligibility.facts.missing')}
              </td>
              <td className={cn(cell, 'text-center align-middle')}>
                <span
                  className={cn(
                    'inline-flex min-w-12 items-center justify-center rounded-pill border px-2 py-[3px] text-[10px] leading-[15px] font-bold whitespace-nowrap',
                    fact.confidence === null
                      ? 'border-line bg-surface-subtle text-text-soft'
                      : CONFIDENCE[confidenceTone(fact.confidence)],
                  )}
                >
                  {formatConfidence(fact.confidence)}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Conclusion (DI-FR-EL-11; prototype `.issue-summary`, app-new.css 7977–8017, 9553–9557). */
export function IssueConclusion({ issue }: { readonly issue: Issue }) {
  const { t } = useTranslation();
  const view = subIssueRule(issue);
  const eyebrow =
    'text-[10px] leading-[1.2] font-bold tracking-[0.07em] text-cf-slate-500 uppercase';
  const heading =
    'm-0 mb-1.5 text-xs leading-[1.2] font-bold tracking-[0.05em] whitespace-nowrap text-cf-slate-700 uppercase';
  return (
    <div className="grid gap-2">
      {view.subtype.kind === 'subtype' && (
        <div className="mb-2.5 flex items-center gap-2.5">
          <span className={eyebrow}>{t('claimFile.eligibility.conclusion.subtype')}</span>
          <span className="inline-flex min-h-7 items-center gap-[7px] rounded-pill border border-cf-blue-200 bg-cf-blue-50 px-[11px] text-xs leading-[1.5] font-bold tracking-[0.005em] text-cf-blue-800 before:size-1.5 before:rounded-full before:bg-current before:shadow-[var(--pv-el-pill-dot-ring)] before:content-['']">
            {view.subtype.label}
          </span>
        </div>
      )}
      <span className={cn(eyebrow, 'mb-[7px]')}>
        {t('claimFile.eligibility.conclusion.summary')}
      </span>
      <strong className="mt-0.5 block text-body leading-[1.5] font-bold text-cf-slate-900">
        {issue.conclusion.headline}
      </strong>
      <p className="m-0 text-sm leading-[1.6] text-cf-slate-600">{issue.conclusion.text}</p>
      <div className="mt-3 grid gap-3.5 rounded-sm border border-cf-slate-200 bg-cf-slate-50 p-3.5">
        {/* mb-5: Pico's 20 px section margin in the prototype. */}
        <section className="mb-5">
          <h4 className={heading}>{t('claimFile.eligibility.conclusion.reason')}</h4>
          <p className="m-0 text-sm leading-[1.6] text-cf-slate-600">{issue.conclusion.reason}</p>
        </section>
        {issue.conclusion.keyFindings.length > 0 && (
          <section className="mb-5">
            <h4 className={heading}>{t('claimFile.eligibility.conclusion.keyFindings')}</h4>
            <ul className="m-0 grid list-disc gap-1.5 pl-[18px]">
              {issue.conclusion.keyFindings.map((finding) => (
                <li
                  key={finding.title}
                  className="mb-[5px] text-sm leading-[1.5] text-cf-slate-700"
                >
                  <strong className="font-bold">{finding.title}</strong> — {finding.detail}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

/**
 * Notes for one issue (DI-FR-EL-12; prototype `.issue-notes`, prototype-new.js 1610–1684,
 * app-new.css 7853–7892, 9939–9942). Up to 500 characters; an empty note isn't sent.
 */
export function IssueNotes({
  issue,
  notes,
  onSave,
}: {
  readonly issue: Issue;
  readonly notes: readonly Note[] | undefined;
  /** Left out on a read-only page: the note box is not shown. */
  readonly onSave?: ((text: string) => void) | undefined;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  const own = (notes ?? []).filter((note) => note.tag === issue.area);
  const emptyKey = (['ABLE', 'AVAILABLE', 'REFUSAL'] as const).find((area) => area === issue.area);

  const save = () => {
    const value = text.trim();
    if (value === '') {
      input.current?.focus();
      return;
    }
    onSave?.(value);
    setText('');
  };

  return (
    <div className="grid gap-3">
      {onSave && (
        <div className="flex items-start gap-2">
          <label htmlFor={inputId} className="sr-only">
            {t('claimFile.eligibility.notes.label', { issue: issue.label })}
          </label>
          <textarea
            ref={input}
            id={inputId}
            rows={1}
            maxLength={NOTE_MAX}
            value={text}
            placeholder={t('claimFile.eligibility.notes.placeholder', { issue: issue.label })}
            onChange={(event) => {
              setText(event.target.value);
            }}
            className="h-10 min-h-10 flex-1 resize-y rounded-xs border border-line bg-card px-3 py-[9px] text-sm leading-[1.4] text-text outline-none focus:border-brand-300 focus:shadow-[0_0_0_3px_var(--brand-50)]"
          />
          <button
            type="button"
            onClick={save}
            className={cn(
              buttonClasses.base,
              buttonClasses.primary,
              'h-10 min-h-10 gap-1.5 px-4 text-sm [&_svg]:size-3.5',
            )}
          >
            <Save aria-hidden="true" />
            {t('claimFile.eligibility.notes.save')}
          </button>
        </div>
      )}
      {own.length === 0 ? (
        // mb-3: the prototype keeps an empty notes list (and its 12 px gap) under this box.
        <div className="mb-3 flex flex-col items-center gap-1.5 rounded-sm border border-dashed border-line bg-surface-subtle p-[18px] text-center">
          <StickyNote aria-hidden="true" className="size-5 text-muted" />
          <strong className="text-sm leading-[1.5] text-text">
            {t('claimFile.eligibility.notes.emptyTitle')}
          </strong>
          <span className="text-[11px] leading-[1.5] text-muted">
            {t(`claimFile.eligibility.notes.empty.${emptyKey ?? 'other'}`)}
          </span>
        </div>
      ) : (
        <ul
          aria-label={t('claimFile.eligibility.notes.listLabel', { issue: issue.label })}
          className="m-0 grid list-none gap-2 p-0"
        >
          {own.map((note) => (
            <li
              key={note.id}
              className="grid grid-cols-[140px_1fr] gap-3 rounded-xs border border-line-soft px-3 py-2.5"
            >
              <small className="grid content-start gap-0.5">
                <strong className="text-[11px] font-bold tracking-[0.02em] text-text uppercase">
                  {note.authorName}
                </strong>
                <time dateTime={note.createdAt} className="text-[10px] text-muted">
                  {formatDateTime(note.createdAt)}
                </time>
              </small>
              <span className="text-sm leading-[1.5] break-words whitespace-pre-wrap text-text">
                {note.text}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
