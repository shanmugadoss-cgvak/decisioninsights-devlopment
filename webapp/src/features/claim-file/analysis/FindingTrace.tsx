import type { LucideIcon } from 'lucide-react';
import {
  CircleOff,
  FileSearch,
  FileText,
  MessagesSquare,
  Route,
  Scale,
  ScanText,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { HoverTip } from '@/components/ui/HoverTip';
import type { AnalysisFinding, IssueAnalysis } from '@/types/models';
import { cn } from '@/utils/cn';
import {
  findEvidence,
  findFact,
  findMessage,
  findPolicy,
  leadFact,
  stepKey,
  tracePath,
  type TraceStep,
} from './analysisRules';
import { Confidence, EvidenceCard, FactCard, MessageCard, PolicyCard } from './TraceCards';

// mb-5: Pico's 20 px section margin in the prototype.
export const drawerSection =
  'mb-5 rounded-[14px] border border-cf-slate-200 bg-card shadow-[var(--pv-an-sec-shadow)]';
export const drawerSectionHead =
  'm-0 flex items-center gap-2 rounded-t-[14px] border-b border-[var(--pv-an-sec-head-line)] bg-[image:var(--pv-an-sec-head-bg)] py-[9px] pr-3 pl-3.5 text-[13px] leading-[1.3] font-extrabold text-cf-slate-800 [&>svg]:size-[15px] [&>svg]:text-cf-blue-600';

const jumpBase =
  "inline-flex cursor-pointer items-center font-bold text-cf-blue-800 after:ml-[3px] after:text-[0.9em] after:content-['↓'] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none";
const jumpChip = cn(
  jumpBase,
  'gap-[5px] rounded-pill border border-cf-blue-200 bg-cf-blue-50 px-[9px] py-0.5 text-xs leading-[18px] hover:border-cf-blue-600 [&_svg]:size-[13px]',
);
const jumpChipActive =
  'border-cf-blue-800 bg-cf-blue-800 text-text-inverse hover:border-cf-blue-800';

const RAIL: Record<TraceStep['kind'], { icon: LucideIcon; className: string }> = {
  fact: { icon: ScanText, className: 'border-cf-blue-200 bg-cf-blue-50 text-cf-blue-600' },
  message: {
    icon: MessagesSquare,
    className: 'border-[var(--pv-an-cyan-line)] bg-[var(--pv-an-cyan-bg)] text-[var(--pv-an-cyan)]',
  },
  evidence: {
    icon: FileText,
    className: 'border-[var(--pv-an-ok-line)] bg-cf-green-50 text-cf-green-700',
  },
  policy: {
    icon: Scale,
    className:
      'border-[var(--pv-an-violet-line)] bg-[var(--pv-an-violet-bg)] text-[var(--pv-an-violet)]',
  },
};

/**
 * The Finding page of the trace drawer (docs/03 §8.2 #10–11; DI-FR-AN-08 … 11; prototype
 * js/ai-analysis-brief.js 154–301): Summary with AI Reasoning, then the trace path of each
 * related fact. A chip jumps to its step and keeps it selected: the other steps dim, focus
 * moves to the step and the selection is announced. The chip again, a fact tab, "Selected ✕"
 * or Esc clears it.
 */
export function FindingTrace({
  analysis,
  finding,
  claimantName,
  onEscapeChange,
}: {
  readonly analysis: IssueAnalysis;
  readonly finding: AnalysisFinding;
  readonly claimantName: string;
  /** Gets a clear function while a step is selected: Esc clears it instead of closing. */
  readonly onEscapeChange: (clear: (() => void) | null) => void;
}) {
  const { t } = useTranslation();
  const [factRef, setFactRef] = useState(() => leadFact(finding));
  const [selected, setSelected] = useState<string | null>(null);
  const steps = useRef(new Map<string, HTMLDivElement>());
  const tabs = useRef(new Map<string, HTMLButtonElement>());
  const tabsId = useId();
  const labelId = useId();

  const pathOf = (ref: string): TraceStep[] => {
    const fact = findFact(analysis, ref);
    return fact ? tracePath(fact, finding) : [];
  };
  const path = pathOf(factRef);

  const jump = (key: string) => {
    if (selected === key) {
      setSelected(null);
      return;
    }
    const has = (ref: string) => pathOf(ref).some((step) => stepKey(step) === key);
    const target = has(factRef) ? factRef : finding.factRefs.find(has);
    if (target === undefined) return;
    setFactRef(target);
    setSelected(key);
  };
  const showFact = (ref: string) => {
    setSelected(null);
    setFactRef(ref);
  };

  useEffect(() => {
    if (selected === null) return;
    const element = steps.current.get(selected);
    if (!element) return;
    element.focus({ preventScroll: true });
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }, [selected, factRef]);

  useEffect(() => {
    onEscapeChange(
      selected === null
        ? null
        : () => {
            setSelected(null);
          },
    );
    return () => {
      onEscapeChange(null);
    };
  }, [selected, onEscapeChange]);

  const onTabKey = (event: KeyboardEvent, index: number) => {
    const refs = finding.factRefs;
    const last = refs.length - 1;
    const target =
      event.key === 'ArrowRight'
        ? (index + 1) % refs.length
        : event.key === 'ArrowLeft'
          ? (index + last) % refs.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    const ref = target === null ? undefined : refs[target];
    if (ref === undefined) return;
    event.preventDefault();
    showFact(ref);
    tabs.current.get(ref)?.focus();
  };

  const policy = findPolicy(analysis, finding.policyId);
  const policyKey = stepKey({ kind: 'policy', id: finding.policyId });
  const stepLabel = (key: string) => {
    const [kind = '', id = ''] = key.split(/:(.*)/s);
    return t(`claimFile.analysis.drawer.step.${kind as TraceStep['kind']}`, { id });
  };
  const chip = (key: string, icon: ReactNode, label: string) => (
    <button
      type="button"
      aria-pressed={selected === key}
      aria-label={`${label}: ${t('claimFile.analysis.drawer.jumpTitle')}`}
      onClick={() => {
        jump(key);
      }}
      className={cn(jumpChip, selected === key && jumpChipActive)}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <>
      <p role="status" className="sr-only">
        {selected === null
          ? ''
          : t('claimFile.analysis.drawer.announce', { step: stepLabel(selected) })}
      </p>
      <section aria-labelledby={`${tabsId}-summary`} className={drawerSection}>
        <h3 id={`${tabsId}-summary`} className={drawerSectionHead}>
          <FileSearch aria-hidden="true" />
          {t('claimFile.analysis.drawer.summary')}
        </h3>
        <div className="grid gap-3 px-3.5 pt-3 pb-3.5">
          <dl className="m-0 grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-2.5 gap-y-2 text-[12.5px]">
            <dt className="text-xs font-semibold text-cf-slate-500">
              {t('claimFile.analysis.drawer.confidence')}
            </dt>
            <dd className="m-0">
              <Confidence value={finding.confidence} />
            </dd>
            <dt className="text-xs font-semibold text-cf-slate-500">
              {t('claimFile.analysis.drawer.policy')}
            </dt>
            <dd className="m-0 flex flex-wrap items-center gap-1">
              {chip(policyKey, <Scale aria-hidden="true" />, finding.policyId)}
              {policy && (
                <span className="min-w-0 text-xs leading-[1.35] font-semibold text-cf-slate-600">
                  {policy.title}
                </span>
              )}
            </dd>
            <dt className="text-xs font-semibold text-cf-slate-500">
              {t('claimFile.analysis.drawer.evidenceLabel')}
            </dt>
            <dd className="m-0 flex flex-wrap items-center gap-1">
              {finding.evidenceIds.length === 0 ? (
                <span className="text-cf-slate-500">
                  {t('claimFile.analysis.drawer.noneOnFile')}
                </span>
              ) : (
                finding.evidenceIds.map((id) => {
                  const evidence = findEvidence(analysis, id);
                  const name = evidence?.source.name ?? id;
                  return evidence?.missing ? (
                    <span
                      key={id}
                      className="inline-flex items-center gap-[5px] text-[11.5px] font-bold text-cf-red-700 [&_svg]:size-3"
                    >
                      <CircleOff aria-hidden="true" />
                      {t('claimFile.analysis.drawer.notOnFile', { name })}
                    </span>
                  ) : (
                    <span key={id}>
                      {chip(
                        stepKey({ kind: 'evidence', id }),
                        <FileText aria-hidden="true" />,
                        name,
                      )}
                    </span>
                  );
                })
              )}
            </dd>
          </dl>
          <div className="grid gap-1.5 rounded-[10px] border border-cf-blue-100 bg-[var(--pv-an-tint)] px-3 py-2.5">
            <b className="inline-flex items-center gap-1.5 text-xs font-extrabold whitespace-nowrap text-cf-blue-800 [&_svg]:size-3.5 [&_svg]:text-cf-blue-600">
              <Sparkles aria-hidden="true" />
              {t('claimFile.analysis.drawer.reasoning')}
            </b>
            <div className="text-[13px] leading-[1.55] text-cf-slate-700">{finding.reasoning}</div>
            <button
              type="button"
              aria-pressed={selected === policyKey}
              aria-label={`${t('claimFile.analysis.drawer.viewPolicy')}: ${t('claimFile.analysis.drawer.jumpTitle')}`}
              onClick={() => {
                jump(policyKey);
              }}
              className={cn(jumpBase, 'justify-self-start text-left hover:underline')}
            >
              {t('claimFile.analysis.drawer.viewPolicy')}
            </button>
          </div>
        </div>
      </section>

      <section aria-labelledby={`${tabsId}-path`} className={drawerSection}>
        <h3 id={`${tabsId}-path`} className={drawerSectionHead}>
          <Route aria-hidden="true" />
          {t('claimFile.analysis.drawer.tracePath')}
          <span className="ml-auto flex items-center gap-[5px]">
            <span id={labelId} className="mr-0.5 text-[11.5px] font-semibold text-cf-slate-500">
              {t('claimFile.analysis.drawer.relatedFacts')}
            </span>
            <span role="tablist" aria-labelledby={labelId} className="contents">
              {finding.factRefs.map((ref, index) => {
                const fact = findFact(analysis, ref);
                const active = ref === factRef;
                return (
                  <HoverTip key={ref} text={fact ? `${ref} · ${fact.question}` : ref}>
                    <button
                      ref={(element) => {
                        if (element) tabs.current.set(ref, element);
                      }}
                      type="button"
                      role="tab"
                      id={`${tabsId}-tab-${ref}`}
                      aria-selected={active}
                      aria-controls={`${tabsId}-panel`}
                      tabIndex={active ? 0 : -1}
                      onClick={() => {
                        showFact(ref);
                      }}
                      onKeyDown={(event) => {
                        onTabKey(event, index);
                      }}
                      className={cn(
                        'min-w-10 cursor-pointer rounded-pill border border-cf-slate-200 bg-card px-[11px] py-[3px] text-xs leading-[1.3] font-semibold text-cf-slate-500 shadow-[var(--pv-an-btn-shadow)] transition-colors hover:border-cf-slate-300 hover:text-cf-slate-700 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
                        active &&
                          'border-cf-blue-600 font-extrabold text-cf-blue-800 shadow-[var(--pv-an-tab-active-shadow)] hover:border-cf-blue-600 hover:text-cf-blue-800',
                      )}
                    >
                      {ref}
                    </button>
                  </HoverTip>
                );
              })}
            </span>
          </span>
        </h3>
        <div className="grid gap-3 px-3.5 pt-3 pb-3.5">
          <div
            id={`${tabsId}-panel`}
            role="tabpanel"
            aria-labelledby={`${tabsId}-tab-${factRef}`}
            className="mt-1 mb-0.5 grid"
          >
            {path.map((step, index) => {
              const key = stepKey(step);
              const isSelected = selected === key;
              const dimmed = selected !== null && !isSelected;
              const bad =
                step.kind === 'evidence' &&
                (step.contradicts || findEvidence(analysis, step.id)?.missing === true);
              const rail = RAIL[step.kind];
              const Icon = rail.icon;
              const tag = isSelected ? (
                <button
                  type="button"
                  aria-label={`${t('claimFile.analysis.drawer.selected')}: ${t('claimFile.analysis.drawer.clearSelected')}`}
                  onClick={() => {
                    setSelected(null);
                  }}
                  className="absolute -top-[11px] right-2.5 inline-flex cursor-pointer items-center gap-[3px] rounded-pill border-0 bg-cf-blue-600 py-0 pr-1.5 pl-[9px] text-[10.5px] leading-5 font-bold text-text-inverse shadow-[var(--pv-an-selected-tag-shadow)] hover:bg-cf-blue-800 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3"
                >
                  {t('claimFile.analysis.drawer.selected')}
                  <X aria-hidden="true" />
                </button>
              ) : null;
              return (
                <div key={key} className="grid grid-cols-[26px_minmax(0,1fr)] gap-2.5">
                  <span
                    className={cn(
                      'relative flex justify-center before:absolute before:inset-y-0 before:w-0.5 before:bg-cf-slate-200',
                      index === 0 && 'before:top-[13px]',
                      index === path.length - 1 && 'before:bottom-[calc(100%-13px)]',
                    )}
                  >
                    <span
                      className={cn(
                        'relative z-[1] grid size-[26px] place-items-center rounded-full border [&_svg]:size-[13px]',
                        bad ? 'border-cf-red-200 bg-cf-red-50 text-cf-red-700' : rail.className,
                      )}
                    >
                      <Icon aria-hidden="true" />
                    </span>
                  </span>
                  <div
                    ref={(element) => {
                      if (element) steps.current.set(key, element);
                      else steps.current.delete(key);
                    }}
                    tabIndex={isSelected ? -1 : undefined}
                    {...(dimmed ? { 'data-dimmed': '' } : {})}
                    className={cn(
                      'min-w-0 pb-2.5 outline-none',
                      dimmed && 'opacity-45 transition-opacity hover:opacity-100',
                    )}
                  >
                    <StepCard
                      analysis={analysis}
                      step={step}
                      claimantName={claimantName}
                      tag={tag}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

function StepCard({
  analysis,
  step,
  claimantName,
  tag,
}: {
  readonly analysis: IssueAnalysis;
  readonly step: TraceStep;
  readonly claimantName: string;
  readonly tag: ReactNode;
}) {
  switch (step.kind) {
    case 'fact': {
      const fact = findFact(analysis, step.id);
      return fact ? <FactCard fact={fact} selected={tag} /> : null;
    }
    case 'message': {
      const message = findMessage(analysis, step.id);
      return message ? (
        <MessageCard message={message} claimantName={claimantName} selected={tag} />
      ) : null;
    }
    case 'evidence': {
      const evidence = findEvidence(analysis, step.id);
      return evidence ? (
        <EvidenceCard evidence={evidence} contradicts={step.contradicts} selected={tag} />
      ) : null;
    }
    case 'policy': {
      const policy = findPolicy(analysis, step.id);
      return policy ? <PolicyCard policy={policy} selected={tag} /> : null;
    }
  }
}
