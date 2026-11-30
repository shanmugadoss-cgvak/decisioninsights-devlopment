import type { ReactNode } from 'react';

/**
 * The sign-in page background and card (prototype `.login-page` / `.login-card`,
 * app-new.css 305–410). Also used by the access-denied, not-found and temporary pages,
 * whose own designs are TBD (docs/03 §2.8).
 */
export function AuthLayout({ children }: { readonly children: ReactNode }) {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden [background:var(--pv-login-bg)] before:pointer-events-none before:absolute before:-top-[180px] before:-left-[150px] before:size-[480px] before:rounded-full before:border before:border-[var(--pv-login-circle-a-border)] before:content-[''] before:[background:var(--pv-login-circle-a-fill)] after:pointer-events-none after:absolute after:-right-[210px] after:-bottom-[180px] after:size-[560px] after:rounded-full after:border after:border-[var(--pv-login-circle-b-border)] after:content-[''] after:[background:var(--pv-login-circle-b-fill)]">
      <span
        aria-hidden="true"
        className="absolute top-[23%] left-[4%] size-[150px] [mask-image:var(--pv-login-dots-mask)] [background-size:20px_20px] opacity-[0.34] [background:var(--pv-login-dots)]"
      />
      <span
        aria-hidden="true"
        className="absolute right-[5%] bottom-[17%] size-[150px] [mask-image:var(--pv-login-dots-mask)] [background-size:20px_20px] opacity-[0.34] [background:var(--pv-login-dots)]"
      />
      <div className="relative z-[2] w-[510px] rounded-xl border border-[var(--pv-login-card-border)] bg-[var(--pv-login-card-bg)] px-12 pt-[46px] pb-12 shadow-[var(--shadow-lg),var(--inset-highlight)] backdrop-blur-[16px] before:absolute before:top-0 before:right-[52px] before:left-[52px] before:h-[3px] before:rounded-[0_0_4px_4px] before:content-[''] before:[background:var(--pv-login-accent-bar)]">
        {children}
      </div>
    </main>
  );
}

/** The DecisionInsights wordmark with the DI mark (prototype `.login-logo`; Q2). */
export function BrandMark({ start, accent }: { readonly start: string; readonly accent: string }) {
  return (
    <>
      <span
        aria-hidden="true"
        className="grid size-[38px] place-items-center rounded-[11px] border border-[var(--pv-login-mark-border)] bg-linear-145 from-brand-600 to-navy-900 text-[13px] font-extrabold tracking-[-0.04em] text-text-inverse shadow-[var(--pv-brand-mark-shadow)]"
      >
        DI
      </span>
      <strong className="text-[28px] leading-[1.5] font-bold tracking-[-0.045em]">
        {start}
        <span className="text-brand-700">{accent}</span>
      </strong>
    </>
  );
}
