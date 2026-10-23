import { describe, it, expect } from 'vitest';
import { independentTTest } from '../../src/lib/stats/ttest';
import { interpretTTest } from '../../src/lib/interpret/ttest';

describe('interpretTTest', () => {
  it('interpretasi hasil perbedaan signifikan (tolak H0)', () => {
    const g1 = [80, 85, 88, 90, 92, 85, 89];
    const g2 = [65, 70, 72, 68, 74, 71, 69];
    const res = independentTTest(g1, g2, { group1Name: 'Kelas A', group2Name: 'Kelas B' });
    const interp = interpretTTest(res);

    expect(interp.decision).toBe('reject');
    expect(interp.summary.includes('perbedaan yang signifikan secara statistik')).toBe(true);
    expect(interp.summary.includes('lebih tinggi')).toBe(true);
    expect(interp.paragraphs[2].includes("Cohen's d")).toBe(true);
  });

  it('interpretasi hasil tidak signifikan (gagal tolak H0)', () => {
    const g1 = [20, 22, 21, 23, 24, 25];
    const g2 = [21, 23, 22, 24, 23, 26];
    const res = independentTTest(g1, g2, { group1Name: 'Tim 1', group2Name: 'Tim 2' });
    const interp = interpretTTest(res);

    expect(interp.decision).toBe('fail_to_reject');
    expect(interp.summary.includes('Tidak ditemukan bukti perbedaan')).toBe(true);
  });
});
