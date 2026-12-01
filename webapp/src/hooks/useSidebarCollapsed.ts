import { useCallback, useState } from 'react';

/**
 * The prototype's own key (adjudicator-dashboard.html data-sidebar-storage-key). A UI
 * preference only, not personal data: the one value allowed in browser storage (docs/07 §7).
 */
export const SIDEBAR_COLLAPSED_KEY = 'adjudicatorSidebarCollapsed';

function read(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Remembers whether the sidebar is collapsed (DI-FR-SH-01; adapted from ClaimInsights). */
export function useSidebarCollapsed(): readonly [boolean, () => void] {
  const [collapsed, setCollapsed] = useState(read);
  const toggle = useCallback(() => {
    setCollapsed((previous) => {
      const next = !previous;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Storage may be blocked; the sidebar still works for this page.
      }
      return next;
    });
  }, []);
  return [collapsed, toggle] as const;
}
