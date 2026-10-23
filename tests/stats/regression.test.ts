import { describe, it, expect } from 'vitest';
import {
  simpleLinearRegression,
  predict,
  meanResponseInterval,
  predictionInterval,
} from '../../src/lib/stats/regression';
import { mean, variance, sd, sumSquaredDeviations } from '../../src/lib/stats/descriptive';
import { expectClose, expectStatsError, loadFixture } from '../helpers';

const fx = loadFixture('regression.json').datasets as Record<string, any>;

describe('simpleLinearRegression vs referensi (eksak rasional + SciPy)', () => {
  for (const [name, d] of Object.entries(fx)) {
    describe(name, () => {
      const m = simpleLinearRegression(d.x, d.y);
      const tolAbsB0 = 1e-9 * Math.max(1, Math.abs(d.b0));

      it('koefisien, korelasi, R²', () => {
        expect(m.n).toBe(d.n);
        expectClose(m.b1, d.b1, 1e-9, 1e-12, 'b1');
        expectClose(m.b0, d.b0, 1e-9, tolAbsB0 * 1e-3 + 1e-12, 'b0');
        expectClose(m.r, d.r, 1e-9, 1e-12, 'r');
        expectClose(m.r2, d.r2, 1e-9, 1e-12, 'r2');
        expectClose(m.adjR2, d.adjR2, 1e-9, 1e-12, 'adjR2');
        expectClose(m.seRegression, d.seRegression, 1e-9, 0, 'seRegression');
      });

      it('koefisien: SE, t, p', () => {
        expectClose(m.slope.standardError, d.seB1, 1e-9, 0, 'seB1');
        expectClose(m.intercept.standardError, d.seB0, 1e-9, 0, 'seB0');
        expectClose(m.slope.t, d.tB1, 1e-9, 0, 'tB1');
        expectClose(m.intercept.t, d.tB0, 1e-8, 1e-6, 'tB0');
        expectClose(m.slope.p, d.pB1, 1e-6, 1e-300, 'pB1');
        expectClose(m.intercept.p, d.pB0, 1e-6, 1e-12, 'pB0');
      });

      it('ANOVA', () => {
        expectClose(m.anova.regression.ss, d.ssRegression, 1e-9, 0, 'SSR');
        expectClose(m.anova.residual.ss, d.ssResidual, 1e-9, 0, 'SSE');
        expectClose(m.anova.total.ss, d.ssTotal, 1e-9, 0, 'SST');
        expect(m.anova.residual.df).toBe(d.n - 2);
        expect(m.anova.total.df).toBe(d.n - 1);
        expectClose(m.anova.f, d.F, 1e-9, 0, 'F');
        expectClose(m.anova.p, d.pF, 1e-6, 1e-300, 'pF');
        // F = t² untuk regresi sederhana
        expectClose(m.anova.f, m.slope.t * m.slope.t, 1e-9, 0, 'F = t²');
      });

      it('nilai terprediksi dan residual', () => {
        m.fitted.forEach((v: number, i: number) =>
          expectClose(v, d.fitted[i], 1e-9, 1e-9, `fitted[${i}]`),
        );
        m.residuals.forEach((v: number, i: number) =>
          expectClose(v, d.residuals[i], 1e-7, 1e-9, `resid[${i}]`),
        );
      });

      for (const conf of ['0.9', '0.95', '0.99']) {
        it(`CI ${Number(conf) * 100}%`, () => {
          const c = d.ci[conf];
          const mc = simpleLinearRegression(d.x, d.y, { confidence: Number(conf) });
          expectClose(mc.tCritical, c.tCrit, 1e-9, 0, 'tCrit');
          expectClose(mc.slope.ci[0], c.b1[0], 1e-9, 1e-9, 'b1 lo');
          expectClose(mc.slope.ci[1], c.b1[1], 1e-9, 1e-9, 'b1 hi');
          expectClose(mc.intercept.ci[0], c.b0[0], 1e-9, 1e-6, 'b0 lo');
          expectClose(mc.intercept.ci[1], c.b0[1], 1e-9, 1e-6, 'b0 hi');
        });
      }
    });
  }

  it('dataset emas dari plan.md', () => {
    const m = simpleLinearRegression(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      [2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1, 18.0, 20.2],
    );
    expectClose(m.b1, 2.0072727272727273, 1e-12);
    expect(Math.abs(m.b0)).toBeLessThan(1e-9);
    expectClose(m.r, 0.9996697883603308, 1e-9);
    expectClose(m.r2, 0.9993396857603887, 1e-9);
    expectClose(m.slope.p, 5.199666229089358e-14, 1e-6);
    expectClose(m.seRegression, 0.16569413222726204, 1e-9);
    expectClose(m.tCritical, 2.306004135204166, 1e-12);
  });
});

describe('simpleLinearRegression: sifat dan kasus tepi', () => {
  it('korelasi negatif bertanda negatif', () => {
    const m = simpleLinearRegression([1, 2, 3, 4], [8, 6, 5, 1]);
    expect(m.r).toBeLessThan(0);
    expect(m.b1).toBeLessThan(0);
  });

  it('cocok sempurna: tanpa NaN, flag perfectFit', () => {
    const m = simpleLinearRegression([1, 2, 3, 4], [3, 5, 7, 9]); // y = 1 + 2x
    expect(m.perfectFit).toBe(true);
    expectClose(m.b1, 2, 1e-12);
    expectClose(m.b0, 1, 1e-12);
    expect(m.r2).toBe(1);
    expect(m.anova.p).toBe(0);
    expect(Number.isNaN(m.slope.t)).toBe(false);
    expect(Number.isNaN(m.anova.f)).toBe(false);
    expect(m.slope.p).toBe(0);
  });

  it('tidak memutasi input', () => {
    const x = [3, 1, 2];
    const y = [2, 1, 4];
    simpleLinearRegression(x, y);
    expect(x).toEqual([3, 1, 2]);
    expect(y).toEqual([2, 1, 4]);
  });

  it('galat: panjang berbeda', () =>
    expectStatsError(() => simpleLinearRegression([1, 2, 3], [1, 2]), 'LENGTH_MISMATCH'));
  it('galat: kosong', () => expectStatsError(() => simpleLinearRegression([], []), 'EMPTY_INPUT'));
  it('galat: n < 3', () =>
    expectStatsError(() => simpleLinearRegression([1, 2], [1, 2]), 'TOO_FEW_POINTS'));
  it('galat: X konstan', () =>
    expectStatsError(() => simpleLinearRegression([2, 2, 2], [1, 2, 3]), 'ZERO_VARIANCE_X'));
  it('galat: Y konstan', () =>
    expectStatsError(() => simpleLinearRegression([1, 2, 3], [5, 5, 5]), 'ZERO_VARIANCE_Y'));
  it('galat: NaN', () =>
    expectStatsError(() => simpleLinearRegression([1, 2, NaN], [1, 2, 3]), 'NON_FINITE'));
  it('galat: Infinity', () =>
    expectStatsError(() => simpleLinearRegression([1, 2, 3], [1, Infinity, 3]), 'NON_FINITE'));
  it('galat: confidence tidak valid', () => {
    expectStatsError(
      () => simpleLinearRegression([1, 2, 3], [1, 3, 2], { confidence: 1 }),
      'INVALID_PARAMETER',
    );
    expectStatsError(
      () => simpleLinearRegression([1, 2, 3], [1, 3, 2], { confidence: 0 }),
      'INVALID_PARAMETER',
    );
  });

  it('predict', () => {
    const m = simpleLinearRegression([1, 2, 3, 4], [3, 5, 7, 9]);
    expectClose(predict(m, 10), 21, 1e-12);
    expectStatsError(() => predict(m, NaN), 'NON_FINITE');
  });
});

describe('descriptive', () => {
  it('mean stabil pada offset besar', () =>
    expectClose(mean([1e9 + 1, 1e9 + 2, 1e9 + 3]), 1e9 + 2, 1e-15));
  it('varians sampel: [2,4,4,4,5,5,7,9] = 32/7', () => {
    expectClose(variance([2, 4, 4, 4, 5, 5, 7, 9]), 32 / 7, 1e-14);
    expectClose(sd([2, 4, 4, 4, 5, 5, 7, 9]), Math.sqrt(32 / 7), 1e-14);
    expectClose(sumSquaredDeviations([2, 4, 4, 4, 5, 5, 7, 9]), 32, 1e-14);
  });
  it('varians pada offset besar tidak runtuh', () =>
    expectClose(variance([1e9 + 1, 1e9 + 2, 1e9 + 3]), 1, 1e-9));
  it('galat', () => {
    expectStatsError(() => mean([]), 'EMPTY_INPUT');
    expectStatsError(() => variance([1]), 'TOO_FEW_POINTS');
    expectStatsError(() => mean([1, NaN]), 'NON_FINITE');
  });
});

describe('meanResponseInterval vs referensi eksak (95%)', () => {
  for (const [name, d] of Object.entries(fx)) {
    it(name, () => {
      const m = simpleLinearRegression(d.x, d.y, { confidence: 0.95 });
      for (const b of d.band95 as { x: number; fit: number; lower: number; upper: number }[]) {
        const r = meanResponseInterval(m, b.x);
        const span = Math.max(1, Math.abs(b.fit));
        expectClose(r.fit, b.fit, 1e-9, 1e-9 * span, `fit @${b.x}`);
        expectClose(r.lower, b.lower, 1e-9, 1e-9 * span, `lower @${b.x}`);
        expectClose(r.upper, b.upper, 1e-9, 1e-9 * span, `upper @${b.x}`);
      }
    });
  }
  it('pita paling sempit di x rata-rata', () => {
    const m = simpleLinearRegression([1, 2, 3, 4, 5], [2, 4, 5, 4, 6]);
    const at = (x: number) => {
      const r = meanResponseInterval(m, x);
      return r.upper - r.lower;
    };
    expect(at(m.meanX) < at(1)).toBe(true);
    expect(at(m.meanX) < at(5)).toBe(true);
  });
  it('menolak x bukan angka hingga', () => {
    const m = simpleLinearRegression([1, 2, 3], [1, 3, 2]);
    expectStatsError(() => meanResponseInterval(m, Infinity), 'NON_FINITE');
  });
});

describe('predictionInterval vs referensi (pecahan eksak + SciPy t kritis, 95%)', () => {
  for (const [name, d] of Object.entries(fx)) {
    it(name, () => {
      const m = simpleLinearRegression(d.x, d.y); // confidence 0.95
      for (const b of d.bands95 as any[]) {
        const ci = meanResponseInterval(m, b.x);
        const pi = predictionInterval(m, b.x);
        const absTol = 1e-9 * Math.max(1, Math.abs(b.fit));
        expectClose(ci.lower, b.ciLower, 1e-9, absTol, `ciLower x=${b.x}`);
        expectClose(ci.upper, b.ciUpper, 1e-9, absTol, `ciUpper x=${b.x}`);
        expectClose(pi.fit, b.fit, 1e-9, absTol, `fit x=${b.x}`);
        expectClose(pi.standardError, b.sePred, 1e-9, 0, `sePred x=${b.x}`);
        expectClose(pi.lower, b.piLower, 1e-9, absTol, `piLower x=${b.x}`);
        expectClose(pi.upper, b.piUpper, 1e-9, absTol, `piUpper x=${b.x}`);
      }
    });
  }
  it('lebih lebar dari interval rata-rata dan simetris di sekitar ŷ', () => {
    const m = simpleLinearRegression([1, 2, 3, 4, 5], [2, 4, 5, 4, 6]);
    const ci = meanResponseInterval(m, 3);
    const pi = predictionInterval(m, 3);
    expect(pi.upper - pi.lower > ci.upper - ci.lower).toBe(true);
    expectClose((pi.lower + pi.upper) / 2, pi.fit, 1e-12);
  });
  it('menolak x bukan angka hingga', () => {
    const m = simpleLinearRegression([1, 2, 3, 4], [2, 4, 5, 7]);
    expectStatsError(() => predictionInterval(m, NaN), 'NON_FINITE');
  });
});
