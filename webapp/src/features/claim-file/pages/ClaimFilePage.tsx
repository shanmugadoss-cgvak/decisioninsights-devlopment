import { Eye } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { useAuth } from '@/app/auth/AuthContext';
import { ErrorState } from '@/components/feedback/ErrorState';
import { Toast, type ToastMessage } from '@/components/feedback/Toast';
import { AppShell } from '@/components/layout/AppShell';
import type { Turn } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDate, initialsOf } from '@/utils/format';
import {
  useAddNote,
  useClaimDocuments,
  useClaimFile,
  useClaimFlags,
  useClaimNotes,
  useConversation,
  useResolveFlag,
} from '../hooks/useClaim';
import { useReflection } from '../hooks/useReflection';
import { AnalysisPanel } from '../analysis/AnalysisPanel';
import { DecisionSection } from '../decision/DecisionSection';
import { EligibilitySection } from '../eligibility/EligibilitySection';
import { issueDocuments, issueTurns } from '../eligibility/issueRules';
import { FactsTable, IssueConclusion, IssueNotes } from '../eligibility/IssuePanels';
import { ClaimTopBar } from '../layout/ClaimTopBar';
import { NoticeCentre } from '../layout/NoticeCentre';
import type { LocalNotice } from '../noticeMessages';
import { AttentionRequiredCard } from '../overview/AttentionRequiredCard';
import { ClaimInsightsCard } from '../overview/ClaimInsightsCard';
import { ConclusionTab } from '../overview/ConclusionTab';
import { ConversationTab } from '../overview/ConversationTab';
import { DocumentsTab } from '../overview/DocumentsTab';
import { OverviewSection } from '../overview/OverviewSection';
import { RightRail } from '../rail/RightRail';

/** How long a green Submit message stays in the notice centre unless it says otherwise (prototype-new.js 3802). */
const LOCAL_NOTICE_MS = 6000;

/**
 * Claim file — `/claims/:claimId` (docs/03 §5–§6; prototype claim-file-process-new.html).
 * Built section by section: M5 has the page layout, the top bar with the notice centre and
 * the Overview (summary and tabs); M6 adds Eligibility Recommendation and M7 its Analysis tab
 * with the trace drawer; M8a the right rail; M8b Claimant History and M8c the document viewer.
 * M9a adds Decision with the Reflection Questions step (Send to Claimant, Skip, View Responses)
 * and the issue rows shown locked; M9b Call Claimant; M10a the per-issue decision and M10b
 * Adjudicator Notes and Complete. A completed claim (`readOnly`) opens read-only.
 *
 * `previousWeek` — `/claims/:claimId/view`, a previous week opened from Claimant History
 * (DI-FR-HI-14; behind the previous-week-view switch, Q15): a banner, no notices, and nothing
 * that saves (Resolve, note boxes), and no Decision.
 */
export function ClaimFilePage({ previousWeek = false }: { readonly previousWeek?: boolean }) {
  const { t } = useTranslation();
  const { claimId = '' } = useParams();
  const { user } = useAuth();
  const claim = useClaimFile(claimId);
  const reflection = useReflection(claimId);
  const flags = useClaimFlags(claimId);
  const documents = useClaimDocuments(claimId);
  const notes = useClaimNotes(claimId);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [revealCount, setRevealCount] = useState(0);
  // A Submit message: a green one clears after 6 s, the amber "all decided" one stays
  // (prototype-new.js 3796–3805).
  const [localNotice, setLocalNotice] = useState<LocalNotice | null>(null);
  useEffect(() => {
    if (localNotice?.tone !== 'success') return undefined;
    const timer = window.setTimeout(() => {
      setLocalNotice((current) => (current === localNotice ? null : current));
    }, localNotice.ms ?? LOCAL_NOTICE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [localNotice]);
  const notify = (message: Omit<ToastMessage, 'id'>) => {
    setToast((previous) => ({ ...message, id: (previous?.id ?? 0) + 1 }));
  };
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
    author: { name: user?.name ?? '', initials: user?.initials ?? '' },
    onFailed: () => {
      setToast((previous) => ({
        text: t('claimFile.eligibility.notes.failed'),
        tone: 'error',
        id: (previous?.id ?? 0) + 1,
      }));
    },
  });

  /** Saves a note (General from the rail, or an issue area): shown at once, taken back on failure. */
  const saveNote = (tag: string, text: string) => {
    addNote.mutate({ tag, text });
  };

  // A previous week, or a completed claim (DI-FR-CP-07; project owner decision, 2 Dec 2026),
  // can be read but not changed: no Resolve and no note boxes.
  const editable = !previousWeek && claim.data?.readOnly !== true;
  const weekEnding = claim.data ? formatDate(claim.data.weekEnding) : '';
  useEffect(() => {
    document.title =
      previousWeek && weekEnding !== ''
        ? t('claimFile.history.pageTitle', { date: weekEnding })
        : t('claimFile.pageTitle');
  }, [t, previousWeek, weekEnding]);

  return (
    <AppShell>
      {({ sidebarCollapsed }) => (
        <>
          <ClaimTopBar
            claim={claim.data}
            sidebarCollapsed={sidebarCollapsed}
            notices={
              previousWeek ? null : (
                <NoticeCentre reflection={reflection.data} local={localNotice} />
              )
            }
          />
          <main
            className={cn(
              'mx-auto w-full px-2.5 pt-2.5 pb-16',
              !sidebarCollapsed && 'max-w-[1760px]',
            )}
          >
            {previousWeek && claim.data && (
              // The prototype's .history-view-banner (app-new.css 9872–9874).
              <p
                role="status"
                className="m-0 mb-2.5 flex items-center gap-2 rounded-sm border border-cf-blue-200 bg-cf-blue-50 px-3.5 py-2 text-[12.5px] leading-[1.5] font-semibold text-cf-blue-900 [&_svg]:size-[15px] [&_svg]:flex-none"
              >
                <Eye aria-hidden="true" />
                <span>{t('claimFile.history.banner', { date: weekEnding })}</span>
              </p>
            )}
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
                          claimId={claimId}
                          claimantName={claim.data?.claimantName ?? ''}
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
                          onResolve={
                            !editable
                              ? undefined
                              : (flag, choice) => {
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
                                }
                          }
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
                              claimId={claimId}
                              claimantName={claim.data?.claimantName ?? ''}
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
                              onSave={
                                editable
                                  ? (text) => {
                                      saveNote(issue.area, text);
                                    }
                                  : undefined
                              }
                            />
                          );
                      }
                    }}
                  />
                  {!previousWeek && (
                    <DecisionSection
                      claimId={claimId}
                      issues={claim.data?.issues}
                      reflection={reflection.data}
                      reflectionError={reflection.error}
                      onRetryReflection={() => void reflection.refetch()}
                      expanded={decisionOpen}
                      onExpandedChange={setDecisionOpen}
                      revealCount={revealCount}
                      onNotify={notify}
                      onLocalNotice={setLocalNotice}
                      readOnly={claim.data?.readOnly ?? false}
                      flags={flags.data}
                    />
                  )}
                </div>
                <RightRail
                  claim={claim.data}
                  reflection={reflection.data}
                  notes={notes.data}
                  onReviewReflection={
                    previousWeek
                      ? undefined
                      : () => {
                          setDecisionOpen(true);
                          setRevealCount((count) => count + 1);
                        }
                  }
                  onSaveNote={
                    editable
                      ? (text) => {
                          saveNote('general', text);
                        }
                      : undefined
                  }
                />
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
