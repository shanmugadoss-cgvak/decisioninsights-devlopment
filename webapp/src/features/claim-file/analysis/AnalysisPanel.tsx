import { lazy, Suspense, useState } from 'react';
import type { Issue } from '@/types/models';
import { useIssueAnalysis } from '../hooks/useClaim';
import { AnalysisBriefing } from './AnalysisBriefing';
import type { TraceTarget } from './analysisRules';

// The drawer's code loads the first time a trace link is used (DI-FR-AN-13).
const TraceDrawer = lazy(() =>
  import('./TraceDrawer').then((module) => ({ default: module.TraceDrawer })),
);

/**
 * The Analysis tab of one issue (docs/03 §8): the briefing, loaded when the tab first opens,
 * and the trace drawer its links open.
 */
export function AnalysisPanel({
  claimId,
  issue,
  claimantName,
}: {
  readonly claimId: string;
  readonly issue: Issue;
  readonly claimantName: string;
}) {
  const analysis = useIssueAnalysis(claimId, issue.area);
  const [target, setTarget] = useState<TraceTarget | null>(null);
  const [used, setUsed] = useState(false);

  return (
    <>
      <AnalysisBriefing
        issueLabel={issue.label}
        analysis={analysis.data}
        error={analysis.error}
        onRetry={() => void analysis.refetch()}
        onOpen={(next) => {
          setUsed(true);
          setTarget(next);
        }}
      />
      {used && analysis.data && (
        <Suspense fallback={null}>
          <TraceDrawer
            analysis={analysis.data}
            target={target}
            claimantName={claimantName}
            onClose={() => {
              setTarget(null);
            }}
          />
        </Suspense>
      )}
    </>
  );
}
