import { describe, expect, it } from 'vitest';
import { safeReturnTo } from './returnTo';

describe('safeReturnTo (open-redirect protection)', () => {
  it('defaults to the Dashboard', () => {
    expect(safeReturnTo(null)).toBe('/dashboard');
    expect(safeReturnTo('')).toBe('/dashboard');
  });

  it('keeps same-site paths', () => {
    expect(safeReturnTo('/claims/abc?tab=x')).toBe('/claims/abc?tab=x');
  });

  it('rejects other sites and loops', () => {
    expect(safeReturnTo('https://evil.example')).toBe('/dashboard');
    expect(safeReturnTo('//evil.example')).toBe('/dashboard');
    expect(safeReturnTo('/\\evil.example')).toBe('/dashboard');
    expect(safeReturnTo('/login?returnTo=/x')).toBe('/dashboard');
    expect(safeReturnTo('/forbidden')).toBe('/dashboard');
  });
});
