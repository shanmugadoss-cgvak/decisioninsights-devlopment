import { Plus } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@/components/ui/Button';
import { RQ_QUESTION_MAX } from '@/types/api/claims';
import { cn } from '@/utils/cn';
import { rqRow } from './QuestionList';

/**
 * Add question (docs/03 §9.1 #6; prototype `.rq-add-form`, app-new.css 9699–9702): a labelled
 * box and Add. The text is trimmed; an empty question is not added.
 */
export function AddQuestionForm({
  value,
  onChange,
  onAdd,
  busy,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onAdd: (text: string) => void;
  readonly busy: boolean;
}) {
  const { t } = useTranslation();
  const inputId = useId();
  return (
    <form
      className={cn(rqRow, 'items-center border-t')}
      onSubmit={(event) => {
        event.preventDefault();
        const text = value.trim();
        if (text !== '' && !busy) onAdd(text);
      }}
    >
      <label htmlFor={inputId} className="text-[13px] leading-[1.5] font-medium text-cf-slate-600">
        {t('claimFile.reflection.addLabel')}
      </label>
      <div className="mt-1.5 flex min-w-0 gap-2">
        <input
          id={inputId}
          type="text"
          value={value}
          maxLength={RQ_QUESTION_MAX}
          autoComplete="off"
          placeholder={t('claimFile.reflection.addPlaceholder')}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          className="h-9 min-w-0 flex-1 rounded-sm border border-cf-slate-300 bg-card px-2.5 py-1.5 text-[13px] leading-[1.5] text-text placeholder:text-muted focus-visible:border-cf-blue-300 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
        />
        <button
          type="submit"
          aria-busy={busy || undefined}
          className={cn(
            buttonClasses.base,
            buttonClasses.secondary,
            'h-[38px] min-h-[38px] gap-1 px-4 text-[13px]',
          )}
        >
          <Plus aria-hidden="true" />
          {t('claimFile.reflection.add')}
        </button>
      </div>
    </form>
  );
}
