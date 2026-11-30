import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/app/auth/AuthContext';
import { IdleTimeout } from '@/app/auth/IdleTimeout';
import { routes } from '@/constants/routes';

/**
 * Route guard for every adjudicator screen (docs/04 §6; DI-FR-LG-03). For the user
 * experience only — the API enforces the role and assigned claims on every call (AC-3).
 * Signed-out users go to sign-in with a safe returnTo — except after a deliberate Sign Out,
 * which lands on plain sign-in; other roles see access denied.
 */
export function RequireAdjudicator() {
  const { status, isAdjudicator, signOutReason } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <div aria-busy="true" className="min-h-screen" />;
  if (status === 'signedOut') {
    if (signOutReason === 'user') return <Navigate to={routes.login} replace />;
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={`${routes.login}?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }
  if (!isAdjudicator) return <Navigate to={routes.forbidden} replace />;
  return (
    <>
      <Outlet />
      <IdleTimeout />
    </>
  );
}
