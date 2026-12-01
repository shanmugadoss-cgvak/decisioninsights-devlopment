import { LayoutDashboard, LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { routes } from '@/constants/routes';
import { cn } from '@/utils/cn';

/** Prototype `.side-link` (app-new.css 112–156; adjudicator overrides 3135–3181). */
const sideLink =
  'flex items-center gap-3 rounded-sm border border-transparent text-md font-medium no-underline transition-[color,background,border-color,transform,box-shadow] duration-[180ms] focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none [&_svg]:size-[19px] [&_svg]:flex-none';

export interface SidebarProps {
  readonly collapsed: boolean;
  readonly onToggle: () => void;
  readonly user: { readonly name: string; readonly initials: string };
  readonly onSignOut: () => void;
}

/**
 * Adjudicator sidebar (prototype `aside.adjudicator-sidebar`, adjudicator-dashboard.html
 * 12–31; DI-FR-SH-01). Brand "DecisionInsights" with the DI mark on every screen (Q2).
 * Collapsed, it shows icons only; the hidden texts stay available to screen readers.
 */
export function Sidebar({ collapsed, onToggle, user, onSignOut }: SidebarProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const onDashboard = pathname === routes.dashboard;
  const inSection = onDashboard || pathname.startsWith('/claims/');
  const hiddenWhenCollapsed = collapsed ? 'sr-only' : undefined;

  return (
    <aside
      aria-label={t('shell.sidebarLabel')}
      className={cn(
        'fixed top-0 bottom-0 left-0 z-[5] flex w-[var(--sidebar-width)] flex-col overflow-x-hidden overflow-y-auto bg-navy-950 px-[18px] pt-[25px] pb-6 text-text-inverse transition-[width] duration-[180ms] max-[1100px]:w-[var(--pv-sidebar-narrow-width)]',
        collapsed &&
          'w-[var(--pv-sidebar-collapsed-width)] px-[13px] max-[1100px]:w-[var(--pv-sidebar-collapsed-width)]',
      )}
    >
      <div
        className={cn(
          'relative z-[2] flex flex-none items-center justify-between',
          collapsed && 'justify-center',
        )}
      >
        <Link
          to={routes.dashboard}
          aria-label={collapsed ? t('app.name') : undefined}
          className="flex min-w-0 items-center gap-3 rounded-sm px-2 text-text-inverse no-underline focus-visible:shadow-[var(--focus-ring)] focus-visible:outline-none"
        >
          <span
            aria-hidden="true"
            // No flex-none: with the longer DecisionInsights name the mark narrows to fit, as on
            // the prototype claim file page (claim-file-process-new.html 15).
            className="relative grid h-[38px] w-[38px] min-w-0 place-items-center overflow-hidden rounded-[11px] border border-[var(--pv-brand-mark-light-border)] bg-linear-145 from-card to-[var(--pv-brand-mark-light-to)] text-sm font-extrabold tracking-[-0.04em] text-navy-900 shadow-[var(--pv-brand-mark-shadow)] after:absolute after:-right-[9px] after:-bottom-[13px] after:size-7 after:rounded-full after:bg-[var(--pv-brand-mark-glow)] after:content-['']"
          >
            DI
          </span>
          {!collapsed && (
            <strong className="text-[19px] font-bold tracking-[-0.04em]">{t('app.name')}</strong>
          )}
        </Link>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? t('shell.expandSidebar') : t('shell.collapseSidebar')}
          className={cn(
            'grid size-[34px] flex-none cursor-pointer place-items-center rounded-sm border border-[var(--pv-sidebar-toggle-border)] bg-[var(--pv-sidebar-toggle-bg)] text-text-inverse shadow-[var(--pv-sidebar-toggle-shadow)] hover:border-[var(--pv-sidebar-toggle-hover-border)] hover:bg-[var(--pv-sidebar-toggle-hover-bg)] focus-visible:shadow-[var(--pv-sidebar-toggle-focus)] focus-visible:outline-none [&_svg]:size-[17px]',
            collapsed && 'absolute top-12',
          )}
        >
          {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        </button>
      </div>

      <nav
        aria-label={t('shell.navigation')}
        className={cn('relative z-[1] grid gap-2', collapsed ? 'mt-[70px]' : 'mt-[42px]')}
      >
        <Link
          to={routes.dashboard}
          // A claim file belongs to the Dashboard section: the link stays highlighted there, as
          // in the prototype; aria-current is "page" on the Dashboard and "true" on a claim.
          aria-current={onDashboard ? 'page' : inSection ? 'true' : undefined}
          className={cn(
            sideLink,
            'min-h-[47px] px-3.5 text-[var(--pv-on-navy-link)] hover:translate-x-0.5 hover:border-[var(--pv-on-navy-hover-border)] hover:bg-[var(--pv-on-navy-hover-bg)] hover:text-text-inverse motion-reduce:hover:translate-x-0',
            collapsed && 'justify-center px-0',
            inSection &&
              'border-[var(--pv-nav-active-border)] bg-[image:var(--pv-nav-active-bg)] text-text-inverse shadow-[var(--pv-nav-active-shadow)]',
          )}
        >
          <LayoutDashboard aria-hidden="true" />
          <span className={hiddenWhenCollapsed}>{t('shell.dashboard')}</span>
        </Link>
      </nav>

      <footer className="relative z-[1] mt-auto grid gap-[5px] border-t border-[var(--pv-on-navy-divider)] pt-2.5">
        <section
          aria-label={t('shell.profile')}
          className={cn(
            'mb-2.5 flex min-h-14 w-full min-w-0 items-center gap-2.5 rounded-sm bg-[var(--pv-on-navy-profile-bg)] px-2.5 py-2',
            collapsed && 'justify-center px-0',
          )}
        >
          <span
            aria-hidden="true"
            className="grid size-[38px] flex-none place-items-center rounded-full bg-linear-145 from-card to-brand-100 text-xs font-extrabold text-navy-900 shadow-xs"
          >
            {user.initials}
          </span>
          <span className={cn('min-w-0', hiddenWhenCollapsed)}>
            <strong className="block truncate text-sm text-text-inverse">{user.name}</strong>
            <small className="mt-0.5 block text-[11px] text-[var(--pv-on-navy-role)]">
              {t('shell.role')}
            </small>
          </span>
        </section>
        <button
          type="button"
          onClick={onSignOut}
          className={cn(
            sideLink,
            'min-h-[42px] w-full cursor-pointer justify-start bg-transparent px-2.5 text-left text-[var(--pv-on-navy-exit)] hover:border-[var(--pv-on-navy-hover-border)] hover:bg-[var(--pv-on-navy-hover-bg)]',
            collapsed && 'justify-center px-0',
          )}
        >
          <LogOut aria-hidden="true" />
          <span className={hiddenWhenCollapsed}>{t('shell.signOut')}</span>
        </button>
      </footer>
    </aside>
  );
}
