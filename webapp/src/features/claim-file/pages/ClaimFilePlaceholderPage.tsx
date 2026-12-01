import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { WorkspaceTopBar } from '@/components/layout/WorkspaceTopBar';
import { buttonClasses } from '@/components/ui/Button';
import { routes } from '@/constants/routes';
import { cn } from '@/utils/cn';

/**
 * Temporary page for /claims/:claimId until the claim file is built (milestone M5). Not
 * part of the approved design; it proves the links from the Dashboard.
 */
export function ClaimFilePlaceholderPage() {
  const { t } = useTranslation();
  const { claimId = '' } = useParams();

  useEffect(() => {
    document.title = t('claimPlaceholder.pageTitle');
  }, [t]);

  return (
    <AppShell>
      {() => (
        <>
          <WorkspaceTopBar title={t('claimPlaceholder.title')} subtitle={claimId} />
          <main className="px-10 py-8 max-[1250px]:px-7 max-[1100px]:px-6">
            <p className="m-0 mb-5 text-md leading-body text-text-soft">
              {t('claimPlaceholder.body')}
            </p>
            <Link
              to={routes.dashboard}
              className={cn(buttonClasses.base, buttonClasses.secondary, 'no-underline')}
            >
              <ArrowLeft aria-hidden="true" />
              {t('claimPlaceholder.back')}
            </Link>
          </main>
        </>
      )}
    </AppShell>
  );
}
