import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { useAuth } from '@/app/auth/AuthContext';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Toast, type ToastMessage } from '@/components/feedback/Toast';
import { AppShell } from '@/components/layout/AppShell';
import type { Turn } from '@/types/models';
import { cn } from '@/utils/cn';
import { initialsOf } from '@/utils/format';
import {
  useAddNote,
  useClaimDocuments,
  useClaimFile,
  useClaimFlags,
  useClaimNotes,
  useConversation,
  useReflectionSummary,
  useResolveFlag,
} from '../hooks/useClaim';
import { AnalysisPanel } from '../analysis/AnalysisPanel';
import { EligibilitySection } from '../eligibility/EligibilitySection';
import { issueDocuments, issueTurns } from '../eligibility/issueRules';
import { FactsTable, IssueConclusion, IssueNotes } from '../eligibility/IssuePanels';
import { ClaimTopBar } from '../layout/ClaimTopBar';
import { NoticeCentre } from '../layout/NoticeCentre';
import { AttentionRequiredCard } from '../overview/AttentionRequiredCard';
import { ClaimInsightsCard } from '../overview/ClaimInsightsCard';
import { ConclusionTab } from '../overview/ConclusionTab';
import { ConversationTab } from '../overview/ConversationTab';
import { DocumentsTab } from '../overview/DocumentsTab';
import { OverviewSection } from '../overview/OverviewSection';

/**
 * Claim file — `/claims/:claimId` (docs/03 §5–§6; prototype claim-file-process-new.html).
 * Built section by section: M5 has the page layout, the top bar with the notice centre and
 * the Overview (summary and tabs); M6 adds Eligibility Recommendation and M7 its Analysis tab
 * with the trace drawer. The right rail (M8) and Decision (M10) are added in their steps.
 */
export function ClaimFilePage() {
  const { t } = useTranslation();
  const { claimId = '' } = useParams();
  const { user } = useAuth();
  const claim = useClaimFile(claimId);
  const reflection = useReflectionSummary(claimId);
  const flags = useClaimFlags(claimId);
  const documents = useClaimDocuments(claimId);
  const notes = useClaimNotes(claimId);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const resolve = useResolveFlag(claimId, {
    onFailed: () => {
      setToast((previous) => ({
        text: t('claimFile.attention.failed'),
        tone: 'error',
        id: (previous?.id ?? 0) + 1,
      }));
    },
  });

  const addNote = useAddNote(claimId, {
    onFailed: () => {
      setToast((previous) => ({
        text: t('claimFile.eligibility.notes.failed'),
        tone: 'error',
        id: (previous?.id ?? 0) + 1,
      }));
    },
  });

  useEffect(() => {
    document.title = t('claimFile.pageTitle');
  }, [t]);

  return (
    <AppShell>
      {({ sidebarCollapsed }) => (
        <>
          <ClaimTopBar
            claim={claim.data}
            sidebarCollapsed={sidebarCollapsed}
            notices={<NoticeCentre reflection={reflection.data} />}
          />
          <main
            className={cn(
              'mx-auto w-full px-2.5 pt-2.5 pb-16',
              !sidebarCollapsed && 'max-w-[1760px]',
            )}
          >
            {!claim.data && claim.error ? (
              <div className="rounded-lg border border-line-soft bg-card">
                <ErrorState error={claim.error} onRetry={() => void claim.refetch()} />
              </div>
            ) : (
              <div className="grid grid-cols-[minmax(0,1fr)_350px] items-start gap-3 max-[1250px]:grid-cols-[minmax(0,1fr)]">
                <div className="mb-5 min-w-0">
                  <OverviewSection
                    documentCount={documents.data?.length}
                    renderTab={(tab) =>
                      tab === 'conversation' ? (
                        <ConversationPanel
                          claimId={claimId}
                          claimantName={claim.data?.claimantName ?? ''}
                        />
                      ) : tab === 'documents' ? (
                        <DocumentsTab
                          documents={documents.data}
                          error={documents.error}
                          onRetry={() => void documents.refetch()}
                        />
                      ) : claim.data ? (
                        <ConclusionTab conclusion={claim.data.conclusion} />
                      ) : null
                    }
                    summary={
                      <div className="grid grid-cols-[1.15fr_1fr] items-stretch gap-3 max-[1000px]:grid-cols-[minmax(0,1fr)]">
                        <ClaimInsightsCard claim={claim.data} rqStatus={reflection.data?.status} />
                        <AttentionRequiredCard
                          flags={flags.data}
                          error={flags.error}
                          onRetry={() => void flags.refetch()}
                          onResolve={(flag, choice) => {
                            resolve.mutate({
                              flagId: flag.id,
                              outcome: choice.outcome,
                              ...(choice.note ? { note: choice.note } : {}),
                              optimistic: {
                                ...flag,
                                state: choice.outcome,
                                resolution: {
                                  note: choice.note === '' ? null : choice.note,
                                  byName: user?.name ?? '',
                                  byInitials: user?.initials ?? initialsOf(user?.name ?? ''),
                                  at: new Date().toISOString(),
                                },
                              },
                            });
                          }}
                        />
                      </div>
                    }
                  />
                  <EligibilitySection
                    issues={claim.data?.issues}
                    renderPanel={(issue, tab) => {
                      switch (tab) {
                        case 'facts':
                          return <FactsTable issue={issue} />;
                        case 'conversation':
                          return (
                            <ConversationPanel
                              claimId={claimId}
                              claimantName={claim.data?.claimantName ?? ''}
                              filter={(turns) => issueTurns(turns, issue)}
                            />
                          );
                        case 'documents':
                          return (
                            <DocumentsTab
                              documents={
                                documents.data ? issueDocuments(documents.data, issue) : undefined
                              }
                              error={documents.error}
                              onRetry={() => void documents.refetch()}
                            />
                          );
                        case 'analysis':
                          return (
                            <AnalysisPanel
                              claimId={claimId}
                              issue={issue}
                              claimantName={claim.data?.claimantName ?? ''}
                            />
                          );
                        case 'conclusion':
                          return <IssueConclusion issue={issue} />;
                        case 'notes':
                          return (
                            <IssueNotes
                              issue={issue}
                              notes={notes.data}
                              onSave={(text) => {
                                addNote.mutate({
                                  tag: issue.area,
                                  text,
                                  optimistic: {
                                    id: `pending-${String(Date.now())}`,
                                    tag: issue.area,
                                    text,
                                    authorName: user?.name ?? '',
                                    authorInitials: user?.initials ?? '',
                                    createdAt: new Date().toISOString(),
                                  },
                                });
                              }}
                            />
                          );
                      }
                    }}
                  />
                </div>
                {/* Right rail: Relevant Timeline, Document List, Reflection Questions, Notes (M8). */}
                <div aria-hidden="true" />
              </div>
            )}
          </main>
          <Toast message={toast} />
        </>
      )}
    </AppShell>
  );
}

/** Loads the conversation the first time its tab opens (docs/04 §7.1: on demand). */
function ConversationPanel({
  claimId,
  claimantName,
  filter,
}: {
  readonly claimId: string;
  readonly claimantName: string;
  /** One issue's answers inside Eligibility Recommendation (DI-FR-EL-09). */
  readonly filter?: (turns: Turn[]) => Turn[];
}) {
  const conversation = useConversation(claimId, true);
  return (
    <ConversationTab
      turns={conversation.data && filter ? filter(conversation.data) : conversation.data}
      error={conversation.error}
      onRetry={() => void conversation.refetch()}
      claimantName={claimantName}
      variant={filter ? 'issue' : 'overview'}
    />
  );
}
