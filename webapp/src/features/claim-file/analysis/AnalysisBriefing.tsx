import type { LucideIcon } from 'lucide-react';
import { Check, Info, Route, ScanText, Sparkles } from 'lucide-react';
import { Fragment, useId, type ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { AppError } from '@/api';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Skeleton } from '@/components/feedback/Skeleton';
import type { AnalysisFact, IssueAnalysis } from '@/types/models';
import { cn } from '@/utils/cn';
import { confidenceTone } from '../eligibility/issueRules';
import { analysisSummary, findEvidence, type TraceTarget } from './analysisRules';
import { Confidence, sourceIcon, StatusPill } from './TraceCards';

/** A link that opens the trace drawer, with the prototype's ↗ (ai-analysis-brief.css 90–96). */
export const traceLink =
  "inline-flex cursor-pointer items-center gap-0.5 rounded-xs border-0 bg-transparent p-0 font-bold whitespace-nowrap text-cf-blue-800 after:ml-px after:text-[0.85em] after:content-['↗'] hover:underline focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none";
// family-name: so the class merger keeps font-bold (a bare font-[…] reads as a weight).
const idLink = 'font-[family-name:ui-monospace,SFMono-Regular,Menlo,monospace] text-[0.92em]';

/**
 * The Analysis tab of an issue: summary chips, Facts and Findings and Evidence (docs/03 §8.1;
 * DI-FR-AN-01 … 07, -13; prototype js/ai-analysis-brief.js 181–211). Every ID, evidence chip,
 * policy and Full trace opens the trace drawer.
 */
export function AnalysisBriefing({
  issueLabel,
  analysis,
  error,
  onRetry,
  onOpen,
}: {
  readonly issueLabel: string;
  readonly analysis: IssueAnalysis | undefined;
  readonly error: AppError | null;
  readonly onRetry: () => void;
  readonly onOpen: (target: TraceTarget) => void;
}) {
  const { t } = useTranslation();
  if (!analysis && error) return <ErrorState error={error} onRetry={onRetry} className="p-4" />;
  if (!analysis) return <BriefingSkeleton />;

  const summary = analysisSummary(analysis);
  const factLink = (ref: string) => (
    <button
      type="button"
      aria-label={t('claimFile.analysis.open.fact', { ref })}
      onClick={() => {
        onOpen({ kind: 'fact', id: ref });
      }}
      className={cn(traceLink, idLink)}
    >
      {ref}
    </button>
  );
  const policyLink = (id: string) => (
    <button
      type="button"
      aria-label={t('claimFile.analysis.open.policy', { id })}
      onClick={() => {
        onOpen({ kind: 'policy', id });
      }}
      className={cn(traceLink, idLink)}
    >
      {id}
    </button>
  );
  const sourceChip = (source: AnalysisFact['sources'][number]) => {
    const evidence = source.kind === 'document' ? findEvidence(analysis, source.ref) : undefined;
    const label =
      source.kind === 'conversation'
        ? t('claimFile.analysis.conversation')
        : (evidence?.source.short ?? source.ref);
    const Icon = sourceIcon(evidence ? evidence.source.type : 'conversation');
    return (
      <button
        key={`${source.kind}:${source.ref}`}
        type="button"
        aria-label={t('claimFile.analysis.open.source', { label })}
        onClick={() => {
          onOpen({ kind: source.kind === 'conversation' ? 'message' : 'evidence', id: source.ref });
        }}
        className="my-0.5 mr-1 inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-cf-slate-200 bg-cf-slate-50 px-1.5 py-px text-[11px] leading-[1.45] font-semibold whitespace-nowrap text-cf-slate-700 after:-ml-px after:text-[0.9em] after:font-bold after:text-cf-blue-800 after:content-['↗'] hover:border-cf-blue-200 hover:bg-cf-blue-50 hover:text-cf-blue-800 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-[11px] [&_svg]:text-cf-slate-500"
      >
        <Icon aria-hidden="true" />
        {label}
      </button>
    );
  };

  const th =
    'border-b border-cf-slate-200 bg-cf-slate-50 px-2 py-[7px] text-left text-[11px] font-extrabold tracking-[0.04em] whitespace-nowrap text-cf-slate-500 uppercase';
  const td =
    'border-b border-cf-slate-100 bg-card px-2 py-1.5 align-top text-[12.5px] font-medium text-cf-slate-900 [tr:last-child>&]:border-b-0';

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-2 text-[12.5px] leading-[1.45] font-medium text-cf-slate-900">
      <div className="flex flex-wrap gap-2">
        <Kpi
          icon={Sparkles}
          tone={
            analysis.confidence === null
              ? 'neutral'
              : confidenceTone(analysis.confidence) === 'high'
                ? 'ok'
                : 'warn'
          }
        >
          {t('claimFile.analysis.confidence')} <Confidence value={analysis.confidence} />
        </Kpi>
        <Kpi icon={Check} tone="ok">
          <Trans
            i18nKey="claimFile.analysis.established"
            values={{ established: summary.established, total: summary.facts }}
            components={[<b key="count" className="text-[13px]" />]}
          />
        </Kpi>
        <Kpi icon={Route} tone="trace">
          <Trans
            i18nKey="claimFile.analysis.findingsCited"
            values={{ findings: summary.findings, policies: summary.policies }}
            components={[
              <b key="findings" className="text-[13px]" />,
              <b key="policies" className="text-[13px]" />,
            ]}
          />
        </Kpi>
      </div>

      <BriefingSection
        icon={ScanText}
        tone="facts"
        title={t('claimFile.analysis.facts')}
        count={analysis.facts.length}
      >
        <table
          aria-label={t('claimFile.analysis.factsTable', { issue: issueLabel })}
          className="w-full border-collapse text-[12.5px]"
        >
          <thead>
            <tr>
              {(
                ['id', 'fact', 'finding', 'status', 'evidence', 'policy', 'confidence'] as const
              ).map((key) => (
                <th key={key} scope="col" className={th}>
                  {t(`claimFile.analysis.col.${key}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {analysis.facts.map((fact) => (
              <tr key={fact.ref}>
                <td className={td}>{factLink(fact.ref)}</td>
                <td className={cn(td, 'font-bold')}>{fact.question}</td>
                <td className={td}>
                  {fact.value}
                  {fact.note !== null && (
                    <div className="mt-0.5 flex items-center gap-1 text-[11.5px] text-cf-slate-500 [&_svg]:size-[13px] [&_svg]:flex-none">
                      <Info aria-hidden="true" /> {fact.note}
                    </div>
                  )}
                </td>
                <td className={td}>
                  <StatusPill status={fact.status} variant="table" />
                </td>
                <td className={td}>
                  {fact.sources.length > 0 ? (
                    fact.sources.map(sourceChip)
                  ) : (
                    <span className="text-cf-slate-500">{t('claimFile.analysis.none')}</span>
                  )}
                </td>
                <td className={td}>
                  {fact.policyIds.map((id, index) => (
                    <Fragment key={id}>
                      {index > 0 && <br />}
                      {policyLink(id)}
                    </Fragment>
                  ))}
                </td>
                <td className={td}>
                  <Confidence value={fact.confidence} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </BriefingSection>

      <BriefingSection
        icon={Route}
        tone="trace"
        title={t('claimFile.analysis.findings')}
        count={analysis.findings.length}
      >
        <table
          aria-label={t('claimFile.analysis.findingsTable', { issue: issueLabel })}
          className="w-full border-collapse text-[12.5px]"
        >
          <thead>
            <tr>
              {(
                [
                  'number',
                  'conclusion',
                  'relatedFacts',
                  'applicablePolicy',
                  'confidence',
                  'trace',
                ] as const
              ).map((key) => (
                <th key={key} scope="col" className={th}>
                  {t(`claimFile.analysis.col.${key}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {analysis.findings.map((finding) => (
              <tr key={finding.id}>
                <td className={cn(td, 'font-bold text-cf-slate-500')}>{finding.number}</td>
                <td className={cn(td, 'font-bold')}>{finding.title}</td>
                <td className={td}>
                  {finding.factRefs.map((ref, index) => (
                    <Fragment key={ref}>
                      {index > 0 && ', '}
                      {factLink(ref)}
                    </Fragment>
                  ))}
                </td>
                <td className={td}>{policyLink(finding.policyId)}</td>
                <td className={td}>
                  <Confidence value={finding.confidence} />
                </td>
                <td className={td}>
                  <button
                    type="button"
                    aria-label={t('claimFile.analysis.open.finding', { number: finding.number })}
                    onClick={() => {
                      onOpen({ kind: 'finding', id: finding.id });
                    }}
                    className={traceLink}
                  >
                    {t('claimFile.analysis.fullTrace')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </BriefingSection>
    </div>
  );
}

const KPI_TONE = {
  ok: 'border-[var(--pv-an-ok-line)] bg-cf-green-50 text-cf-green-700',
  warn: 'border-cf-amber-200 bg-cf-amber-50 text-cf-amber-700',
  trace: 'border-[var(--pv-an-cyan-line)] bg-[var(--pv-an-cyan-bg)] text-[var(--pv-an-cyan)]',
  neutral: 'border-cf-slate-200 bg-card text-cf-slate-900',
} as const;

/** A summary chip (ai-analysis-brief.css 81–87). The confidence inside keeps its own colour. */
function Kpi({
  icon: Icon,
  tone,
  children,
}: {
  readonly icon: LucideIcon;
  readonly tone: keyof typeof KPI_TONE;
  readonly children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1.5 text-xs font-bold [&>svg]:size-4',
        KPI_TONE[tone],
      )}
    >
      <Icon aria-hidden="true" className="flex-none" />
      {/* No wrapper: each piece of text is its own flex item, spaced by the gap as in the prototype. */}
      {children}
    </span>
  );
}

/** A briefing card with its heading and count (ai-analysis-brief.css 38–47). */
function BriefingSection({
  icon: Icon,
  tone,
  title,
  count,
  children,
}: {
  readonly icon: LucideIcon;
  readonly tone: 'facts' | 'trace';
  readonly title: string;
  readonly count: number;
  readonly children: ReactNode;
}) {
  const headingId = useId();
  return (
    // mb-5: Pico's 20 px section margin in the prototype.
    <section
      aria-labelledby={headingId}
      className="mb-5 rounded-sm border border-cf-slate-200 bg-card"
    >
      <header className="flex items-center gap-2 border-b border-cf-slate-200 px-3 py-2.5">
        <span
          className={cn(
            'grid size-[26px] flex-none place-items-center rounded-[7px] [&_svg]:size-3.5',
            tone === 'facts'
              ? 'bg-cf-blue-50 text-cf-blue-600'
              : 'bg-[var(--pv-an-cyan-bg)] text-[var(--pv-an-cyan)]',
          )}
        >
          <Icon aria-hidden="true" />
        </span>
        <h3 id={headingId} className="m-0 text-[13px] leading-[1.45] font-extrabold">
          {title}
        </h3>
        {/* app-new.css 1365 (.count) under ai-analysis-brief.css 41. */}
        <span className="ml-auto grid size-[27px] place-items-center rounded-pill border border-brand-200 bg-cf-slate-100 px-2 py-0.5 text-[11px] leading-[1.45] font-extrabold text-cf-slate-500">
          {count}
        </span>
      </header>
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

function BriefingSkeleton() {
  const { t } = useTranslation();
  return (
    <div aria-busy="true" className="grid gap-2">
      <span className="sr-only">{t('common.loading')}</span>
      <div className="flex gap-2">
        <Skeleton className="h-8 w-36 rounded-pill" />
        <Skeleton className="h-8 w-44 rounded-pill" />
        <Skeleton className="h-8 w-52 rounded-pill" />
      </div>
      {[0, 1].map((section) => (
        <div key={section} className="grid gap-2 rounded-sm border border-cf-slate-200 p-3">
          <Skeleton className="h-4 w-32" />
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-4 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}
