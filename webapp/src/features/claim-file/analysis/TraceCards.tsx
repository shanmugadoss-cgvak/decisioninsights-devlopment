import type { LucideIcon } from 'lucide-react';
import {
  Building2,
  CalendarCheck,
  Check,
  CircleDashed,
  CircleOff,
  ClipboardList,
  FileText,
  GitCompare,
  MessagesSquare,
  Scale,
  ScanText,
  Stethoscope,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type {
  AnalysisEvidence,
  AnalysisFact,
  AnalysisMessage,
  AnalysisPolicy,
  FactStatus,
  SourceType,
  TextRange,
} from '@/types/models';
import { cn } from '@/utils/cn';
import { formatConfidence, formatDate, formatTimestamp } from '@/utils/format';
import { confidenceTone } from '../eligibility/issueRules';
import { splitHighlights } from '../overview/conversationRules';

/*
 * Shared pieces of the Analysis tab and the trace drawer (prototype js/ai-analysis-brief.js
 * 132–179; css/ai-analysis-brief.css). All text is rendered as text; highlights are <mark>.
 */

const TONE = {
  high: 'text-cf-green-700',
  medium: 'text-cf-amber-700',
  low: 'text-cf-red-700',
} as const;

/** A whole-percent confidence, coloured by tone; "--" when unavailable (DI-FR-AN-01). */
export function Confidence({ value }: { readonly value: number | null }) {
  return (
    <span
      className={cn(
        'text-xs font-extrabold whitespace-nowrap',
        value === null ? 'text-cf-slate-500' : TONE[confidenceTone(value)],
      )}
    >
      {formatConfidence(value)}
    </span>
  );
}

export const STATUS_ICON: Record<FactStatus, LucideIcon> = {
  established: Check,
  partial: CircleDashed,
  disputed: GitCompare,
  missing: CircleOff,
};

const STATUS_TABLE: Record<FactStatus, string> = {
  established: 'border-[var(--pv-an-ok-line)] bg-cf-green-50 text-cf-green-700',
  partial: 'border-cf-amber-200 bg-cf-amber-50 text-cf-amber-700',
  disputed: 'border-cf-red-200 bg-cf-red-50 text-cf-red-700',
  missing: 'border-dashed border-cf-slate-300 bg-cf-slate-100 text-cf-slate-600',
};
const STATUS_SOFT: Record<FactStatus, string> = {
  established: 'bg-cf-green-100 text-cf-green-800',
  partial: 'bg-cf-amber-100 text-cf-amber-800',
  disputed: 'bg-cf-red-100 text-cf-red-700',
  missing: 'bg-cf-slate-100 text-cf-slate-600',
};

/** Status by icon and text, never colour alone (DI-FR-AN-03). */
export function StatusPill({
  status,
  variant,
}: {
  readonly status: FactStatus;
  /** table: the briefing's outlined uppercase pill; soft: the drawer's pill (app-new.css .hw-badge). */
  readonly variant: 'table' | 'soft';
}) {
  const { t } = useTranslation();
  const Icon = STATUS_ICON[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill leading-[1.45] whitespace-nowrap [&_svg]:size-[11px]',
        variant === 'table'
          ? cn(
              'border px-[7px] py-0.5 text-[10px] font-extrabold tracking-[0.03em] uppercase',
              STATUS_TABLE[status],
            )
          : cn('px-2 py-px text-[11px] font-bold', STATUS_SOFT[status]),
      )}
    >
      <Icon aria-hidden="true" />
      {t(`claimFile.analysis.status.${status}`)}
    </span>
  );
}

/** A small soft pill in the drawer: "contradicts", "supports", "partly supports". */
export function SoftTag({
  tone,
  children,
}: {
  readonly tone: 'ok' | 'warn' | 'bad';
  readonly children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-pill px-2 py-px text-[11px] leading-[1.45] font-bold whitespace-nowrap',
        tone === 'ok' && 'bg-cf-green-100 text-cf-green-800',
        tone === 'warn' && 'bg-cf-amber-100 text-cf-amber-800',
        tone === 'bad' && 'bg-cf-red-100 text-cf-red-700',
      )}
    >
      {children}
    </span>
  );
}

const SOURCE_ICON: Record<SourceType, LucideIcon> = {
  hospital: FileText,
  doctor: Stethoscope,
  work_search: ClipboardList,
  employer: Building2,
  schedule: CalendarCheck,
  other: FileText,
};
export const sourceIcon = (type: SourceType | 'conversation'): LucideIcon =>
  type === 'conversation' ? MessagesSquare : SOURCE_ICON[type];

/** Text with the relied-on words in <mark> (DI-FR-AN-11). */
export function Marked({
  text,
  highlights,
  markClassName,
}: {
  readonly text: string;
  readonly highlights: readonly TextRange[];
  readonly markClassName?: string;
}) {
  return (
    <>
      {splitHighlights(text, highlights).map((part, index) =>
        part.issue === null ? (
          part.text
        ) : (
          <mark
            key={index}
            className={cn(
              'rounded-[3px] bg-[var(--pv-an-mark)] px-0.5 text-inherit',
              markClassName,
            )}
          >
            {part.text}
          </mark>
        ),
      )}
    </>
  );
}

/** An id shown as plain text inside the drawer (nothing in the drawer opens another page). */
export function IdTag({ children }: { readonly children: ReactNode }) {
  return <span className="font-extrabold text-cf-blue-800">{children}</span>;
}

export const cardHeader =
  'mb-1.5 flex flex-wrap items-center gap-1.5 text-xs leading-[1.45] font-bold text-cf-slate-600 [&>svg]:size-3.5 [&>svg]:text-cf-blue-600';
const right = 'ml-auto text-[11.5px] font-medium text-cf-slate-500';
const snip = 'm-0 rounded-[6px] px-[9px] py-1.5 text-[13px] leading-[1.55] text-cf-slate-700';
const rel =
  'mt-1.5 flex flex-wrap items-center gap-1.5 text-[11.5px] leading-[1.45] text-cf-slate-500';

/** The frame of a card; `selected` outlines it as the picked trace step (DI-FR-AN-09). */
export function Card({
  tone = 'default',
  selected = null,
  children,
}: {
  readonly tone?: 'default' | 'bad';
  /** The "Selected ✕" tag, when this card is the selected step. */
  readonly selected?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border px-3 py-2.5 text-[12.5px] leading-[1.45]',
        tone === 'bad' ? 'border-cf-red-200 bg-cf-red-50' : 'border-cf-slate-200 bg-card',
        selected !== null &&
          'relative border-2 border-cf-blue-600 bg-[var(--pv-an-tint)] shadow-[var(--pv-an-selected-ring)]',
      )}
    >
      {selected}
      {children}
    </div>
  );
}

export function FactCard({
  fact,
  selected,
}: {
  readonly fact: AnalysisFact;
  readonly selected?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Card selected={selected}>
      <header className={cardHeader}>
        <ScanText aria-hidden="true" />
        {t('claimFile.analysis.drawer.factCard')} <IdTag>{fact.ref}</IdTag>
        <span className="ml-auto">
          <StatusPill status={fact.status} variant="soft" />
        </span>
      </header>
      <div className="mb-1 font-bold">{fact.question}</div>
      <div>{fact.value}</div>
      <div className={rel}>
        {t('claimFile.analysis.drawer.confidence')} <Confidence value={fact.confidence} />
      </div>
    </Card>
  );
}

export function MessageCard({
  message,
  claimantName,
  selected,
}: {
  readonly message: AnalysisMessage;
  readonly claimantName: string;
  readonly selected?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Card selected={selected}>
      <header className={cardHeader}>
        <MessagesSquare aria-hidden="true" />
        {t('claimFile.analysis.drawer.messageCard')} <IdTag>{message.id}</IdTag>
        <span className={right}>{formatTimestamp(message.at)}</span>
      </header>
      {message.asked !== null && (
        <div className="mb-1 text-xs text-cf-slate-500">
          <b>{t('claimFile.analysis.drawer.asked')}</b> {message.asked}
        </div>
      )}
      <blockquote className="m-0 rounded-r-[6px] border-l-[3px] border-[var(--pv-an-quote-line)] bg-[var(--pv-an-quote-bg)] px-[9px] py-1.5 text-[12.5px] font-normal text-cf-slate-900 italic">
        <Marked text={message.text} highlights={message.highlights} />
      </blockquote>
      <div className={rel}>{t('claimFile.analysis.drawer.verbatim', { name: claimantName })}</div>
    </Card>
  );
}

export function EvidenceCard({
  evidence,
  contradicts = false,
  selected,
}: {
  readonly evidence: AnalysisEvidence;
  readonly contradicts?: boolean;
  readonly selected?: ReactNode;
}) {
  const { t } = useTranslation();
  if (evidence.missing) {
    return (
      <Card tone="bad" selected={selected}>
        <header className={cardHeader}>
          <CircleOff aria-hidden="true" />
          {t('claimFile.analysis.drawer.evidenceCard')} {evidence.id}
        </header>
        <Trans
          i18nKey="claimFile.analysis.drawer.notOnFileCard"
          values={{ name: evidence.source.name, text: evidence.text }}
          components={[<b key="name" />]}
        />
      </Card>
    );
  }
  return (
    <Card selected={selected}>
      <header className={cardHeader}>
        <FileText aria-hidden="true" />
        {t('claimFile.analysis.drawer.evidenceCard')} <IdTag>{evidence.id}</IdTag>
        <span className={right}>{evidence.location}</span>
      </header>
      <div className="mb-1 font-bold">
        {evidence.fileName}
        {contradicts && (
          <>
            {' '}
            <SoftTag tone="bad">{t('claimFile.analysis.drawer.contradicts')}</SoftTag>
          </>
        )}
      </div>
      <div className={cn(snip, 'bg-cf-slate-50')}>
        <Marked text={evidence.text} highlights={evidence.highlights} />
      </div>
      {evidence.datedAt !== null && (
        <div className={rel}>
          {t('claimFile.analysis.drawer.dated', { date: formatDate(evidence.datedAt) })}
          {evidence.dateFlag !== null && (
            <span className="inline-flex items-center gap-[5px] font-bold text-cf-red-700">
              {t('claimFile.analysis.drawer.datedFlag', { flag: evidence.dateFlag })}
            </span>
          )}
        </div>
      )}
    </Card>
  );
}

export function PolicyCard({
  policy,
  selected,
}: {
  readonly policy: AnalysisPolicy;
  readonly selected?: ReactNode;
}) {
  return (
    <Card selected={selected}>
      <header className={cardHeader}>
        <Scale aria-hidden="true" />
        <IdTag>{policy.id}</IdTag>
        <span className={right}>{policy.chunk}</span>
      </header>
      <div className="mb-1 font-bold">
        {policy.title} <span className="font-medium text-cf-slate-500">{policy.section}</span>
      </div>
      <div className={cn(snip, 'bg-[var(--pv-an-policy-bg)]')}>
        <Marked
          text={policy.text}
          highlights={policy.highlights}
          markClassName="bg-[var(--pv-an-policy-mark)]"
        />
      </div>
    </Card>
  );
}
