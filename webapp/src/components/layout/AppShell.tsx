import type { ReactNode } from 'react';
import { useAuth } from '@/app/auth/AuthContext';
import { useSidebarCollapsed } from '@/hooks/useSidebarCollapsed';
import { cn } from '@/utils/cn';
import { Sidebar } from './Sidebar';

/**
 * Sidebar + workspace (prototype `.app-shell`, app-new.css 75–79, 1685–1690, 1855–1857,
 * 2623). The sidebar is fixed, so the first column only reserves its width.
 * `fitViewport`: the workspace is exactly one screen high and only an inner area scrolls,
 * as on the prototype Dashboard (app-new.css 2937–2983).
 */
export function AppShell({
  children,
  fitViewport = false,
}: {
  readonly children: (shell: { readonly sidebarCollapsed: boolean }) => ReactNode;
  readonly fitViewport?: boolean;
}) {
  const { user, signOut } = useAuth();
  const [collapsed, toggle] = useSidebarCollapsed();

  return (
    <div
      className={cn(
        'grid min-h-screen grid-cols-[var(--sidebar-width)_minmax(0,1fr)] transition-[grid-template-columns] duration-[180ms] max-[1100px]:grid-cols-[var(--pv-sidebar-narrow-width)_minmax(0,1fr)]',
        collapsed &&
          'grid-cols-[var(--pv-sidebar-collapsed-width)_minmax(0,1fr)] max-[1100px]:grid-cols-[var(--pv-sidebar-collapsed-width)_minmax(0,1fr)]',
        fitViewport && 'h-screen min-h-0 overflow-hidden',
      )}
    >
      <Sidebar
        collapsed={collapsed}
        onToggle={toggle}
        user={{ name: user?.name ?? '', initials: user?.initials ?? '' }}
        // The route guard sends the visitor to plain sign-in (no returnTo).
        onSignOut={() => void signOut()}
      />
      <div
        className={cn(
          'col-start-2 min-w-0',
          fitViewport && 'flex h-screen min-h-0 flex-col overflow-hidden',
        )}
      >
        {children({ sidebarCollapsed: collapsed })}
      </div>
    </div>
  );
}
