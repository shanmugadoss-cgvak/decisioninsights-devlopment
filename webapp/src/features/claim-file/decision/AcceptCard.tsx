import { Check, Pencil } from 'lucide-react';
import { forwardRef, useId } from 'react';
import { HoverTip } from '@/components/ui/HoverTip';
import { cn } from '@/utils/cn';

export type ValueTone = 'subtype' | 'allow' | 'deny' | 'none';

const VALUE_TONES: Record<ValueTone, string> = {
  subtype: 'border-brand-200 bg-card text-brand-700',
  allow: 'border-green-line bg-green-bg text-green-strong',
  deny: 'border-red-line bg-red-bg text-red-strong',
  none: 'border-dashed border-cf-slate-300 bg-cf-slate-50 text-cf-slate-500',
};

export interface OverrideOption {
  readonly value: string;
  readonly label: string;
}

/**
 * Accept Subtype / Accept Decision card (DI-FR-DC-04 … -07; prototype-new.js 3576–3624,
 * app-new.css 11586–11671): a large tick box (a real checkbox), the AI value and a pencil
 * button. Unticked, the AI value is struck through and the "New …" dropdown sits on the same
 * row; the pencil hides. The card keeps its default look (no amber).
 */
export const AcceptCard = forwardRef<
  HTMLSelectElement,
  {
    readonly title: string;
    readonly aiValue: string;
    readonly tone: ValueTone;
    readonly checked: boolean;
    readonly disabled: boolean;
    /** Hidden once the issue is submitted. */
    readonly showChange: boolean;
    readonly changeLabel: string;
    readonly changeTip: string;
    readonly selectLabel: string;
    readonly placeholder: string;
    readonly options: readonly OverrideOption[];
    readonly value: string;
    readonly onCheckedChange: (checked: boolean) => void;
    readonly onChange: () => void;
    readonly onValueChange: (value: string) => void;
  }
>(function AcceptCard(
  {
    title,
    aiValue,
    tone,
    checked,
    disabled,
    showChange,
    changeLabel,
    changeTip,
    selectLabel,
    placeholder,
    options,
    value,
    onCheckedChange,
    onChange,
    onValueChange,
  },
  selectRef,
) {
  const inputId = useId();
  const changed = !checked;
  return (
    <div
      className={cn(
        'flex max-w-[560px] min-w-0 flex-[1_1_340px] flex-nowrap items-center gap-x-2.5 gap-y-2 rounded-[12px] border border-brand-300 bg-[image:var(--pv-dec-card-bg)] px-3 py-2.5 shadow-xs transition-[border-color,box-shadow] duration-150',
        !disabled && 'hover:border-brand-500 hover:shadow-[var(--pv-dec-card-hover-ring)]',
      )}
    >
      <label
        htmlFor={inputId}
        className={cn(
          'relative flex max-w-full min-w-0 items-center gap-3 text-[12.5px] leading-[1.5] font-bold text-navy-900',
          changed ? 'flex-[1_1_auto]' : 'flex-[0_1_auto]',
          disabled ? 'cursor-default' : 'cursor-pointer',
        )}
      >
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => {
            onCheckedChange(event.target.checked);
          }}
          className="peer pointer-events-none absolute top-1 left-0 m-0 size-4 opacity-0"
        />
        <span
          aria-hidden="true"
          className="grid size-6 flex-none place-items-center rounded-[7px] border-2 border-brand-300 bg-card text-transparent transition-[background,border-color,color] duration-150 peer-checked:border-brand-600 peer-checked:bg-brand-600 peer-checked:text-text-inverse peer-focus-visible:shadow-[var(--pv-dec-check-focus)] peer-disabled:opacity-60 [&_svg]:size-4 [&_svg]:stroke-[3]"
        >
          <Check />
        </span>
        <span className="grid min-w-0 gap-0.5">
          <span className="flex flex-wrap items-center gap-2 text-[13.5px] leading-[1.5] font-extrabold text-navy-900">
            {title}{' '}
            <b
              className={cn(
                'rounded-pill border px-[9px] py-px text-[11px] leading-[1.5] font-extrabold',
                VALUE_TONES[tone],
                changed && 'line-through opacity-70',
              )}
            >
              {aiValue}
            </b>
          </span>
        </span>
      </label>
      {changed ? (
        <label className="ml-auto flex max-w-[240px] min-w-[120px] flex-[0_1_170px] items-center gap-1 text-[11.5px] leading-[1.5] font-bold text-text-soft">
          <span className="sr-only">{selectLabel}</span>
          <select
            ref={selectRef}
            value={value}
            disabled={disabled}
            onChange={(event) => {
              onValueChange(event.target.value);
            }}
            className="h-8 w-full min-w-[110px] cursor-pointer appearance-none rounded-[9px] border border-cf-slate-300 bg-card bg-[image:var(--pv-dec-select-arrow)] bg-[length:20px_auto] bg-[position:calc(100%-15px)_50%] bg-no-repeat pr-8 pl-2.5 text-[12.5px] text-text focus:border-brand-500 focus:shadow-[var(--pv-dec-select-focus)] focus:outline-none disabled:cursor-default disabled:opacity-60"
          >
            <option value="">{placeholder}</option>
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      ) : (
        showChange && (
          <HoverTip text={changeTip} openOnFocus disabled={disabled}>
            <button
              type="button"
              aria-label={changeLabel}
              disabled={disabled}
              onClick={onChange}
              className="ml-auto inline-flex size-[30px] min-h-[30px] flex-none cursor-pointer items-center justify-center rounded-pill border border-brand-300 bg-card p-0 leading-none text-brand-700 transition-[background,border-color] hover:border-brand-600 hover:bg-brand-50 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none disabled:cursor-default disabled:opacity-55 disabled:hover:border-brand-300 disabled:hover:bg-card [&_svg]:size-3.5"
            >
              <Pencil aria-hidden="true" />
            </button>
          </HoverTip>
        )
      )}
    </div>
  );
});
