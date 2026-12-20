import { describe, it, expect, vi } from 'vitest';
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }) }));
import { isAdult } from './session';

describe('isAdult', () => {
  const now = new Date(Date.UTC(2026, 11, 20));
  it('accepts someone who turned 18 today', () => expect(isAdult('2008-12-20', now)).toBe(true));
  it('rejects someone who turns 18 tomorrow', () => expect(isAdult('2008-12-21', now)).toBe(false));
  it('rejects impossible dates', () => expect(isAdult('2000-02-31', now)).toBe(false));
  it('rejects bad formats', () => expect(isAdult('12/20/2000', now)).toBe(false));
});
