import { cn } from '@/utils/cn';

/**
 * A grey placeholder bar shaped like the content that is loading (DI-FR-SH-08). Static,
 * with no shimmer, so it needs no reduced-motion variant. Hidden from assistive technology;
 * the loading area itself carries aria-busy and a "Loading" label.
 */
export function Skeleton({ className }: { readonly className?: string }) {
  return <span aria-hidden="true" className={cn('block rounded-xs bg-line-soft', className)} />;
}
