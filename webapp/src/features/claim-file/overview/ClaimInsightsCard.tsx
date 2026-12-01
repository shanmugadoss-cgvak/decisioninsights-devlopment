import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  CircleCheck,
  CircleDot,
  CircleMinus,
  CircleSlash,
  Clock3,
  ClockAlert,
  Forward,
  ListChecks,
  Phone,
  ScanEye,
  Star,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/feedback/Skeleton';
import type { ClaimFile, QualityRating, RqStatus } from '@/types/models';
import { cn } from '@/utils/cn';
import { ReadinessMeter } from './ReadinessMeter';
import { Chip, SummaryCardHead, summaryCardClasses, type ChipTone } from './SummaryCard';

/** Current status chip (DI-FR-OV-04): grey at none, amber while some are decided, green when all are. */
export function statusTone(decided: number, total: number): ChipTone {
  if (decided === 0) return 'grey';
  return decided >= total ? 'green' : 'amber';
}

/** Reflection questions chip: the real status (the prototype always showed "Answered"). */
const RQ_CHIP: Record<RqStatus, { tone: ChipTone; icon: LucideIcon }> = {
  need_review: { tone: 'blue', icon: CircleDot },
  no_questions: { tone: 'grey', icon: CircleMinus },
  sent: { tone: 'amber', icon: Clock3 },
  deadline_expired: { tone: 'red', icon: ClockAlert },
  received: { tone: 'green', icon: CircleCheck },
  handled: { tone: 'green', icon: Phone },
  proceeded: { tone: 'grey', icon: Forward },
  closed: { tone: 'grey', icon: CircleSlash },
};

const QUALITY_TEXT = (score: number) =>
  score >= 4 ? 'text-cf-green-800' : score === 3 ? 'text-cf-amber-700' : 'text-cf-red-700';

function Row({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="col-span-full grid grid-cols-subgrid items-center gap-3 border-b border-dashed border-[var(--pv-cf-row-line)] py-[5px] last:border-b-0 @max-[383px]:gap-y-1">
      <dt className="text-sm leading-[1.5] font-semibold text-cf-slate-500">{label}</dt>
      <dd
        className={cn(
          'm-0 flex flex-wrap items-center gap-1.5 text-sm leading-[1.5] text-cf-slate-800 [&_b]:font-extrabold',
          className,
        )}
      >
        {children}
      </dd>
    </div>
  );
}

function Stars({ what, rating }: { what: string; rating: QualityRating }) {
  const { t } = useTranslation();
  return (
    <>
      <span
        role="img"
        aria-label={t('claimFile.insights.qualityAlt', {
          what,
          score: rating.score,
          label: rating.label,
        })}
        className="flex items-center gap-0.5"
      >
        {[1, 2, 3, 4, 5].map((index) => (
          <span
            key={index}
            aria-hidden="true"
            className={cn(
              'grid size-4 place-items-center [&_svg]:size-4',
              index <= rating.score
                ? 'text-cf-amber-400 [&_svg]:fill-current'
                : 'text-cf-slate-300',
            )}
          >
            <Star />
          </span>
        ))}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'flex items-baseline gap-[5px] text-sm font-extrabold',
          QUALITY_TEXT(rating.score),
        )}
      >
        {rating.label}
        <small className="text-[11px] font-semibold text-cf-slate-500">
          {t('claimFile.insights.outOf', { score: rating.score })}
        </small>
      </span>
    </>
  );
}

const Sep = () => (
  <span aria-hidden="true" className="text-cf-slate-300">
    ·
  </span>
);

/**
 * Claim Insights — "Key facts collected for this claim" (DI-FR-OV-03 … 05; prototype
 * `.ds-glance`, claim-file-process-new.html 216–227, app-new.css 9204–9289, 10091–10102).
 * Stacks each value under its label when the card is narrow (≤ 383 px), as the prototype.
 */
export function ClaimInsightsCard({
  claim,
  rqStatus,
}: {
  readonly claim: ClaimFile | undefined;
  readonly rqStatus: RqStatus | undefined;
}) {
  const { t } = useTranslation();
  const glance = claim?.glance;
  const missing = glance ? Math.max(0, glance.documentsRequired - glance.documentsReceived) : 0;

  return (
    <section
      aria-labelledby="claim-insights-title"
      className={cn(summaryCardClasses, '@container')}
    >
      <SummaryCardHead
        id="claim-insights-title"
        icon={ScanEye}
        title={t('claimFile.insights.title')}
        subtitle={t('claimFile.insights.subtitle')}
      />
      {!claim || !glance ? (
        <div aria-busy="true" className="grid gap-3 px-4 pt-3 pb-4">
          <span className="sr-only">{t('common.loading')}</span>
          {[0, 1, 2, 3, 4, 5, 6].map((index) => (
            <div key={index} className="grid grid-cols-[140px_1fr] items-center gap-3">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-4 w-40" />
            </div>
          ))}
        </div>
      ) : (
        <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3 px-4 pt-2.5 pb-3.5 @max-[383px]:grid-cols-[minmax(0,1fr)]">
          <Row label={t('claimFile.insights.reported')}>
            <Chip tone="blue" icon={Activity}>
              {glance.reportedCircumstance}
            </Chip>
          </Row>
          {glance.conversationQuality && (
            <Row label={t('claimFile.insights.conversationQuality')} className="gap-x-4">
              <Stars
                what={t('claimFile.insights.conversationQuality')}
                rating={glance.conversationQuality}
              />
              <span>
                <Trans
                  i18nKey="claimFile.insights.criticalFacts"
                  count={glance.criticalFacts}
                  components={[<b key="count" />]}
                />
                {glance.unresolvedFacts > 0 && (
                  <>
                    {' '}
                    <Sep />{' '}
                    <span className="font-bold text-cf-amber-700">
                      {t('claimFile.insights.unresolved', { count: glance.unresolvedFacts })}
                    </span>
                  </>
                )}
              </span>
            </Row>
          )}
          {glance.documentQuality && (
            <Row label={t('claimFile.insights.documentQuality')} className="gap-x-4">
              <Stars
                what={t('claimFile.insights.documentQuality')}
                rating={glance.documentQuality}
              />
            </Row>
          )}
          <Row label={t('claimFile.insights.currentStatus')}>
            <Chip
              tone={statusTone(claim.decidedCount, claim.issueCount)}
              icon={claim.decidedCount >= claim.issueCount ? CircleCheck : ListChecks}
              title={t('claimFile.insights.statusTitle', {
                count: claim.decidedCount,
                total: claim.issueCount,
              })}
            >
              <span>
                <Trans
                  i18nKey="claimFile.insights.statusChip"
                  count={claim.decidedCount}
                  values={{ total: claim.issueCount }}
                  components={[<b key="count" />]}
                />
              </span>
            </Chip>
          </Row>
          <Row label={t('claimFile.insights.documentsReceived')}>
            <span>
              <Trans
                i18nKey="claimFile.insights.docsReceived"
                values={{ received: glance.documentsReceived, required: glance.documentsRequired }}
                components={[<b key="received" />]}
              />
              {missing > 0 && (
                <>
                  {' '}
                  <Sep />{' '}
                  <span className="font-bold text-cf-red-700">
                    {t('claimFile.insights.missing', { count: missing })}
                  </span>
                </>
              )}
            </span>
          </Row>
          <Row label={t('claimFile.insights.reflection')}>
            {rqStatus ? (
              <Chip tone={RQ_CHIP[rqStatus].tone} icon={RQ_CHIP[rqStatus].icon}>
                {t(`claimFile.insights.rq.${rqStatus}`)}
              </Chip>
            ) : (
              <Skeleton className="h-5 w-24 rounded-pill" />
            )}
          </Row>
          <Row label={t('claimFile.insights.readiness')} className="flex-nowrap gap-2">
            <ReadinessMeter
              percent={claim.readiness.overallPercent}
              issues={claim.readiness.issues}
            />
          </Row>
        </dl>
      )}
    </section>
  );
}
