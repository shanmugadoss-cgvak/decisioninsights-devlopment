import * as RadixPopover from '@radix-ui/react-popover';
import { CircleCheck, RotateCcw } from 'lucide-react';
import { useId, useRef, useState, type ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { ConfirmPopover } from '@/components/ui/ConfirmPopover';
import { FLAG_NOTE_MAX } from '@/types/api/claims';
import type { Flag } from '@/types/models';
import { cn } from '@/utils/cn';

export interface ResolveChoice {
  readonly outcome: 'resolved' | 'no_resolution_needed';
  readonly note: string;
}

/**
 * Resolve popover under the flag's Resolve button, or above it when there is no room
 * (DI-FR-OV-08, -09; prototype prototype-new.js 1362–1461, app-new.css 10693–10745,
 * 10912–10926). Optional note (≤ 200 characters, counter), "No resolution needed",
 * Cancel / Resolve, Ctrl+Enter to save. Cancelling after typing asks first.
 */
export function ResolveFlagPopover({
  flag,
  open,
  onOpen,
  onClose,
  onResolve,
  children,
}: {
  readonly flag: Flag;
  readonly open: boolean;
  readonly onOpen: () => void;
  /** Closes without saving. */
  readonly onClose: () => void;
  readonly onResolve: (choice: ResolveChoice) => void;
  /** The row's Resolve button (the trigger). */
  readonly children: ReactElement;
}) {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  const [noResolution, setNoResolution] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  const textId = useId();
  const noteId = useId();
  const counterId = useId();
  const dirty = note.trim() !== '' || noResolution;

  const reset = () => {
    setNote('');
    setNoResolution(false);
    setConfirming(false);
  };
  const close = () => {
    reset();
    onClose();
  };
  /** Esc, a click outside, Cancel or the Resolve button again. */
  const requestCancel = () => {
    if (confirming) return;
    if (dirty) setConfirming(true);
    else close();
  };
  const save = () => {
    const choice: ResolveChoice = {
      outcome: noResolution ? 'no_resolution_needed' : 'resolved',
      note: noResolution ? '' : note.trim(),
    };
    reset();
    onResolve(choice);
  };

  return (
    <RadixPopover.Root
      open={open}
      onOpenChange={(next) => {
        if (next) onOpen();
        else requestCancel();
      }}
    >
      <RadixPopover.Trigger asChild>{children}</RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          aria-labelledby={titleId}
          aria-describedby={textId}
          side="bottom"
          align="end"
          alignOffset={-18}
          sideOffset={3}
          collisionPadding={8}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            textarea.current?.focus();
          }}
          onEscapeKeyDown={(event) => {
            event.preventDefault();
            requestCancel();
          }}
          onInteractOutside={(event) => {
            event.preventDefault();
            requestCancel();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              save();
            }
          }}
          className="z-[1200] w-[340px] max-w-[min(340px,calc(100vw-16px))] animate-pop-in rounded-[14px] border border-cf-blue-200 bg-card p-0 shadow-[var(--pv-pop-shadow)] focus:outline-none"
        >
          <div className="flex items-start gap-3 px-4 pt-4 pb-2">
            <span
              aria-hidden="true"
              className="grid size-[38px] flex-none place-items-center rounded-sm bg-cf-blue-50 text-cf-blue-700 shadow-[inset_0_0_0_1px_var(--pv-cf-blue-200)] [&_svg]:size-[18px]"
            >
              <CircleCheck />
            </span>
            <div className="grid min-w-0 gap-0.5">
              <span className="text-[10px] font-extrabold tracking-[0.08em] text-cf-blue-800 uppercase">
                {t('claimFile.attention.pop.eyebrow')}
              </span>
              <p id={titleId} className="m-0 text-md leading-[1.35] font-bold text-cf-slate-900">
                {flag.title}
              </p>
            </div>
          </div>
          <p
            id={textId}
            className="mx-4 mt-0 mb-2.5 rounded-xs border border-cf-slate-200 bg-cf-slate-50 px-2.5 py-2 text-[12.5px] leading-[1.5] text-cf-slate-700"
          >
            {flag.text}
          </p>
          <div className="grid gap-1.5 px-4 pb-3">
            <label
              htmlFor={noteId}
              className="flex items-baseline justify-between text-[12.5px] font-bold text-cf-slate-700"
            >
              {t('claimFile.attention.pop.noteLabel')}{' '}
              <span className="text-[11px] font-normal text-cf-slate-400">
                {t('claimFile.attention.pop.optional')}
              </span>
            </label>
            <textarea
              ref={textarea}
              id={noteId}
              rows={3}
              maxLength={FLAG_NOTE_MAX}
              value={note}
              disabled={noResolution}
              placeholder={t('claimFile.attention.pop.placeholder')}
              aria-describedby={counterId}
              onChange={(event) => {
                setNote(event.target.value);
              }}
              className="min-h-[84px] w-full resize-y rounded-xs border border-cf-slate-300 bg-card px-2.5 py-2 text-sm leading-[1.45] text-text outline-none focus:border-cf-blue-600 focus:shadow-[var(--pv-cf-textarea-focus)] disabled:bg-cf-slate-100 disabled:text-cf-slate-400"
            />
            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] font-semibold text-cf-slate-700">
                <input
                  type="checkbox"
                  checked={noResolution}
                  onChange={(event) => {
                    setNoResolution(event.target.checked);
                  }}
                  className="size-3.5 cursor-pointer accent-cf-blue-600"
                />
                {t('claimFile.attention.pop.noResolution')}
              </label>
              <span id={counterId} className="text-[11.5px] font-semibold text-cf-slate-500">
                {t('claimFile.attention.pop.counter', {
                  count: noResolution ? 0 : note.length,
                  max: FLAG_NOTE_MAX,
                })}
              </span>
            </div>
          </div>
          <div className="flex justify-end gap-2 rounded-b-[14px] border-t border-cf-slate-200 bg-cf-slate-50 px-3 py-2.5">
            <ConfirmPopover
              open={confirming}
              onOpenChange={(next) => {
                if (!next) {
                  setConfirming(false);
                  textarea.current?.focus();
                }
              }}
              danger
              icon={<RotateCcw />}
              message={t('claimFile.attention.pop.cancelConfirm')}
              onConfirm={close}
            >
              <button
                type="button"
                onClick={requestCancel}
                className="h-8 cursor-pointer rounded-xs border border-cf-slate-300 bg-card px-4 text-[12.5px] leading-none font-bold text-cf-slate-700 hover:border-cf-slate-400 hover:bg-cf-slate-50 focus-visible:shadow-[var(--pv-pop-focus)] focus-visible:outline-none"
              >
                {t('claimFile.attention.pop.cancel')}
              </button>
            </ConfirmPopover>
            <button
              type="button"
              onClick={save}
              className={cn(
                'h-8 cursor-pointer rounded-xs border border-[var(--pv-pop-ok)] bg-[var(--pv-pop-ok)] px-4 text-[12.5px] leading-none font-bold text-text-inverse shadow-[var(--pv-pop-ok-shadow)] hover:border-cf-blue-900 hover:bg-cf-blue-900 focus-visible:shadow-[var(--pv-pop-focus)] focus-visible:outline-none',
              )}
            >
              {noResolution
                ? t('claimFile.attention.pop.markNone')
                : t('claimFile.attention.pop.resolve')}
            </button>
          </div>
          <RadixPopover.Arrow width={14} height={7} className="fill-card" />
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
