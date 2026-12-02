import { Info, PencilLine, RotateCcw } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmPopover } from '@/components/ui/ConfirmPopover';
import { HoverTip } from '@/components/ui/HoverTip';
import { DETERMINATION_MAX } from '@/types/api/claims';
import { cn } from '@/utils/cn';

/**
 * DETERMINATION TEXT (DI-FR-DC-13; prototype claim-file-process-new.html 746–749,
 * prototype-new.js 3863–3872, app-new.css 8846–8870, 9610–9628): editable, prefilled with the
 * AI text; Reset asks first (red) and puts the AI text back. Nothing to reset: it only moves
 * focus to the text. The text is the formal text sent to the claimant (templates wait on Q8).
 */
export function DeterminationText({
  issueLabel,
  value,
  aiText,
  readOnly,
  onChange,
}: {
  readonly issueLabel: string;
  readonly value: string;
  readonly aiText: string;
  readonly readOnly: boolean;
  readonly onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const helpId = useId();
  const [confirm, setConfirm] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="mt-4">
      <div className="mb-1.5 flex flex-wrap items-center justify-start gap-x-2 gap-y-1 text-[11px] leading-[1.5] font-bold tracking-[0.08em] text-text-soft uppercase">
        <label
          htmlFor={id}
          className="m-0 inline-flex items-center gap-1.5 [&_svg]:size-[13px] [&_svg]:text-cf-slate-500"
        >
          <PencilLine aria-hidden="true" />
          {t('claimFile.decision.issue.determination')}
        </label>
        <span
          id={helpId}
          className="m-0 ml-1.5 flex min-w-0 flex-[1_1_260px] items-center gap-[5px] text-xs leading-[1.4] font-normal tracking-normal text-cf-slate-500 normal-case [&_svg]:size-[13px] [&_svg]:flex-none"
        >
          <Info aria-hidden="true" />
          <span>{t('claimFile.decision.issue.determinationHelp')}</span>
        </span>
        <ConfirmPopover
          open={confirm}
          onOpenChange={setConfirm}
          danger
          icon={<RotateCcw />}
          message={t('claimFile.decision.issue.resetConfirm')}
          onConfirm={() => {
            setConfirm(false);
            onChange(aiText);
            textRef.current?.focus();
          }}
        >
          <HoverTip text={t('claimFile.decision.issue.resetTip')} openOnFocus disabled={readOnly}>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => {
                if (value === aiText) {
                  textRef.current?.focus();
                  return;
                }
                setConfirm(true);
              }}
              className="ml-auto inline-flex h-6 min-h-6 cursor-pointer items-center gap-1 rounded-pill border border-cf-slate-300 bg-cf-slate-100 px-3 text-[11px] leading-[1.5] font-bold tracking-normal text-cf-slate-700 normal-case shadow-[var(--pv-dec-btn-shadow)] transition-[background,border-color,color] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none enabled:hover:border-cf-slate-300 enabled:hover:bg-cf-slate-50 enabled:hover:text-[var(--pv-dec-reset-hover-text)] disabled:cursor-default disabled:opacity-50 [&_svg]:size-[11px]"
            >
              <RotateCcw aria-hidden="true" />
              {t('claimFile.decision.issue.reset')}
            </button>
          </HoverTip>
        </ConfirmPopover>
      </div>
      <textarea
        ref={textRef}
        id={id}
        rows={3}
        aria-label={t('claimFile.decision.issue.determinationLabel', { issue: issueLabel })}
        aria-describedby={helpId}
        maxLength={DETERMINATION_MAX}
        readOnly={readOnly}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className={cn(
          'mb-5 block min-h-[88px] w-full resize-y rounded-[12px] border border-cf-slate-300 bg-card px-4 py-3.5 text-[13px] leading-[1.6] text-cf-slate-700 shadow-[var(--pv-dec-text-shadow)] transition-[border-color,box-shadow] duration-150 hover:border-cf-blue-300 focus:border-cf-blue-500 focus:shadow-[var(--focus-ring)] focus:outline-none',
          readOnly && 'cursor-not-allowed opacity-50 hover:border-cf-slate-300',
        )}
      />
    </div>
  );
}
