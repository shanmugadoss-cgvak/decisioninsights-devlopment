import { ChevronDown, ScanSearch, Search, SlidersHorizontal, UserSearch } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { DateField, SelectField } from '@/components/ui/FilterFields';
import { SearchInput } from '@/components/ui/SearchInput';
import type { PriorityDto } from '@/types/api/queue';
import { cn } from '@/utils/cn';
import type { PanelFilters } from '../dashboardView';

export interface SearchTexts {
  readonly claimId: string;
  readonly claimant: string;
  readonly general: string;
}

export interface ClaimSearchBarProps {
  readonly texts: SearchTexts;
  readonly onTextsChange: (texts: SearchTexts) => void;
  readonly filters: PanelFilters;
  readonly onFiltersChange: (filters: PanelFilters) => void;
  readonly filtersOpen: boolean;
  readonly onToggleFilters: () => void;
  readonly onSearch: () => void;
  readonly onClearAll: () => void;
}

/** Prototype `.claim-searchbar` buttons (app-new.css 3413–3566). */
const barButton =
  'inline-flex min-h-10 cursor-pointer items-center justify-center rounded-sm border text-[10px] font-bold whitespace-nowrap shadow-xs focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none';

/**
 * Search row and filters panel (DI-FR-DB-03 … 05; prototype adjudicator-dashboard.html
 * 69–81). Search text applies 300 ms after typing stops or on Search; the panel filters
 * apply on Search; Clear all restores the 30-day filed range.
 */
export function ClaimSearchBar({
  texts,
  onTextsChange,
  filters,
  onFiltersChange,
  filtersOpen,
  onToggleFilters,
  onSearch,
  onClearAll,
}: ClaimSearchBarProps) {
  const { t } = useTranslation();
  const setFilter = (change: Partial<PanelFilters>) => {
    onFiltersChange({ ...filters, ...change });
  };

  return (
    <>
      <div
        role="search"
        aria-label={t('dashboard.search.label')}
        className={cn(
          'grid grid-cols-[minmax(150px,1fr)_minmax(170px,1.15fr)_minmax(145px,0.9fr)_auto_92px_auto] items-center gap-2.5 border-b border-line-soft bg-surface-subtle px-[18px] pt-2.5 pb-3 max-[1250px]:grid-cols-[minmax(135px,1fr)_minmax(150px,1.1fr)_minmax(135px,0.9fr)_auto_92px_auto]',
          filtersOpen && 'border-b-transparent',
        )}
      >
        <SearchInput
          icon={Search}
          label={t('dashboard.search.claimId')}
          placeholder={t('dashboard.search.claimIdPlaceholder')}
          clearLabel={t('dashboard.search.clearClaimId')}
          value={texts.claimId}
          onValueChange={(claimId) => {
            onTextsChange({ ...texts, claimId });
          }}
        />
        <SearchInput
          icon={UserSearch}
          label={t('dashboard.search.claimant')}
          placeholder={t('dashboard.search.claimantPlaceholder')}
          clearLabel={t('dashboard.search.clearClaimant')}
          autoComplete="off"
          value={texts.claimant}
          onValueChange={(claimant) => {
            onTextsChange({ ...texts, claimant });
          }}
        />
        <SearchInput
          icon={ScanSearch}
          label={t('dashboard.search.general')}
          placeholder={t('dashboard.search.generalPlaceholder')}
          clearLabel={t('dashboard.search.clearGeneral')}
          autoComplete="off"
          value={texts.general}
          onValueChange={(general) => {
            onTextsChange({ ...texts, general });
          }}
        />
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="dashboard-filters"
          onClick={onToggleFilters}
          className={cn(
            barButton,
            'gap-[7px] border-line bg-card px-[13px] text-[11px] text-text-soft hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 [&_svg]:size-3.5',
            filtersOpen && 'border-brand-300 bg-brand-50 text-brand-700',
          )}
        >
          <SlidersHorizontal aria-hidden="true" />
          {t('dashboard.search.filters')}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'ml-0.5 transition-transform duration-[180ms]',
              filtersOpen && 'rotate-180',
            )}
          />
        </button>
        <button
          type="button"
          onClick={onSearch}
          className={cn(
            barButton,
            'w-[92px] gap-1.5 border-navy-900 bg-navy-900 px-3 text-text-inverse hover:bg-brand-700 [&_svg]:size-[15px]',
          )}
        >
          <Search aria-hidden="true" />
          {t('dashboard.search.search')}
        </button>
        <button
          type="button"
          onClick={onClearAll}
          className={cn(
            barButton,
            'border-line bg-card px-3 text-brand-700 hover:border-brand-300 hover:bg-brand-50',
          )}
        >
          {t('dashboard.search.clearAll')}
        </button>
      </div>

      <div
        id="dashboard-filters"
        hidden={!filtersOpen}
        className="grid grid-cols-[0.75fr_1.45fr_1.45fr] items-end gap-3.5 border-b border-line-soft bg-surface-subtle px-4 py-2.5 max-[1250px]:grid-cols-[0.8fr_1.35fr_1.35fr] [&[hidden]]:hidden"
      >
        <SelectField
          label={t('dashboard.filters.priority')}
          value={filters.priority}
          onValueChange={(value) => {
            setFilter({ priority: value as PriorityDto | '' });
          }}
          options={[
            { value: '', label: t('dashboard.filters.anyPriority') },
            { value: 'high', label: t('dashboard.priority.high') },
            { value: 'medium', label: t('dashboard.priority.medium') },
            { value: 'low', label: t('dashboard.priority.low') },
          ]}
        />
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="sr-only">{t('dashboard.filters.dueDate')}</legend>
          <div className="grid grid-cols-2 gap-1.5">
            <DateField
              label={t('dashboard.filters.dueFrom')}
              value={filters.dueFrom}
              onValueChange={(dueFrom) => {
                setFilter({ dueFrom });
              }}
            />
            <DateField
              label={t('dashboard.filters.dueTo')}
              value={filters.dueTo}
              onValueChange={(dueTo) => {
                setFilter({ dueTo });
              }}
            />
          </div>
        </fieldset>
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="sr-only">{t('dashboard.filters.filedDate')}</legend>
          <div className="grid grid-cols-2 gap-1.5">
            <DateField
              label={t('dashboard.filters.filedFrom')}
              value={filters.filedFrom}
              onValueChange={(filedFrom) => {
                setFilter({ filedFrom });
              }}
            />
            <DateField
              label={t('dashboard.filters.filedTo')}
              value={filters.filedTo}
              onValueChange={(filedTo) => {
                setFilter({ filedTo });
              }}
            />
          </div>
        </fieldset>
      </div>
    </>
  );
}
