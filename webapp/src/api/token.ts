/**
 * Access token held in memory only — never localStorage, sessionStorage or cookies
 * readable by JavaScript (docs/04 §9; FedRAMP SC-23, SC-28).
 */
let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
}
