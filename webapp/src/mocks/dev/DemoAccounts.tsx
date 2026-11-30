import { BriefcaseBusiness, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/cn';
import { demoAccounts } from '../fixtures/provisional/auth';

/** Marker string the production bundle check looks for. Do not remove. */
export const DEMO_ACCOUNTS_MARKER = 'decisioninsights-dev-demo-accounts';

export interface DemoAccountsProps {
  /** Fills the sign-in form (prototype `[data-demo-account]`, prototype-new.js 753–764). */
  readonly onPick: (email: string, password: string) => void;
}

/**
 * Demo accounts panel (prototype `.demo-accounts`, app-new.css 497–557; DI-FR-LG-08).
 * Development builds with mocked sign-in only: it lives in the mock layer, so production
 * builds never contain it (FedRAMP CM-7; checked by scripts/check-no-mocks.mjs).
 * Sizes are the prototype's own (10 px / 8 px text) — development-only, so kept for parity.
 */
export function DemoAccounts({ onPick }: DemoAccountsProps) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <section
      aria-label={t('auth.demo.title')}
      data-dev-only={DEMO_ACCOUNTS_MARKER}
      // Prototype: the trust line above has margin-bottom -14px and this panel 20px above
      // and below (app-new.css .login-trust / .demo-accounts) — net 6px above, 20px below.
      className="mt-[6px] mb-5 border-t border-line-soft pt-4"
    >
      <p className="mb-[9px] text-center text-[10px] leading-[1.55] font-bold tracking-[0.08em] text-muted uppercase">
        {t('auth.demo.title')}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {demoAccounts.map((account) => {
          const Icon = account.kind === 'adjudicator' ? BriefcaseBusiness : UserRound;
          const isSelected = selected === account.email;
          return (
            <button
              key={account.email}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setSelected(account.email);
                onPick(account.email, account.password);
              }}
              className={cn(
                'flex min-h-14 min-w-0 cursor-pointer items-center justify-between rounded-sm border border-line bg-surface-subtle px-2.5 py-2 text-left text-text-soft shadow-xs hover:border-brand-300 hover:bg-brand-50 hover:text-navy-900 focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none',
                isSelected && 'border-brand-300 bg-brand-50 text-navy-900',
              )}
            >
              <span className="block min-w-0">
                <strong className="block text-[10px]">{t(`auth.demo.${account.kind}`)}</strong>
                <small className="mt-0.5 block max-w-[145px] truncate text-[8px] text-muted">
                  {account.email}
                </small>
              </span>
              <Icon aria-hidden="true" className="ml-1.5 size-[15px] flex-none text-brand-500" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
