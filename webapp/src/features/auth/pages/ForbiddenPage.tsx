import { ShieldAlert } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '@/app/auth/AuthContext';
import { Button, buttonClasses } from '@/components/ui/Button';
import { routes } from '@/constants/routes';
import { cn } from '@/utils/cn';
import { AuthLayout } from '../components/AuthLayout';

/**
 * Access denied (DI-FR-LG-03, SH-09). Not designed in the prototype (docs/03 §2.8): built
 * on the sign-in card and flagged for design review. Offers Sign out to a signed-in user
 * without the adjudicator role.
 */
export function ForbiddenPage() {
  const { t } = useTranslation();
  const { status, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = t('forbidden.pageTitle');
  }, [t]);

  return (
    <AuthLayout>
      <div className="text-center">
        <span
          aria-hidden="true"
          className="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-red-bg text-red-strong"
        >
          <ShieldAlert className="size-6" />
        </span>
        <h1 className="mb-2 text-xl leading-tight font-bold text-text">{t('forbidden.title')}</h1>
        <p className="mb-6 text-body leading-body text-text-soft">{t('forbidden.body')}</p>
        {status === 'signedIn' ? (
          <Button
            className="w-full"
            onClick={() => {
              void signOut().then(() => navigate(routes.login, { replace: true }));
            }}
          >
            {t('forbidden.signOut')}
          </Button>
        ) : (
          <Link
            to={routes.login}
            className={cn(buttonClasses.base, buttonClasses.primary, 'w-full')}
          >
            {t('forbidden.backToSignIn')}
          </Link>
        )}
      </div>
    </AuthLayout>
  );
}
