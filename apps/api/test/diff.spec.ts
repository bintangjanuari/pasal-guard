import { describe, expect, it } from 'vitest';
import { computeTextDiff } from '../src/contracts/diff.util';

describe('computeTextDiff', () => {
  it('highlights word-level additions and removals between contract versions', () => {
    const v1 = 'Pembayaran dilakukan maksimal NET 90 setelah invoice diterima.';
    const v2 = 'Pembayaran dilakukan maksimal NET 14 setelah invoice diterima dengan denda 1%.';

    const result = computeTextDiff(v1, v2);

    expect(result.stats.addedChars).toBeGreaterThan(0);
    expect(result.stats.removedChars).toBeGreaterThan(0);
    expect(result.segments.some((s) => s.type === 'DELETE' && s.text.includes('90'))).toBe(true);
    expect(result.segments.some((s) => s.type === 'INSERT' && s.text.includes('14'))).toBe(true);
  });
});

