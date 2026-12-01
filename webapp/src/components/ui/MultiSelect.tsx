import type { LucideIcon } from 'lucide-react';
import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface MultiSelectOption {
  readonly value: string;
  readonly label: ReactNode;
  /** A group heading the option sits under (e.g. its issue type). */
  readonly group?: string;
}

/**
 * A dropdown checklist (APG listbox, multi-select; docs/05): the trigger shows the field's name
 * or what is picked; the panel lists options with checkboxes. Arrow keys / Home / End move,
 * Space or Enter ticks, Esc or Tab closes and focus returns to the trigger; a click outside
 * closes it. Inside a drawer, pass the drawer an Esc handler that ignores the key while a list
 * is open (`[data-listbox-open]`). `single` picks one value and closes (e.g. Sort by). Prototype `.hc-ms`
 * (app-new.css 10600–10660, 10831–10955).
 */
export function MultiSelect({
  label,
  icon: Icon,
  text,
  values,
  options,
  onToggle,
  single = false,
  empty,
  footer,
  className,
  triggerClassName,
  panelClassName,
}: {
  /** The field's name (always the start of the trigger's accessible name). */
  readonly label: string;
  readonly icon: LucideIcon;
  /** What the trigger shows; the field's name when nothing is picked. */
  readonly text: string;
  readonly values: readonly string[];
  readonly options: readonly MultiSelectOption[];
  readonly onToggle: (value: string) => void;
  readonly single?: boolean;
  /** Shown instead of the list when there are no options. */
  readonly empty?: ReactNode;
  /** Controls under the list (Clear; Match Any / All). */
  readonly footer?: ReactNode;
  readonly className?: string;
  readonly triggerClassName?: string;
  readonly panelClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const labelId = useId();
  const textId = useId();
  const listId = useId();
  const picked = values.length > 0;

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open) optionRefs.current[active]?.focus();
  }, [open, active]);

  const openAt = (index: number) => {
    const first = options.findIndex((option) => values.includes(option.value));
    setActive(index >= 0 ? index : Math.max(first, 0));
    setOpen(true);
  };

  const pick = (value: string) => {
    onToggle(value);
    if (single) close(true);
  };

  const onListKey = (event: KeyboardEvent) => {
    const last = options.length - 1;
    const move = (index: number) => {
      event.preventDefault();
      setActive(Math.min(Math.max(index, 0), last));
    };
    switch (event.key) {
      case 'ArrowDown':
        move(active + 1);
        break;
      case 'ArrowUp':
        move(active - 1);
        break;
      case 'Home':
        move(0);
        break;
      case 'End':
        move(last);
        break;
      case ' ':
      case 'Enter': {
        event.preventDefault();
        const option = options[active];
        if (option) pick(option.value);
        break;
      }
      case 'Tab':
        setOpen(false);
        break;
      default:
        break;
    }
  };

  // Options under their group headings, in order.
  const groups: {
    name: string | undefined;
    items: { option: MultiSelectOption; index: number }[];
  }[] = [];
  options.forEach((option, index) => {
    const lastGroup = groups.at(-1);
    if (lastGroup && lastGroup.name === option.group) lastGroup.items.push({ option, index });
    else groups.push({ name: option.group, items: [{ option, index }] });
  });

  const renderOption = ({ option, index }: { option: MultiSelectOption; index: number }) => {
    const selected = values.includes(option.value);
    return (
      <div
        key={option.value}
        ref={(element) => {
          optionRefs.current[index] = element;
        }}
        role="option"
        aria-selected={selected}
        tabIndex={index === active ? 0 : -1}
        onKeyDown={onListKey}
        onClick={() => {
          setActive(index);
          pick(option.value);
        }}
        className={cn(
          'flex cursor-pointer items-center gap-2 rounded-lg px-2 py-[7px] text-[12.5px] leading-[1.5] font-semibold outline-none hover:bg-cf-slate-100 focus-visible:shadow-[var(--focus-ring)]',
          selected ? 'bg-cf-blue-50 text-cf-blue-900 hover:bg-cf-blue-50' : 'text-cf-slate-700',
        )}
      >
        {single ? (
          <Check
            aria-hidden="true"
            className={cn('size-3.5 flex-none text-cf-blue-600', !selected && 'invisible')}
          />
        ) : (
          <span
            aria-hidden="true"
            className={cn(
              'relative size-4 flex-none rounded-[5px] border-[1.5px] bg-card transition-colors',
              selected
                ? "border-cf-blue-600 bg-cf-blue-600 after:absolute after:top-px after:left-1 after:h-2 after:w-1 after:rotate-45 after:border-r-2 after:border-b-2 after:border-card after:content-['']"
                : 'border-cf-slate-300',
            )}
          />
        )}
        <span className={cn('min-w-0', single && 'whitespace-nowrap')}>{option.label}</span>
      </div>
    );
  };

  return (
    // data-listbox-open: an Esc while the list is open closes only the list (see Sheet users).
    <div
      ref={root}
      {...(open ? { 'data-listbox-open': '' } : {})}
      className={cn('relative', className)}
    >
      <span id={labelId} className="sr-only">
        {label}
      </span>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-labelledby={picked ? `${labelId} ${textId}` : labelId}
        onClick={() => {
          if (open) close(false);
          else openAt(-1);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            openAt(event.key === 'ArrowDown' ? -1 : options.length - 1);
          }
        }}
        className={cn(
          'flex h-[30px] w-full cursor-pointer items-center gap-1.5 rounded-pill border px-[9px] text-xs leading-[1.5] font-semibold transition-colors focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-3.5 [&_svg]:flex-none',
          picked || open
            ? 'border-cf-blue-600 bg-cf-blue-50 text-cf-blue-800 [&_svg]:text-cf-blue-600'
            : 'border-cf-slate-300 bg-card text-cf-slate-700 hover:border-cf-slate-400 hover:bg-cf-slate-50 [&_svg]:text-cf-slate-500',
          triggerClassName,
        )}
      >
        <Icon aria-hidden="true" />
        <span id={textId} className="min-w-0 flex-1 truncate text-left">
          {text}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn('transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && (
        <div
          className={cn(
            'absolute top-[calc(100%+4px)] right-0 left-0 z-20 max-h-[260px] min-w-[200px] [scrollbar-width:thin] overflow-y-auto rounded-xl border border-cf-slate-300 bg-card p-[5px] shadow-[var(--pv-hist-panel-shadow)]',
            panelClassName,
          )}
        >
          {options.length === 0 ? (
            <p className="m-0 p-2 text-xs text-cf-slate-500">{empty}</p>
          ) : (
            <div
              id={listId}
              role="listbox"
              aria-multiselectable={!single}
              aria-labelledby={labelId}
            >
              {groups.map((group, index) =>
                group.name === undefined ? (
                  group.items.map(renderOption)
                ) : (
                  <GroupBlock key={group.name} name={group.name} first={index === 0}>
                    {group.items.map(renderOption)}
                  </GroupBlock>
                ),
              )}
            </div>
          )}
          {footer}
        </div>
      )}
    </div>
  );
}

function GroupBlock({
  name,
  first,
  children,
}: {
  readonly name: string;
  readonly first: boolean;
  readonly children: ReactNode;
}) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id}>
      <div
        id={id}
        role="presentation"
        className={cn(
          'px-2 pt-[7px] pb-[3px] text-[10px] font-extrabold tracking-[0.06em] text-cf-slate-400 uppercase',
          !first && 'mt-[3px] border-t border-dashed border-cf-slate-200',
        )}
      >
        {name}
      </div>
      {children}
    </div>
  );
}
