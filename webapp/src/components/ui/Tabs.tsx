import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface TabItem<K extends string> {
  readonly key: K;
  readonly label: ReactNode;
  /** Text for the accessible name when the label alone isn't enough (e.g. with a count). */
  readonly ariaLabel?: string;
}

export interface TabsProps<K extends string> {
  readonly label: string;
  readonly items: readonly TabItem<K>[];
  readonly selected: K;
  readonly onSelect: (key: K) => void;
  /** id of the panel the tabs control. */
  readonly panelId: string;
  readonly className?: string;
  readonly tabClassName?: (selected: boolean) => string;
}

/**
 * Tab list (WAI-ARIA APG tabs, automatic activation): only the selected tab is in the Tab
 * order; Left / Right, Home and End move between tabs and select them.
 */
export function Tabs<K extends string>({
  label,
  items,
  selected,
  onSelect,
  panelId,
  className,
  tabClassName,
}: TabsProps<K>) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = items.length - 1;
    const target =
      event.key === 'ArrowRight'
        ? index === last
          ? 0
          : index + 1
        : event.key === 'ArrowLeft'
          ? index === 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    const item = target === null ? undefined : items[target];
    if (target === null || !item) return;
    event.preventDefault();
    onSelect(item.key);
    buttons.current[target]?.focus();
  }

  return (
    <div role="tablist" aria-label={label} className={className}>
      {items.map((item, index) => {
        const isSelected = item.key === selected;
        return (
          <button
            key={item.key}
            ref={(element) => {
              buttons.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${panelId}-tab-${item.key}`}
            aria-selected={isSelected}
            aria-controls={panelId}
            aria-label={item.ariaLabel}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => {
              onSelect(item.key);
            }}
            onKeyDown={(event) => {
              onKeyDown(event, index);
            }}
            className={cn(
              'cursor-pointer focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
              tabClassName?.(isSelected),
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
