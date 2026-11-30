import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { buttonClasses } from '@/components/ui/Button';
import { routes } from '@/constants/routes';
import { cn } from '@/utils/cn';
import { AuthLayout } from '../components/AuthLayout';

/** Not found (docs/04 §6 `*`). Not designed in the prototype; flagged for design review. */
export function NotFoundPage() {
  const { t } = useTranslation();

  useEffect(() => {
    document.title = t('notFound.pageTitle');
  }, [t]);

  return (
    <AuthLayout>
      <div className="text-center">
        <h1 className="mb-2 text-xl leading-tight font-bold text-text">{t('notFound.title')}</h1>
        <p className="mb-6 text-body leading-body text-text-soft">{t('notFound.body')}</p>
        <Link
          to={routes.dashboard}
          className={cn(buttonClasses.base, buttonClasses.primary, 'w-full')}
        >
          {t('notFound.home')}
        </Link>
      </div>
    </AuthLayout>
  );
}
