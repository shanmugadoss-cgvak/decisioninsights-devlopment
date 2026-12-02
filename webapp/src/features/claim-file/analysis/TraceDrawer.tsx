import type { TFunction } from 'i18next';
import type { LucideIcon } from 'lucide-react';
import {
  FileText,
  GitCompare,
  Info,
  MessagesSquare,
  Route,
  Scale,
  ScanText,
  X,
} from 'lucide-react';
import { useCallback, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Sheet, SheetClose, SheetTitle } from '@/components/ui/Sheet';
import type { IssueAnalysis } from '@/types/models';
import {
  evidenceFacts,
  findEvidence,
  findFact,
  findFinding,
  findMessage,
  findPolicy,
  messageFacts,
  stanceOf,
  type TraceTarget,
} from './analysisRules';
import { FindingTrace } from './FindingTrace';
import { EvidenceCard, FactCard, IdTag, MessageCard, PolicyCard, SoftTag } from './TraceCards';

const HEAD_ICON: Record<TraceTarget['kind'], LucideIcon> = {
  finding: Route,
  fact: ScanText,
  message: MessagesSquare,
  evidence: FileText,
  policy: Scale,
};
const subhead = 'm-0 mt-1 text-[13px] font-extrabold text-cf-slate-800';
const muted = 'text-cf-slate-500';

/**
 * The trace drawer (docs/03 §8.2; DI-FR-AN-04 … 11; prototype js/ai-analysis-brief.js
 * 213–307, frame = the Claimant History drawer, app-new.css 9299). A modal sheet from the
 * right: ✕, Esc or a click outside closes it and focus returns to the link that opened it.
 * Nothing inside opens another page. Loaded on first use (DI-FR-AN-13).
 */
export function TraceDrawer({
  analysis,
  target,
  claimantName,
  onClose,
}: {
  readonly analysis: IssueAnalysis;
  readonly target: TraceTarget | null;
  readonly claimantName: string;
  readonly onClose: () => void;
}) {
  const escape = useRef<(() => void) | null>(null);
  const setEscape = useCallback((clear: (() => void) | null) => {
    escape.current = clear;
  }, []);

  return (
    <Sheet
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onEscapeKeyDown={(event) => {
        // Esc first clears a selected trace step, then closes (prototype 344–345).
        const clear = escape.current;
        if (clear) {
          event.preventDefault();
          clear();
        }
      }}
      className="w-[min(500px,100vw)] border-l-0 bg-cf-slate-50 text-[13px] leading-[1.45] font-medium text-cf-slate-900 shadow-[var(--pv-an-drawer-shadow)]"
    >
      {target && (
        <TraceContent
          analysis={analysis}
          target={target}
          claimantName={claimantName}
          onEscapeChange={setEscape}
        />
      )}
    </Sheet>
  );
}

/** The drawer page for one target: header (icon, title, subtitle, ✕) and body. */
function TraceContent({
  analysis,
  target,
  claimantName,
  onEscapeChange,
}: {
  readonly analysis: IssueAnalysis;
  readonly target: TraceTarget;
  readonly claimantName: string;
  readonly onEscapeChange: (clear: (() => void) | null) => void;
}) {
  const { t } = useTranslation();
  const page = tracePage(analysis, target, claimantName, onEscapeChange, t);
  const Icon = HEAD_ICON[target.kind];
  return (
    <>
      <header className="grid grid-cols-[38px_minmax(0,1fr)_auto] items-center gap-3 border-b border-cf-slate-200 bg-[image:var(--pv-an-head-bg)] px-[18px] py-4">
        <span className="grid size-[38px] place-items-center rounded-full bg-card text-cf-blue-700 shadow-[var(--pv-an-head-icon-shadow)] [&_svg]:size-[19px]">
          <Icon aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <SheetTitle className="m-0 text-[17px] leading-[1.25] font-extrabold text-cf-slate-900">
            {page.title}
          </SheetTitle>
          <p className="m-0 mt-0.5 text-xs leading-[1.35] font-medium text-cf-slate-500">
            {page.sub}
          </p>
        </div>
        <SheetClose asChild>
          <button
            type="button"
            aria-label={t('claimFile.analysis.drawer.close')}
            className="grid size-[34px] cursor-pointer place-items-center rounded-[10px] border border-cf-slate-200 bg-card p-0 text-cf-slate-600 hover:bg-cf-slate-100 hover:text-cf-slate-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-[17px]"
          >
            <X aria-hidden="true" />
          </button>
        </SheetClose>
      </header>
      {/* Focusable so the keyboard can scroll a long page (WCAG 2.1.1). */}
      <div
        // A scrollable region the keyboard must reach (axe scrollable-region-focusable).
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="grid flex-1 [scrollbar-width:thin] [scrollbar-color:var(--pv-cf-slate-300)_transparent] content-start gap-3.5 overflow-y-auto px-[18px] pt-4 pb-6 focus-visible:shadow-[inset_var(--focus-ring)] focus-visible:outline-none"
      >
        {page.body}
      </div>
    </>
  );
}

type Translate = TFunction;

function tracePage(
  analysis: IssueAnalysis,
  target: TraceTarget,
  claimantName: string,
  setEscape: (clear: (() => void) | null) => void,
  t: Translate,
): { title: string; sub: string; body: ReactNode } {
  const missing = {
    title: target.id,
    sub: '',
    body: <p className={muted}>{t('claimFile.analysis.none')}</p>,
  };
  switch (target.kind) {
    case 'finding': {
      const finding = findFinding(analysis, target.id);
      if (!finding) return missing;
      return {
        title: t('claimFile.analysis.drawer.finding', { number: finding.number }),
        sub: finding.title,
        body: (
          <FindingTrace
            key={finding.id}
            analysis={analysis}
            finding={finding}
            claimantName={claimantName}
            onEscapeChange={setEscape}
          />
        ),
      };
    }
    case 'fact': {
      const fact = findFact(analysis, target.id);
      if (!fact) return missing;
      const messages = fact.messageIds.flatMap((id) => findMessage(analysis, id) ?? []);
      const documents = fact.evidenceIds.flatMap((id) => findEvidence(analysis, id) ?? []);
      const policies = fact.policyIds.flatMap((id) => findPolicy(analysis, id) ?? []);
      return {
        title: t('claimFile.analysis.drawer.fact', { ref: fact.ref }),
        sub: fact.question,
        body: (
          <>
            <FactCard fact={fact} />
            {fact.note !== null && (
              <div className="inline-flex items-center gap-[5px] text-[11.5px] font-bold text-cf-red-700 [&_svg]:size-3">
                <GitCompare aria-hidden="true" />
                {fact.note}
              </div>
            )}
            <h3 className={subhead}>{t('claimFile.analysis.drawer.claimantSaid')}</h3>
            {messages.length > 0 ? (
              messages.map((message) => (
                <MessageCard key={message.id} message={message} claimantName={claimantName} />
              ))
            ) : (
              <span className={muted}>{t('claimFile.analysis.drawer.notDiscussed')}</span>
            )}
            <h3 className={subhead}>{t('claimFile.analysis.drawer.documents')}</h3>
            {documents.length > 0 ? (
              documents.map((evidence) => (
                <EvidenceCard
                  key={evidence.id}
                  evidence={evidence}
                  contradicts={stanceOf(fact, evidence.id) === 'contradicts'}
                />
              ))
            ) : (
              <span className={muted}>{t('claimFile.analysis.drawer.noDocument')}</span>
            )}
            <h3 className={subhead}>{t('claimFile.analysis.drawer.policy')}</h3>
            {policies.map((policy) => (
              <PolicyCard key={policy.id} policy={policy} />
            ))}
          </>
        ),
      };
    }
    case 'message': {
      const message = findMessage(analysis, target.id);
      if (!message) return missing;
      const facts = messageFacts(analysis, message.id);
      return {
        title: t('claimFile.analysis.drawer.message', { id: message.id }),
        sub: t('claimFile.analysis.drawer.messageSub'),
        body: (
          <>
            <MessageCard message={message} claimantName={claimantName} />
            <h3 className={subhead}>{t('claimFile.analysis.drawer.supportsFacts')}</h3>
            <div>
              {facts.length > 0 ? (
                facts.map((fact) => (
                  <div key={fact.ref}>
                    <IdTag>{fact.ref}</IdTag> {fact.question}
                  </div>
                ))
              ) : (
                <span className={muted}>{t('claimFile.analysis.none')}</span>
              )}
            </div>
          </>
        ),
      };
    }
    case 'evidence': {
      const evidence = findEvidence(analysis, target.id);
      if (!evidence) return missing;
      const facts = evidenceFacts(analysis, evidence.id);
      const tone = { supports: 'ok', contradicts: 'bad', partial: 'warn' } as const;
      return {
        title: t('claimFile.analysis.drawer.evidence', { id: evidence.id }),
        sub: evidence.fileName,
        body: (
          <>
            <EvidenceCard evidence={evidence} />
            <h3 className={subhead}>{t('claimFile.analysis.drawer.touches')}</h3>
            <div className="grid gap-1">
              {facts.length > 0 ? (
                facts.map(({ fact, stance }) => (
                  <div key={fact.ref}>
                    <IdTag>{fact.ref}</IdTag> {fact.question}{' '}
                    {stance !== null && (
                      <SoftTag tone={tone[stance]}>
                        {t(`claimFile.analysis.drawer.stance.${stance}`)}
                      </SoftTag>
                    )}
                  </div>
                ))
              ) : (
                <span className={muted}>{t('claimFile.analysis.none')}</span>
              )}
            </div>
          </>
        ),
      };
    }
    case 'policy': {
      const policy = findPolicy(analysis, target.id);
      if (!policy) return missing;
      return {
        title: policy.id,
        sub: policy.title,
        body: (
          <>
            <PolicyCard policy={policy} />
            <div className="flex items-start gap-1.5 text-[11.5px] text-cf-slate-500 [&_svg]:mt-px [&_svg]:size-[13px] [&_svg]:flex-none">
              <Info aria-hidden="true" />
              {t('claimFile.analysis.drawer.groundNote')}
            </div>
          </>
        ),
      };
    }
  }
}
