import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ClaimFile, Note, ReflectionSummary } from '@/types/models';
import { LaterStepSheet } from '../LaterStepNote';
import { NotesWidget } from './NotesWidget';
import { ReflectionWidget } from './ReflectionWidget';
import { EvidenceWidget, TimelineWidget } from './TimelineWidget';

/**
 * The claim file's right rail (docs/03 §12; prototype claim-file-process-new.html 842–935):
 * Relevant Timeline, Document List / Evidence Gap, Reflection Questions and Notes. Beside the
 * claim from 1250 px, under it below.
 */
export function RightRail({
  claim,
  reflection,
  notes,
  onSaveNote,
}: {
  readonly claim: ClaimFile | undefined;
  readonly reflection: ReflectionSummary | undefined;
  readonly notes: readonly Note[] | undefined;
  /** Left out on a read-only page. */
  readonly onSaveNote?: ((text: string) => void) | undefined;
}) {
  const { t } = useTranslation();
  const [reviewOpen, setReviewOpen] = useState(false);
  return (
    // Two columns under the claim at 1250 px and below (app-new.css 6065–6097).
    <aside
      aria-label={t('claimFile.rail.label')}
      className="grid min-w-0 gap-3 max-[1250px]:grid-cols-2"
    >
      <TimelineWidget events={claim?.timeline} />
      <EvidenceWidget rows={claim?.evidence} />
      <ReflectionWidget
        reflection={reflection}
        onReview={() => {
          setReviewOpen(true);
        }}
      />
      <NotesWidget notes={notes} issues={claim?.issues ?? []} onSave={onSaveNote} />
      <LaterStepSheet
        open={reviewOpen}
        onOpenChange={setReviewOpen}
        title={t('claimFile.rail.reflection.title')}
        milestone="M9"
      />
    </aside>
  );
}
