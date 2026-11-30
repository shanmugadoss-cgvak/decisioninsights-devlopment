import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '@/api';
import { ADJUDICATOR_ROLE } from '@/constants/session';
import type { User } from '@/types/models';

export type AuthStatus = 'loading' | 'signedIn' | 'signedOut';
/** Why the session ended: the user chose Sign Out, or the idle timeout ran out. */
export type SignOutReason = 'user' | 'idle';

export interface AuthContextValue {
  readonly status: AuthStatus;
  readonly user: User | null;
  /** True when the signed-in user has the adjudicator role (DI-FR-LG-03). */
  readonly isAdjudicator: boolean;
  readonly signIn: (email: string, password: string) => Promise<User>;
  /** How the last session in this tab ended; null until a sign-out happens. */
  readonly signOutReason: SignOutReason | null;
  readonly signOut: (reason?: SignOutReason) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function hasAdjudicatorRole(user: User | null): boolean {
  return user?.roles.includes(ADJUDICATOR_ROLE) ?? false;
}

/**
 * The signed-in adjudicator, held in memory only — never in browser storage
 * (docs/04 §9; FedRAMP SC-23, SC-28). On load it tries a silent restore with the refresh
 * cookie (real API). Sign out clears the token and all per-user state (DI-FR-LG-06).
 */
export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [signOutReason, setSignOutReason] = useState<SignOutReason | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function restore() {
      let restored: User | null = null;
      try {
        restored = await api.auth.restoreSession();
      } catch {
        restored = null;
      }
      if (cancelled) return;
      setUser(restored);
      setStatus(restored ? 'signedIn' : 'signedOut');
    }
    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const signedIn = await api.auth.signIn({ email, password });
    setUser(signedIn);
    setSignOutReason(null);
    setStatus('signedIn');
    return signedIn;
  }, []);

  const signOut = useCallback(async (reason: SignOutReason = 'user') => {
    try {
      await api.auth.signOut();
    } catch {
      // Sign out locally even if the server call fails; the token is already cleared.
    } finally {
      setUser(null);
      setSignOutReason(reason);
      setStatus('signedOut');
    }
  }, []);

  const value = useMemo(
    () => ({
      status,
      user,
      isAdjudicator: hasAdjudicatorRole(user),
      signOutReason,
      signIn,
      signOut,
    }),
    [status, user, signOutReason, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider.');
  return value;
}
