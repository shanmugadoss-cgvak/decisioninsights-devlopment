import { LogOut } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/app/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { AuthLayout } from '@/features/auth/components/AuthLayout';

/**
 * Temporary page after sign-in until the Dashboard is built (milestone M4). Not part of the
 * approved design; it proves sign-in, the route guard and Sign Out (DI-FR-LG-06).
 */
export function DashboardPlaceholderPage() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();

  useEffect(() => {
    document.title = t('dashboardPlaceholder.pageTitle');
  }, [t]);

  return (
    <AuthLayout>
      <div className="text-center">
        <h1 className="mb-2 text-xl leading-tight font-bold text-text">
          {t('dashboardPlaceholder.title')}
        </h1>
        <p className="mb-2 text-md font-semibold text-text-soft">
          {t('dashboardPlaceholder.signedInAs', { name: user?.name ?? '' })}
        </p>
        <p className="mb-6 text-body leading-body text-muted">{t('dashboardPlaceholder.body')}</p>
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => {
            // The route guard sends the visitor to plain sign-in (no returnTo).
            void signOut();
          }}
        >
          <LogOut aria-hidden="true" />
          {t('dashboardPlaceholder.signOut')}
        </Button>
      </div>
    </AuthLayout>
  );
}
