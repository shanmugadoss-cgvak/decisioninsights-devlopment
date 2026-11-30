import { routes } from '@/constants/routes';

/**
 * Where to go after sign-in. Only same-site paths are accepted ("/claims/…"), never a full
 * URL or a protocol-relative "//host" link, so the parameter can't send the adjudicator to
 * another website (open-redirect protection). Claim IDs are opaque; no personal data is put
 * in this parameter (docs/04 §6).
 */
export function safeReturnTo(value: string | null | undefined): string {
  if (!value) return routes.dashboard;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\'))
    return routes.dashboard;
  if (value.startsWith(routes.login) || value.startsWith(routes.forbidden)) return routes.dashboard;
  return value;
}
