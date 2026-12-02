import { ChevronDown, Sparkles } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { Issue } from '@/types/models';
import { cn } from '@/utils/cn';
import { ISSUE_ACCENT, OTHER_ACCENT } from '../eligibility/IssueCard';
import { subIssueRule } from '../eligibility/issueRules';

const pill =
  'inline-flex items-center justify-center rounded-pill border whitespace-nowrap leading-[1.5]';

/**
 * The issue rows of the Decision section (docs/03 §10.1; prototype claim-file-process-new.html
 * 722–800, app-new.css 9591–9592, 11369). M9 shows the row headers only; Show More opens the
 * later-step note until the per-issue decision is built (M10). The parent fades them while the
 * decision is locked; they can still be opened and read (docs/03 §2.5).
 */
export function LockedIssueRows({
  issues,
  onShowMore,
}: {
  readonly issues: readonly Issue[];
  readonly onShowMore: (issue: Issue) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      {issues.map((issue) => (
        <IssueRow
          key={issue.area}
          issue={issue}
          onShowMore={() => {
            onShowMore(issue);
          }}
          t={t}
        />
      ))}
    </>
  );
}

function IssueRow({
  issue,
  onShowMore,
  t,
}: {
  readonly issue: Issue;
  readonly onShowMore: () => void;
  readonly t: ReturnType<typeof useTranslation>['t'];
}) {
  const describedBy = useId();
  const accent = ISSUE_ACCENT[issue.area] ?? OTHER_ACCENT;
  const Icon = accent.icon;
  const view = subIssueRule(issue);
  const subtype = view.subtype.kind === 'subtype' ? view.subtype.label : null;
  const decision = subtype !== null && !view.insufficientBasis ? view.decision : null;

  return (
    <article
      aria-label={issue.label}
      className="mb-2.5 overflow-hidden rounded-md border border-cf-slate-200 bg-card shadow-[var(--pv-el-card-shadow)] [&+article]:mt-3.5"
    >
      <button
        type="button"
        aria-haspopup="dialog"
        aria-describedby={describedBy}
        onClick={onShowMore}
        className={cn(
          'grid min-h-[42px] w-full cursor-pointer grid-cols-[minmax(0,1fr)_78px_auto] items-center gap-3 rounded-t-md border-0 border-l-4 px-3 text-left focus-visible:shadow-[inset_var(--focus-ring)] focus-visible:outline-none',
          accent.row,
        )}
      >
        <span className="grid min-w-0 grid-cols-[17px_92px_112px_50px_minmax(0,max-content)] items-center gap-x-1.5 gap-y-[9px]">
          <Icon aria-hidden="true" className={cn('size-[17px]', accent.iconColour)} />
          <strong className="truncate text-sm leading-[1.5] font-bold text-text">
            {issue.shortLabel}
          </strong>
          <span
            className={cn(
              pill,
              'max-w-full min-w-0 justify-self-start px-2 py-1 shadow-[var(--pv-dec-combo-shadow)]',
              subtype !== null
                ? 'border-cf-slate-200 bg-card'
                : 'border-dashed border-cf-slate-200 bg-cf-slate-50',
            )}
          >
            <b
              className={cn(
                'truncate text-[11px] leading-[1.5]',
                subtype !== null
                  ? 'font-extrabold text-cf-blue-800'
                  : 'font-bold text-cf-slate-500',
              )}
            >
              {subtype ?? t('claimFile.eligibility.noIssue')}
            </b>
          </span>
          <span
            aria-hidden={decision === null || undefined}
            className={cn(
              pill,
              'justify-self-start border-line-soft px-2 py-1 text-[10px] font-bold',
              decision === 'deny'
                ? 'bg-cf-red-50 text-cf-red-800'
                : decision === 'allow'
                  ? 'bg-green-bg text-green-strong'
                  : 'invisible bg-cf-slate-50 text-cf-slate-500',
            )}
          >
            {decision === null
              ? t('claimFile.eligibility.noIssue')
              : t(`claimFile.eligibility.${decision}`)}
          </span>
          <span
            className={cn(
              pill,
              'gap-1 justify-self-start border-brand-200 bg-brand-50 px-[9px] py-0.5 text-[10.5px] font-bold text-brand-700',
            )}
          >
            <Sparkles aria-hidden="true" className={cn('size-[17px]', accent.iconColour)} />
            <span>{t('claimFile.decision.aiReasoning')}</span>
          </span>
        </span>
        <span
          className={cn(
            pill,
            'border-dashed border-cf-slate-300 bg-cf-slate-50 px-2.5 py-1 text-[10.5px] font-extrabold text-cf-slate-500',
          )}
        >
          {t('claimFile.decision.pending')}
        </span>
        <span className="inline-flex items-center gap-[5px] rounded-pill border border-cf-slate-300 bg-card px-[11px] py-[5px] text-[11px] leading-none font-bold whitespace-nowrap text-cf-blue-800 shadow-[var(--pv-el-toggle-shadow)] [&_svg]:size-3.5">
          <span>{t('claimFile.eligibility.showMore')}</span>
          <ChevronDown aria-hidden="true" />
        </span>
      </button>
      <span id={describedBy} hidden>
        {[
          subtype !== null && t('claimFile.decision.rowSubtype', { subtype }),
          decision !== null &&
            t('claimFile.decision.rowRecommendation', {
              decision: t(`claimFile.eligibility.${decision}`),
            }),
          t('claimFile.decision.rowPending'),
        ]
          .filter(Boolean)
          .join(' ')}
      </span>
    </article>
  );
}
