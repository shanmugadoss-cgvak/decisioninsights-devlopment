import type { ReactNode } from 'react';

/**
 * Adjudicator top bar (prototype `header.page-topbar.adjudicator-topbar`, app-new.css
 * 235–258, 3257–3271, 1662–1667, 2623–2631): title and subtitle side by side on the left,
 * an aside on the right.
 */
export function WorkspaceTopBar({
  title,
  subtitle,
  aside,
}: {
  readonly title: ReactNode;
  readonly subtitle?: ReactNode;
  readonly aside?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-[4] flex min-h-[68px] flex-none items-center justify-between border-b border-[var(--pv-topbar-border)] bg-[var(--pv-topbar-bg)] px-10 shadow-xs backdrop-blur-[14px] max-[1250px]:px-7 max-[1100px]:px-6">
      <div className="flex items-baseline gap-3">
        <h1 className="m-0 text-[19px] leading-tight font-bold tracking-[-0.04em] text-navy-900">
          {title}
        </h1>
        {subtitle && <p className="m-0 text-[11px] leading-body text-muted">{subtitle}</p>}
      </div>
      {aside}
    </header>
  );
}
