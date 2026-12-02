import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BriefcaseBusiness,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  LayoutList,
  MessagesSquare,
  Paperclip,
  ScanText,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { HoverTip } from '@/components/ui/HoverTip';
import type { Issue } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatConfidence } from '@/utils/format';
import { confidenceTone, subIssueRule } from './issueRules';

export type IssueTab = 'facts' | 'conversation' | 'documents' | 'analysis' | 'conclusion' | 'notes';
const TABS: readonly { key: IssueTab; icon: LucideIcon }[] = [
  { key: 'facts', icon: ScanText },
  { key: 'conversation', icon: MessagesSquare },
  { key: 'documents', icon: Paperclip },
  { key: 'analysis', icon: Sparkles },
  { key: 'conclusion', icon: LayoutList },
  { key: 'notes', icon: StickyNote },
];

/** Per-issue accent (app-new.css 7911–7916); Decision reuses it. */
export const ISSUE_ACCENT: Record<string, { row: string; icon: LucideIcon; iconColour: string }> = {
  ABLE: {
    row: 'border-l-[var(--pv-el-able-line)] bg-[image:var(--pv-el-able-bg)]',
    icon: Activity,
    iconColour: 'text-issue-able',
  },
  AVAILABLE: {
    row: 'border-l-[var(--pv-el-available-line)] bg-[image:var(--pv-el-available-bg)]',
    icon: CalendarCheck,
    iconColour: 'text-issue-available',
  },
  REFUSAL: {
    row: 'border-l-[var(--pv-el-refusal-line)] bg-[image:var(--pv-el-refusal-bg)]',
    icon: BriefcaseBusiness,
    iconColour: 'text-issue-refusal',
  },
};
export const OTHER_ACCENT = {
  row: 'border-l-cf-slate-300 bg-card',
  icon: Activity,
  iconColour: 'text-cf-slate-500',
};

const CONFIDENCE_CHIP = {
  high: 'border-green-line bg-green-bg text-green-strong',
  medium: 'border-orange-line bg-orange-bg text-orange',
  low: 'border-red-line bg-red-bg text-red-strong',
} as const;

const chip =
  'inline-flex flex-none items-center justify-center rounded-pill border px-[9px] py-px text-[10px] leading-[15px] font-bold tracking-[0.02em] whitespace-nowrap';
const combo =
  'inline-flex max-w-full min-w-0 items-center overflow-hidden rounded-pill border bg-card py-[3px] pr-1 pl-2.5 whitespace-nowrap';

/**
 * One eligibility issue (DI-FR-EL-02 … 07; prototype `.issue-card`,
 * claim-file-process-new.html 273–612; app-new.css 4772–4838, 7907–7970, 10180–10249,
 * 11329–11354). The whole row opens the issue, as in the prototype; its pills show their
 * details on hover and while the row has keyboard focus, and screen readers get them as the
 * row's description.
 */
export function IssueCard({
  issue,
  open,
  onToggle,
  tab,
  onTab,
  renderPanel,
}: {
  readonly issue: Issue;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly tab: IssueTab;
  readonly onTab: (tab: IssueTab) => void;
  readonly renderPanel: (tab: IssueTab) => ReactNode;
}) {
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  const describedBy = useId();
  const bodyId = useId();
  const tabsId = useId();
  const tabButtons = useRef(new Map<IssueTab, HTMLButtonElement>());
  const accent = ISSUE_ACCENT[issue.area] ?? OTHER_ACCENT;
  const Icon = accent.icon;
  const view = subIssueRule(issue);
  const confidence = formatConfidence(issue.confidence);
  const answer =
    issue.claimantAnswer === null
      ? null
      : t(issue.claimantAnswer ? 'claimFile.eligibility.yes' : 'claimFile.eligibility.no');
  const details = view.insufficientBasis
    ? t('claimFile.eligibility.detailsInsufficient', { confidence })
    : view.subtype.kind === 'subtype' && view.decision
      ? t('claimFile.eligibility.detailsSubtype', {
          decision: t(`claimFile.eligibility.${view.decision}`),
          subtype: view.subtype.label,
          confidence,
        })
      : t('claimFile.eligibility.detailsNoIssue', { confidence });

  const onTabKey = (event: KeyboardEvent, index: number) => {
    const last = TABS.length - 1;
    const target =
      event.key === 'ArrowRight'
        ? (index + 1) % TABS.length
        : event.key === 'ArrowLeft'
          ? (index + last) % TABS.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    const next = target === null ? undefined : TABS[target];
    if (!next) return;
    event.preventDefault();
    onTab(next.key);
    tabButtons.current.get(next.key)?.focus();
  };

  return (
    <article
      aria-label={issue.label}
      className="mb-2.5 overflow-hidden rounded-md border border-cf-slate-200 bg-card shadow-[var(--pv-el-card-shadow)] [&+article]:mt-3.5"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        aria-describedby={describedBy}
        onClick={onToggle}
        onFocus={(event) => {
          // Keyboard focus only (not a mouse click) shows the AI details.
          let keyboard = false;
          try {
            keyboard = event.currentTarget.matches(':focus-visible');
          } catch {
            keyboard = false;
          }
          setFocused(keyboard);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        className={cn(
          '@container grid min-h-[42px] w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto_0px] items-center gap-3 rounded-t-md border-0 border-l-4 px-3 text-left focus-visible:shadow-[inset_var(--focus-ring)] focus-visible:outline-none',
          accent.row,
          open && 'border-b border-b-cf-slate-200',
        )}
      >
        <span className="grid min-w-0 grid-cols-[17px_92px_150px_minmax(0,max-content)] items-center gap-x-1.5">
          <Icon aria-hidden="true" className={cn('size-[17px]', accent.iconColour)} />
          <HoverTip text={issue.label}>
            <strong className="truncate text-sm leading-[1.5] font-bold text-text">
              {issue.shortLabel}
            </strong>
          </HoverTip>
          {answer !== null ? (
            <HoverTip text={t('claimFile.eligibility.claimantTitle', { answer })}>
              <span
                className={cn(
                  combo,
                  'w-fit cursor-help gap-1.5 border-cf-slate-200 shadow-[var(--pv-el-combo-shadow)]',
                )}
              >
                <small className="mr-1.5 text-[10px] leading-[1.5] font-semibold text-cf-slate-500 after:content-[':']">
                  {t('claimFile.eligibility.claimantAnswer')}
                </small>
                <span
                  className={cn(
                    chip,
                    'min-w-[34px]',
                    issue.claimantAnswer
                      ? 'border-cf-green-200 bg-cf-green-soft text-[var(--pv-el-yes-text)]'
                      : 'border-cf-red-200 bg-cf-red-50 text-cf-red-800',
                  )}
                >
                  {answer}
                </span>
              </span>
            </HoverTip>
          ) : (
            <span />
          )}
          <HoverTip text={details} forceOpen={focused}>
            <span className={cn(combo, 'cursor-help gap-1 border-line shadow-xs')}>
              <small className="mr-0.5 text-[10px] leading-[1.5] font-semibold text-muted after:content-[':']">
                {/* "AI:" on a narrow card (app-new.css 11348–11352). */}
                <span className="@max-[700px]:hidden">
                  {t('claimFile.eligibility.aiRecommendation')}
                </span>
                <span className="hidden @max-[700px]:inline">
                  {t('claimFile.eligibility.aiShort')}
                </span>
              </small>
              {view.insufficientBasis ? (
                <span
                  className={cn(
                    chip,
                    'min-w-0 flex-[0_1_auto] truncate border-line bg-surface-subtle text-text-soft',
                  )}
                >
                  {t('claimFile.eligibility.insufficient')}
                </span>
              ) : (
                <>
                  {view.decision && (
                    <span
                      className={cn(
                        chip,
                        view.decision === 'deny'
                          ? 'border-red-line bg-red-bg text-red-strong'
                          : 'border-green-line bg-green-bg text-green-strong',
                      )}
                    >
                      {t(`claimFile.eligibility.${view.decision}`)}
                    </span>
                  )}
                  <span
                    className={cn(
                      chip,
                      'block min-w-0 flex-[0_1_auto] truncate',
                      view.subtype.kind === 'subtype'
                        ? 'border-brand-200 bg-brand-50 text-brand-700'
                        : 'border-dashed border-line bg-surface-subtle text-muted',
                    )}
                  >
                    {view.subtype.kind === 'subtype'
                      ? view.subtype.label
                      : t('claimFile.eligibility.noIssue')}
                  </span>
                </>
              )}
              <span
                className={cn(
                  chip,
                  issue.confidence === null
                    ? 'border-line bg-surface-subtle text-text-soft'
                    : CONFIDENCE_CHIP[confidenceTone(issue.confidence)],
                )}
              >
                {confidence}
              </span>
            </span>
          </HoverTip>
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-[5px] rounded-pill border border-cf-slate-300 bg-card px-[11px] py-[5px] text-[11px] leading-none font-bold whitespace-nowrap text-cf-blue-800 shadow-[var(--pv-el-toggle-shadow)] [&_svg]:size-3.5',
            open && 'border-cf-blue-300 bg-cf-blue-50 text-cf-blue-700',
          )}
        >
          <span>
            {t(open ? 'claimFile.eligibility.showLess' : 'claimFile.eligibility.showMore')}
          </span>
          {open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
        </span>
      </button>
      {/* Outside the button, so it is read once as the row's description, not in its name. */}
      <span id={describedBy} hidden>
        {issue.label}.{' '}
        {answer !== null && `${t('claimFile.eligibility.claimantTitle', { answer })}. `}
        {details}
      </span>

      <div id={bodyId} hidden={!open} className="border-t border-line-soft bg-card">
        {open && (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-cf-slate-200 bg-[var(--pv-el-tabbar-bg)] px-4 py-3">
              <div
                role="tablist"
                aria-label={t('claimFile.eligibility.tabsLabel', { issue: issue.label })}
                className="contents"
              >
                {TABS.map(({ key, icon: TabIcon }, index) => {
                  const selected = tab === key;
                  const notes = key === 'notes';
                  return (
                    <button
                      key={key}
                      ref={(element) => {
                        if (element) tabButtons.current.set(key, element);
                      }}
                      type="button"
                      role="tab"
                      id={`${tabsId}-${key}`}
                      aria-selected={selected}
                      aria-controls={`${tabsId}-panel`}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => {
                        onTab(key);
                      }}
                      onKeyDown={(event) => {
                        onTabKey(event, index);
                      }}
                      className={cn(
                        'inline-flex min-h-9 cursor-pointer items-center gap-[7px] rounded-pill border border-cf-slate-200 bg-card px-4 py-2 text-sm leading-[1.5] font-medium text-cf-slate-500 shadow-[var(--pv-el-tab-shadow)] hover:border-cf-slate-300 hover:text-cf-slate-700 hover:shadow-[var(--pv-el-tab-hover-shadow)] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3.5',
                        selected &&
                          'border-cf-blue-600 font-bold text-cf-blue-800 shadow-[var(--pv-el-tab-active-shadow)] hover:border-cf-blue-600 hover:text-cf-blue-800 [&_svg]:text-brand-600',
                        notes &&
                          'ml-auto border-cf-blue-300 bg-cf-blue-50 font-bold text-cf-blue-700 shadow-[var(--pv-el-notes-tab-shadow)] hover:border-cf-blue-400 hover:bg-cf-blue-100 hover:text-cf-blue-700 [&_svg]:text-cf-blue-600',
                        notes &&
                          selected &&
                          'border-cf-blue-600 bg-cf-blue-600 text-text-inverse shadow-[var(--pv-el-notes-tab-active-shadow)] hover:border-cf-blue-600 hover:bg-cf-blue-600 hover:text-text-inverse [&_svg]:text-text-inverse',
                      )}
                    >
                      <TabIcon aria-hidden="true" />
                      {t(`claimFile.eligibility.tabs.${key}`)}
                    </button>
                  );
                })}
              </div>
              {tab === 'notes' && (
                <button
                  type="button"
                  aria-label={t('claimFile.eligibility.closeNotes')}
                  title={t('claimFile.eligibility.closeNotesTitle')}
                  onClick={() => {
                    onTab('facts');
                    tabButtons.current.get('facts')?.focus();
                  }}
                  className="grid size-9 cursor-pointer place-items-center rounded-full border border-cf-slate-300 bg-card text-cf-slate-600 shadow-[var(--pv-el-close-shadow)] transition-transform hover:scale-[1.06] hover:border-cf-red-300 hover:bg-cf-red-100 hover:text-cf-red-700 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-4"
                >
                  <X aria-hidden="true" />
                </button>
              )}
            </div>
            <div
              id={`${tabsId}-panel`}
              role="tabpanel"
              aria-labelledby={`${tabsId}-${tab}`}
              // Focusable so the keyboard can scroll a long panel (WCAG 2.1.1; APG tabs).
              tabIndex={0}
              className={cn(
                'max-h-[340px] [scrollbar-width:thin] [scrollbar-color:var(--pv-cf-slate-300)_transparent] overflow-y-auto bg-card focus-visible:shadow-[inset_var(--focus-ring)] focus-visible:outline-none',
                tab === 'analysis'
                  ? 'border-t border-cf-slate-200 p-3'
                  : 'px-[18px] pt-3.5 pb-[18px]',
                // The prototype's panels after the first carry a 1 px left line (app-new.css 4858).
                tab !== 'conclusion' && 'border-l border-line-soft',
              )}
            >
              {renderPanel(tab)}
            </div>
          </>
        )}
      </div>
    </article>
  );
}
