import { useTranslation } from 'react-i18next';

/**
 * Temporary page for milestone M0 (project setup). It proves the app shell,
 * styles, font and translations work. It is replaced by the real routes in
 * M3–M4 and is not part of the approved design.
 */
export function SetupStatusPage() {
  const { t } = useTranslation();

  return (
    <main className="mx-auto max-w-[var(--content-max)] p-8">
      <h1 className="text-[length:var(--font-size-display)] leading-[var(--line-height-tight)] font-bold text-[var(--navy-950)]">
        {t('app.setup.title')}
      </h1>
      <p className="mt-2 text-[length:var(--font-size-lg)] font-semibold text-[var(--text-soft)]">
        {t('app.setup.subtitle')}
      </p>
      <p className="mt-4 text-[length:var(--font-size-body)] leading-[var(--line-height-body)] text-[var(--text-soft)]">
        {t('app.setup.body')}
      </p>
    </main>
  );
}
