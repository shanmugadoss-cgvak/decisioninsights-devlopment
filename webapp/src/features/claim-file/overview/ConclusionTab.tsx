import { useTranslation } from 'react-i18next';
import type { ClaimFile } from '@/types/models';

/**
 * Overview › Conclusion (DI-FR-OV-14; prototype claim-file-process-new.html 236–255,
 * app-new.css 8530–8615, 9194–9202): Overall Conclusion, then Review Claim Summary.
 * AI text is rendered as text, never as HTML.
 */
export function ConclusionTab({ conclusion }: { readonly conclusion: ClaimFile['conclusion'] }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-2.5 rounded-[12px] border border-cf-blue-100 bg-[image:var(--pv-cf-conclusion-bg)] px-3.5 py-3 shadow-[var(--pv-cf-conclusion-shadow)]">
      <h3 className="m-0 text-md leading-[1.5] font-extrabold tracking-[-0.02em] text-cf-slate-900">
        {t('claimFile.conclusion.overall')}
      </h3>
      <p className="m-0 text-[12.5px] leading-[1.6] text-cf-slate-700">{conclusion.headline}</p>
      {conclusion.paragraphs.length > 0 && (
        <section className="grid gap-4 rounded-sm border border-cf-slate-200 bg-card px-[18px] py-4">
          {/* mb-5: Pico's default section margin in the prototype (.summary-block, 20 px). */}
          <div className="mb-5">
            <h4 className="m-0 mb-1.5 text-xs leading-[1.2] font-bold tracking-[0.05em] text-cf-slate-700 uppercase">
              {t('claimFile.conclusion.summary')}
            </h4>
            {conclusion.paragraphs.map((paragraph, index) => (
              <p key={index} className="m-0 text-sm leading-[1.7] text-cf-slate-600 [&+p]:mt-2">
                {paragraph}
              </p>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
