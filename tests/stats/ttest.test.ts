import { describe, it, expect } from 'vitest';
import { independentTTest } from '../../src/lib/stats/ttest';
import { expectClose, expectStatsError } from '../helpers';

describe('independentTTest vs SciPy referensi', () => {
  const g1 = [19, 22, 24, 24, 25, 25, 26, 26, 28, 32];
  const g2 = [16, 20, 22, 22, 23, 24, 25, 27, 28, 30];

  it('menghitung statistik deskriptif kedua kelompok', () => {
    const res = independentTTest(g1, g2);
    expect(res.group1.n).toBe(10);
    expect(res.group2.n).toBe(10);
    expectClose(res.group1.mean, 25.1, 1e-9);
    expectClose(res.group2.mean, 23.7, 1e-9);
    expectClose(res.meanDifference, 1.4, 1e-9);
    expectClose(res.group1.variance, 11.877777777777778, 1e-7);
    expectClose(res.group2.variance, 16.677777777777777, 1e-7);
  });

  it('Student t-test (equal_var=True di SciPy)', () => {
    const res = independentTTest(g1, g2);
    expect(res.student.df).toBe(18);
    expectClose(res.student.t, 0.828481335, 1e-6);
    expectClose(res.student.p, 0.418247, 1e-4);
    expectClose(res.student.standardError, 1.689839, 1e-5);
  });

  it('Welch t-test (equal_var=False di SciPy)', () => {
    const res = independentTTest(g1, g2);
    expectClose(res.welch.df, 17.50537876, 1e-5);
    expectClose(res.welch.t, 0.828481335, 1e-6);
    expectClose(res.welch.p, 0.418551, 1e-4);
  });

  it('Effect Size (Cohen d dan Hedges g)', () => {
    const res = independentTTest(g1, g2);
    expectClose(res.cohensD, 0.370508, 1e-4);
    // Hedges g sedikit lebih kecil dari Cohen d (koreksi sampel kecil)
    expect(Math.abs(res.hedgesG) < Math.abs(res.cohensD)).toBe(true);
    expectClose(res.hedgesG, 0.354853, 1e-4);
  });

  it('Uji satu sisi (alternative: less dan greater)', () => {
    const resTwo = independentTTest(g1, g2, { alternative: 'two-sided' });
    const resGreater = independentTTest(g1, g2, { alternative: 'greater' });
    const resLess = independentTTest(g1, g2, { alternative: 'less' });

    expectClose(resGreater.student.p, resTwo.student.p / 2, 1e-6);
    expectClose(resLess.student.p, 1 - resTwo.student.p / 2, 1e-6);
  });

  it('Uji kesamaan varians (F-Test)', () => {
    const res = independentTTest(g1, g2);
    expectClose(res.varianceTest.f, 16.6777778 / 11.8777778, 1e-4);
    expect(res.varianceTest.equalVarianceAssumed).toBe(true);
  });
});

describe('independentTTest kasus tepi dan galat', () => {
  it('jumlah sampel tidak sama (unbalanced)', () => {
    const g1 = [10, 12, 14, 15, 18];
    const g2 = [20, 22, 23, 25, 27, 28, 30];
    const res = independentTTest(g1, g2);
    expect(res.group1.n).toBe(5);
    expect(res.group2.n).toBe(7);
    expect(res.student.df).toBe(10);
    expect(res.student.t < 0).toBe(true);
    expect(res.student.p < 0.05).toBe(true);
  });

  it('menolak kelompok kosong', () => {
    expectStatsError(() => independentTTest([], [1, 2, 3]), 'EMPTY_INPUT');
    expectStatsError(() => independentTTest([1, 2, 3], []), 'EMPTY_INPUT');
  });

  it('menolak n < 2', () => {
    expectStatsError(() => independentTTest([5], [1, 2, 3]), 'TOO_FEW_POINTS');
    expectStatsError(() => independentTTest([1, 2, 3], [4]), 'TOO_FEW_POINTS');
  });

  it('menolak non-finite', () => {
    expectStatsError(() => independentTTest([1, NaN], [2, 3]), 'NON_FINITE');
    expectStatsError(() => independentTTest([1, 2], [2, Infinity]), 'NON_FINITE');
  });

  it('menolak tingkat kepercayaan tidak valid', () => {
    expectStatsError(
      () => independentTTest([1, 2], [3, 4], { confidence: 0 }),
      'INVALID_PARAMETER',
    );
    expectStatsError(
      () => independentTTest([1, 2], [3, 4], { confidence: 1 }),
      'INVALID_PARAMETER',
    );
  });
});
