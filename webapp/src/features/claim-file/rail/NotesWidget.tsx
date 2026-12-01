import { Notebook, NotebookPen, Save } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@/components/ui/Button';
import { NOTE_MAX } from '@/types/api/claims';
import type { Issue, Note } from '@/types/models';
import { cn } from '@/utils/cn';
import { formatDateTime, initialsOf } from '@/utils/format';
import { noteTag } from './railRules';
import { RailCount, RailWidget } from './RailWidget';
import { RailSkeleton } from './TimelineWidget';

/** Left edge and tag colours per tag (app-new.css 9422–9432, 9567–9568). */
const TAG_STYLE: Record<string, { edge: string; tag: string }> = {
  general: { edge: 'border-l-cf-slate-500', tag: 'bg-cf-slate-100 text-cf-slate-600' },
  decision: { edge: 'border-l-cf-blue-700', tag: 'bg-cf-blue-50 text-cf-blue-700' },
  ABLE: { edge: 'border-l-cf-blue-600', tag: 'bg-cf-blue-50 text-cf-blue-700' },
  AVAILABLE: { edge: 'border-l-issue-available', tag: 'bg-cf-green-soft text-cf-green-800' },
  REFUSAL: { edge: 'border-l-issue-refusal', tag: 'bg-cf-amber-50 text-cf-amber-700' },
};
const OTHER_STYLE = { edge: 'border-l-cf-slate-400', tag: 'bg-cf-slate-100 text-cf-slate-600' };
const MAX_INPUT_HEIGHT = 96;

/**
 * Notes (docs/03 §12; DI-FR-RL-08, -09; prototype claim-file-process-new.html 918–935,
 * prototype-new.js 1606–1660): a General note box (Enter saves, Shift+Enter adds a line) and
 * every note on the claim, newest first, read-only.
 */
export function NotesWidget({
  notes,
  issues,
  onSave,
}: {
  readonly notes: readonly Note[] | undefined;
  readonly issues: readonly Pick<Issue, 'area' | 'label'>[];
  /** Left out on a read-only page: the note box is not shown. */
  readonly onSave?: ((text: string) => void) | undefined;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const hintId = useId();
  const empty = text.trim() === '';

  // One line that grows with the text, up to about four lines (prototype 1640–1642).
  useLayoutEffect(() => {
    const element = input.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${String(Math.min(element.scrollHeight, MAX_INPUT_HEIGHT))}px`;
  }, [text]);

  const save = () => {
    const value = text.trim();
    if (value === '') {
      input.current?.focus();
      return;
    }
    onSave?.(value);
    setText('');
  };

  return (
    <RailWidget
      icon={NotebookPen}
      title={t('claimFile.rail.notes.title')}
      count={notes && <RailCount tall>{notes.length}</RailCount>}
      subtitle={t('claimFile.rail.notes.subtitle')}
      name={t('claimFile.rail.notes.name')}
    >
      <div className="flex flex-col gap-2.5 px-3.5 pt-2.5 pb-3.5">
        {onSave && (
          <div className="flex items-end gap-1.5">
            <span id={hintId} className="sr-only">
              {t('claimFile.rail.notes.hint')}
            </span>
            <textarea
              ref={input}
              rows={1}
              maxLength={NOTE_MAX}
              value={text}
              aria-label={t('claimFile.rail.notes.inputLabel')}
              aria-describedby={hintId}
              title={t('claimFile.rail.notes.hint')}
              placeholder={t('claimFile.rail.notes.placeholder')}
              onChange={(event) => {
                setText(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  save();
                }
              }}
              className="h-8 max-h-24 min-h-8 min-w-0 flex-1 resize-none overflow-y-auto rounded-lg border border-cf-slate-200 bg-card px-[9px] py-1.5 text-sm leading-[1.45] whitespace-pre-wrap text-cf-slate-700 outline-none focus:border-cf-blue-600 focus:shadow-[var(--focus-ring)]"
            />
            <button
              type="button"
              disabled={empty}
              onClick={save}
              className={cn(
                buttonClasses.base,
                buttonClasses.primary,
                'h-8 min-h-0 flex-none gap-1 px-3 text-xs [&_svg]:size-[13px]',
              )}
            >
              <Save aria-hidden="true" />
              {t('claimFile.rail.notes.save')}
            </button>
          </div>
        )}
        {!notes ? (
          <RailSkeleton rows={2} />
        ) : notes.length === 0 ? (
          <div className="flex flex-col items-center gap-1 rounded-sm border-[1.5px] border-dashed border-cf-slate-200 px-2.5 py-4 text-center">
            <span className="grid size-8 place-items-center rounded-[9px] bg-cf-slate-100 text-cf-slate-500 [&_svg]:size-4">
              <Notebook aria-hidden="true" />
            </span>
            <strong className="text-sm font-bold text-cf-slate-700">
              {t('claimFile.rail.notes.emptyTitle')}
            </strong>
            <small className="text-xs text-cf-slate-400">
              {t('claimFile.rail.notes.emptyText')}
            </small>
          </div>
        ) : (
          <ol
            aria-label={t('claimFile.rail.notes.feedLabel')}
            className="m-0 flex max-h-[300px] [scrollbar-width:thin] [scrollbar-color:var(--pv-cf-slate-300)_transparent] list-none flex-col gap-2 overflow-y-auto p-0 pr-0.5"
          >
            {notes.map((note) => {
              const tag = noteTag(note.tag, issues);
              const style = TAG_STYLE[tag.area ?? note.tag] ?? OTHER_STYLE;
              const label =
                tag.kind === 'general' || tag.kind === 'decision'
                  ? t(`claimFile.rail.notes.tag.${tag.kind}`)
                  : tag.label;
              return (
                <li
                  key={note.id}
                  className={cn(
                    'm-0 rounded-sm border border-l-[3px] border-[var(--pv-cf-row-line)] bg-card px-[11px] py-2.5',
                    style.edge,
                  )}
                >
                  <div className="mb-[5px] flex items-center gap-2">
                    <span
                      className={cn(
                        'rounded-pill px-2 py-px text-[10.5px] leading-[1.5] font-bold',
                        style.tag,
                      )}
                    >
                      {label}
                    </span>
                    <time
                      dateTime={note.createdAt}
                      className="ml-auto text-[10.5px] whitespace-nowrap text-cf-slate-400"
                    >
                      {formatDateTime(note.createdAt)}
                    </time>
                    <span
                      aria-hidden="true"
                      title={t('claimFile.rail.notes.addedBy', { name: note.authorName })}
                      className="grid size-[18px] flex-none place-items-center rounded-full bg-[var(--pv-cf-avatar-dark)] text-[8.5px] font-extrabold text-text-inverse"
                    >
                      {note.authorInitials || initialsOf(note.authorName)}
                    </span>
                    <span className="sr-only">
                      {t('claimFile.rail.notes.addedBy', { name: note.authorName })}
                    </span>
                  </div>
                  <p className="m-0 text-[12.5px] leading-[1.5] break-words whitespace-pre-wrap text-cf-slate-700">
                    {note.text}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </RailWidget>
  );
}
