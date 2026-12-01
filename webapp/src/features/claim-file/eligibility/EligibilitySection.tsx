import { BadgeCheck } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/feedback/Skeleton';
import type { Issue } from '@/types/models';
import { SectionCard } from '../layout/SectionCard';
import { IssueCard, type IssueTab } from './IssueCard';

/**
 * Eligibility Recommendation (DI-FR-EL-01, -07, -13; prototype claim-file-process-new.html
 * 259–272). Opens with every issue closed; each issue remembers its tab while the page is
 * open, also after collapsing it.
 */
export function EligibilitySection({
  issues,
  renderPanel,
}: {
  readonly issues: readonly Issue[] | undefined;
  readonly renderPanel: (issue: Issue, tab: IssueTab) => ReactNode;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(true);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [tabs, setTabs] = useState<Readonly<Record<string, IssueTab>>>({});

  return (
    <SectionCard
      id="eligibility"
      icon={BadgeCheck}
      iconBackground="var(--pv-el-icon)"
      iconClassName="shadow-[var(--pv-el-icon-shadow)]"
      title={t('claimFile.eligibility.title')}
      subtitle={t('claimFile.eligibility.subtitle')}
      expanded={expanded}
      onToggle={() => {
        setExpanded((value) => !value);
      }}
      // The prototype's Collapse keeps a 19 px top margin here, so the header is 68 px tall.
      headerClassName="min-h-[68px] bg-[image:var(--pv-el-header-bg)]"
    >
      <div className="flex flex-col bg-card p-3">
        {!issues ? (
          <div aria-busy="true" className="grid gap-6">
            <span className="sr-only">{t('common.loading')}</span>
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="flex min-h-[44px] items-center gap-3 rounded-md border border-cf-slate-200 px-3"
              >
                <Skeleton className="size-4 rounded-full" />
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-36 rounded-pill" />
                <Skeleton className="h-5 w-48 rounded-pill" />
              </div>
            ))}
          </div>
        ) : (
          issues.map((issue) => (
            <IssueCard
              key={issue.area}
              issue={issue}
              open={open.has(issue.area)}
              onToggle={() => {
                setOpen((previous) => {
                  const next = new Set(previous);
                  if (next.has(issue.area)) next.delete(issue.area);
                  else next.add(issue.area);
                  return next;
                });
              }}
              tab={tabs[issue.area] ?? 'facts'}
              onTab={(tab) => {
                setTabs((previous) => ({ ...previous, [issue.area]: tab }));
              }}
              renderPanel={(tab) => renderPanel(issue, tab)}
            />
          ))
        )}
      </div>
    </SectionCard>
  );
}
