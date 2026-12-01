import { ChevronDown, FileText, FileX, TextSearch, User } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppError } from '@/api';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Skeleton } from '@/components/feedback/Skeleton';
import type { Turn, TurnFact } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatTimestamp } from '@/utils/format';
import {
  answersWithFacts,
  factCounts,
  isDimmed,
  isIssueArea,
  ISSUES,
  splitHighlights,
  type FactFilter,
} from './conversationRules';

/** Issue colours (app-new.css 10105): text, background, dot and highlight. */
const ISSUE_STYLE: Record<string, { text: string; dot: string; chipOn: string; mark: string }> = {
  ABLE: {
    text: 'text-issue-able',
    dot: 'bg-issue-able',
    chipOn: 'border-issue-able bg-issue-able-bg',
    mark: 'border-issue-able bg-issue-able-bg',
  },
  AVAILABLE: {
    text: 'text-issue-available',
    dot: 'bg-issue-available',
    chipOn: 'border-issue-available bg-issue-available-bg',
    mark: 'border-issue-available bg-issue-available-bg',
  },
  REFUSAL: {
    text: 'text-issue-refusal',
    dot: 'bg-issue-refusal',
    chipOn: 'border-issue-refusal bg-issue-refusal-bg',
    mark: 'border-issue-refusal bg-issue-refusal-bg',
  },
};
const OTHER = {
  text: 'text-cf-slate-600',
  dot: 'bg-cf-slate-400',
  chipOn: '',
  mark: 'border-cf-slate-400 bg-cf-slate-100',
};
const style = (issue: string) => ISSUE_STYLE[issue] ?? OTHER;

/**
 * Overview › Conversation (DI-FR-OV-11, -12; prototype claim-file-process-new.html 90–200,
 * prototype-new.js 1546–1604, app-new.css 8054–8093, 10105–10161, 10769–10785). The fact
 * lines are open by default (Design v1.3). Every text is rendered as text, never as HTML.
 */
export function ConversationTab({
  turns,
  error,
  onRetry,
  claimantName,
  variant = 'overview',
}: {
  readonly turns: readonly Turn[] | undefined;
  readonly error: AppError | null;
  readonly onRetry: () => void;
  readonly claimantName: string;
  /**
   * overview: issue chips and a sticky toolbar. issue: one issue's answers inside an
   * Eligibility issue (DI-FR-EL-09) — no chips, a plain toolbar and no issue tag on the facts,
   * as in the prototype (`.ev-toolbar.is-issue`, app-new.css 10219–10242).
   */
  readonly variant?: 'overview' | 'issue';
}) {
  if (!turns && error) return <ErrorState error={error} onRetry={onRetry} className="py-10" />;
  if (!turns) return <ConversationSkeleton />;
  return <Conversation turns={turns} claimantName={claimantName} variant={variant} />;
}

function ConversationSkeleton() {
  const { t } = useTranslation();
  return (
    <div aria-busy="true" className="grid gap-4 py-2">
      <span className="sr-only">{t('common.loading')}</span>
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className={cn('flex gap-2', index % 2 === 1 && 'flex-row-reverse')}>
          <Skeleton className="size-8 flex-none rounded-full" />
          <Skeleton className="h-12 w-3/5 rounded-[12px]" />
        </div>
      ))}
    </div>
  );
}

function Conversation({
  turns,
  claimantName,
  variant,
}: {
  readonly turns: readonly Turn[];
  readonly claimantName: string;
  readonly variant: 'overview' | 'issue';
}) {
  const issueView = variant === 'issue';
  const { t } = useTranslation();
  const answers = answersWithFacts(turns);
  const counts = factCounts(turns);
  const [filter, setFilter] = useState<FactFilter>('all');
  const [open, setOpen] = useState<ReadonlySet<string>>(
    () => new Set(answers.map((turn) => turn.id)),
  );

  if (turns.length === 0) {
    return <p className="m-0 py-6 text-sm text-muted">{t('claimFile.conversation.empty')}</p>;
  }

  const visible = answers.filter((turn) => !isDimmed(turn, filter));
  const allOpen = visible.length > 0 && visible.every((turn) => open.has(turn.id));
  const toggle = (id: string) => {
    setOpen((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  // Expand all / Collapse all act on the answers that aren't dimmed (prototype 1590–1601).
  const toggleAll = () => {
    setOpen((previous) => {
      const next = new Set(previous);
      for (const turn of visible) {
        if (allOpen) next.delete(turn.id);
        else next.add(turn.id);
      }
      return next;
    });
  };

  const chips: FactFilter[] = ['all', ...ISSUES];

  return (
    <>
      <div
        className={cn(
          'z-[2] mb-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-[var(--pv-cf-row-line)] bg-card',
          issueView ? 'justify-between pb-2' : 'sticky -top-2 -mx-3 -mt-2 px-3 py-2',
        )}
      >
        <span
          className={cn(
            'flex items-center gap-1.5 text-[12.5px] leading-[1.5] font-extrabold text-cf-slate-800 [&_svg]:size-[15px] [&_svg]:text-cf-blue-600',
            !issueView && 'flex-[1_0_100%] pr-[150px]',
          )}
        >
          <TextSearch aria-hidden="true" />
          {t('claimFile.conversation.title')}
          <small className="text-[11px] font-semibold text-cf-slate-500">
            {t('claimFile.conversation.summary', { facts: counts.all, answers: answers.length })}
          </small>
        </span>
        {!issueView && (
          <div
            role="group"
            aria-label={t('claimFile.conversation.filterLabel')}
            className="flex flex-wrap gap-1.5"
          >
            {chips.map((chip) => {
              const active = filter === chip;
              const issue = chip === 'all' ? null : style(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    // Choosing the active issue chip again shows all facts.
                    setFilter(active && chip !== 'all' ? 'all' : chip);
                  }}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-cf-slate-200 bg-card px-2.5 py-[3px] text-[11.5px] leading-[1.4] font-semibold text-cf-slate-600 hover:border-cf-slate-300 hover:bg-cf-slate-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
                    issue?.text,
                    active && 'font-bold',
                    active &&
                      chip === 'all' &&
                      'border-cf-blue-600 bg-cf-blue-50 text-cf-blue-800 hover:border-cf-blue-600 hover:bg-cf-blue-50',
                    active && issue?.chipOn,
                  )}
                >
                  {issue && (
                    <i aria-hidden="true" className={cn('size-[7px] rounded-full', issue.dot)} />
                  )}
                  {chip === 'all' ? t('claimFile.conversation.all') : t(`claimFile.issues.${chip}`)}{' '}
                  <span className="rounded-pill bg-cf-slate-200 px-1.5 text-[10.5px] leading-4 font-bold text-cf-slate-600">
                    {counts[chip]}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <button
          type="button"
          aria-pressed={allOpen}
          onClick={toggleAll}
          className="ml-auto cursor-pointer rounded-pill border border-cf-slate-200 bg-card px-3 py-[3px] text-xs leading-[1.4] font-bold text-cf-blue-800 hover:border-cf-blue-300 hover:bg-cf-blue-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
        >
          {allOpen
            ? t('claimFile.conversation.collapseAll')
            : t('claimFile.conversation.expandAll')}
        </button>
      </div>
      <ol aria-label={t('claimFile.conversation.label')} className="m-0 grid list-none gap-1 p-0">
        {turns.map((turn) => (
          <TurnLine
            key={turn.id}
            turn={turn}
            claimantName={claimantName}
            filter={filter}
            showIssueTag={!issueView}
            open={open.has(turn.id)}
            onToggle={() => {
              toggle(turn.id);
            }}
          />
        ))}
      </ol>
    </>
  );
}

function TurnLine({
  turn,
  claimantName,
  filter,
  showIssueTag,
  open,
  onToggle,
}: {
  readonly turn: Turn;
  readonly claimantName: string;
  readonly filter: FactFilter;
  readonly showIssueTag: boolean;
  readonly open: boolean;
  readonly onToggle: () => void;
}) {
  const { t } = useTranslation();
  const listId = useId();
  const claimant = turn.sender === 'claimant';
  const dimmed = claimant && isDimmed(turn, filter);
  const facts = filter === 'all' ? turn.facts : turn.facts.filter((fact) => fact.issue === filter);
  const dots = [...new Set(turn.facts.map((fact) => fact.issue))];

  return (
    <li
      // Dimmed answers are faded on purpose (DI-FR-OV-12); see docs/03 §17.3 for the contrast finding.
      data-dimmed={dimmed || undefined}
      className={cn(
        'grid items-start gap-2 py-0.5 transition-opacity duration-150',
        claimant ? 'grid-cols-[minmax(0,1fr)_36px]' : 'grid-cols-[36px_minmax(0,1fr)]',
        dimmed && 'opacity-40',
      )}
    >
      {!claimant && (
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-[11px] border border-brand-200 bg-linear-145 from-card to-[var(--pv-cf-ci-avatar-to)] text-xs leading-[1.5] font-extrabold tracking-[-0.04em] text-navy-900 shadow-xs"
        >
          CI
        </span>
      )}
      <div className={cn('min-w-0', claimant && 'text-right')}>
        <strong className="mr-1.5 text-xs leading-[1.2] font-bold text-text">
          {claimant ? claimantName : t('claimFile.conversation.assistant')}
        </strong>
        <span className="text-xs leading-[1.2] font-medium text-muted">
          <time dateTime={turn.at}>{formatTimestamp(turn.at)}</time>
        </span>
        <p
          className={cn(
            'mt-[3px] mb-0 max-w-[78%] border px-2.5 py-1.5 text-left text-md leading-[1.45] shadow-[var(--pv-cf-bubble-shadow)]',
            claimant
              ? 'ml-auto rounded-[12px_4px_12px_12px] border-cf-blue-200 bg-cf-blue-50 text-[var(--pv-cf-answer-text)]'
              : 'rounded-[4px_12px_12px_12px] border-cf-slate-200 bg-card text-text-soft',
          )}
        >
          {splitHighlights(turn.text, turn.highlights).map((part, index) =>
            part.issue === null ? (
              part.text
            ) : (
              <mark
                key={index}
                className={cn(
                  'bg-transparent text-inherit',
                  // Highlights show while the facts are open; other issues are muted by a chip.
                  open &&
                    (filter === 'all' || filter === part.issue) &&
                    cn('rounded-[4px] border-b-2 px-[3px]', style(part.issue).mark),
                )}
              >
                {part.text}
              </mark>
            ),
          )}
        </p>
        {claimant && turn.facts.length > 0 && (
          <div className="mt-1 flex flex-col items-end gap-1.5">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={listId}
              onClick={onToggle}
              className="inline-flex cursor-pointer items-center gap-[7px] rounded-[6px] border-0 bg-transparent py-0.5 pr-2 pl-1.5 text-[11.5px] leading-[1.5] font-semibold text-cf-slate-500 hover:bg-cf-slate-100 hover:text-cf-slate-800 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
            >
              <span aria-hidden="true" className="flex gap-[3px]">
                {dots.map((issue) => (
                  <i key={issue} className={cn('size-2 rounded-full', style(issue).dot)} />
                ))}
              </span>
              {t('claimFile.conversation.factsFound', { count: turn.facts.length })}
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  'size-[13px] transition-transform duration-150',
                  open && 'rotate-180',
                )}
              />
            </button>
            <ul
              id={listId}
              hidden={!open}
              className="m-0 w-fit max-w-[min(100%,820px)] list-none rounded-xs border border-cf-slate-200 bg-cf-slate-50 px-2.5 py-0.5 text-left"
            >
              {facts.map((fact, index) => (
                <FactLine key={index} fact={fact} showIssueTag={showIssueTag} />
              ))}
            </ul>
          </div>
        )}
      </div>
      {claimant && (
        <span
          aria-hidden="true"
          className="grid size-8 place-items-center rounded-full border border-brand-200 bg-linear-145 from-card to-brand-100 text-muted shadow-xs [&_svg]:size-[18px]"
        >
          <User />
        </span>
      )}
    </li>
  );
}

function FactLine({
  fact,
  showIssueTag,
}: {
  readonly fact: TurnFact;
  readonly showIssueTag: boolean;
}) {
  const { t } = useTranslation();
  const issue = style(fact.issue);
  // The "Conversation" source is not shown under an answer: it is implied (user, 2026-10-16).
  const sources = fact.sources.filter((source) => source.kind !== 'conversation');
  return (
    <li className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-dashed border-cf-slate-200 py-1 text-xs leading-[1.35] text-cf-slate-700 last:border-b-0">
      {showIssueTag && (
        <span className="inline-flex items-center gap-[5px] text-[11px] leading-[1.6] font-bold whitespace-nowrap text-cf-slate-600">
          <i aria-hidden="true" className={cn('size-[7px] rounded-full', issue.dot)} />
          {isIssueArea(fact.issue) ? t(`claimFile.issues.${fact.issue}`) : fact.issue}
        </span>
      )}
      <b className="font-bold text-cf-slate-900 after:content-[':']">{fact.label}</b>
      <span
        className={cn('font-medium text-cf-slate-600', fact.gap && 'font-semibold text-cf-red-700')}
      >
        {fact.value}
        {fact.gap && (
          <span className="ml-2 rounded-pill bg-cf-red-100 px-1.5 text-[9.5px] font-extrabold tracking-[0.03em] text-cf-red-700 uppercase">
            {t('claimFile.conversation.gap')}
          </span>
        )}
      </span>
      {sources.length > 0 && (
        <span className="ml-auto flex gap-1">
          {sources.map((source) => (
            <span
              key={source.name}
              title={t('claimFile.conversation.sourceTitle', { name: source.name })}
              className={cn(
                'inline-flex items-center gap-1 rounded-pill border pr-[7px] pl-[5px] text-[10px] leading-[18px] font-semibold whitespace-nowrap [&_svg]:size-[11px]',
                source.kind === 'none'
                  ? 'border-cf-red-200 bg-cf-red-50 text-cf-red-700'
                  : 'border-cf-amber-200 bg-[var(--pv-cf-doc-src-bg)] text-[var(--pv-cf-doc-src-text)]',
              )}
            >
              {source.kind === 'none' ? (
                <FileX aria-hidden="true" />
              ) : (
                <FileText aria-hidden="true" />
              )}
              {source.name}
            </span>
          ))}
        </span>
      )}
    </li>
  );
}
