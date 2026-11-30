import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { hasAdjudicatorRole, useAuth } from '@/app/auth/AuthContext';
import { routes } from '@/constants/routes';
import { safeReturnTo } from '@/navigation/returnTo';
import { AuthLayout, BrandMark } from '../components/AuthLayout';
import { LoginForm } from '../components/LoginForm';

/**
 * Sign in (prototype `pages/login.html`; docs/03 §3; DI-FR-LG-01 … 08). JWT sign-in against
 * the adjudicator API for the POC; agency SSO replaces it at MVP (LG-07). The visible
 * wordmark is the page heading. Users without the adjudicator role go to access denied.
 */
export function LoginPage() {
  const { t } = useTranslation();
  const { status, isAdjudicator, signIn } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const destination = safeReturnTo(params.get('returnTo'));

  useEffect(() => {
    document.title = t('auth.pageTitle');
  }, [t]);

  if (status === 'signedIn') {
    return <Navigate to={isAdjudicator ? destination : routes.forbidden} replace />;
  }

  return (
    <AuthLayout>
      <h1 className="mb-2.5 flex items-center justify-center gap-[11px] text-text">
        <BrandMark start={t('auth.brandStart')} accent={t('auth.brandAccent')} />
      </h1>
      <p className="mb-[30px] text-center text-[17px] leading-[1.55] text-muted">
        {t('auth.tagline')}
      </p>
      <LoginForm
        onSignIn={async (email, password) => {
          const user = await signIn(email, password);
          void navigate(hasAdjudicatorRole(user) ? destination : routes.forbidden, {
            replace: true,
          });
        }}
      />
    </AuthLayout>
  );
}
