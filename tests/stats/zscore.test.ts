import { describe, it, expect } from 'vitest';
import {
  calculateZScore,
  calculateZBetween,
  calculateZInverse,
  zFromX,
  xFromZ,
} from '../../src/lib/stats/zscore';
import { expectClose, expectStatsError } from '../helpers';

describe('zFromX and xFromZ', () => {
  it('konversi bolak-balik X dan Z', () => {
    const mean = 100;
    const sd = 15;
    const x = 130;
    const z = zFromX(x, mean, sd);
    expect(z).toBe(2);
    expect(xFromZ(z, mean, sd)).toBe(x);
  });

  it('nilai default mean=0, sd=1', () => {
    expect(zFromX(1.5)).toBe(1.5);
    expect(xFromZ(-2)).toBe(-2);
  });

  it('menolak sd <= 0 atau non-finite', () => {
    expectStatsError(() => zFromX(10, 0, 0), 'INVALID_PARAMETER');
    expectStatsError(() => zFromX(10, 0, -2), 'INVALID_PARAMETER');
    expectStatsError(() => zFromX(NaN, 0, 1), 'NON_FINITE');
    expectStatsError(() => xFromZ(1, Infinity, 1), 'NON_FINITE');
  });
});

describe('calculateZScore vs referensi statistik', () => {
  it('titik tengah z = 0', () => {
    const r = calculateZScore(0, 0, 1);
    expect(r.z).toBe(0);
    expect(r.leftTail).toBe(0.5);
    expect(r.rightTail).toBe(0.5);
    expect(r.twoTail).toBe(1.0);
    expect(r.centerArea).toBe(0.0);
    expect(r.percentile).toBe(50.0);
  });

  it('z = 1.0 (nilai 1 standar deviasi di atas rata-rata)', () => {
    const r = calculateZScore(115, 100, 15);
    expect(r.z).toBe(1);
    expectClose(r.leftTail, 0.8413447460685429, 1e-7);
    expectClose(r.rightTail, 0.15865525393145705, 1e-7);
    expectClose(r.twoTail, 0.3173105078629141, 1e-7);
    expectClose(r.centerArea, 0.6826894921370859, 1e-7);
    expectClose(r.percentile, 84.1344746, 1e-5);
  });

  it('z = 1.96 (signifikansi 5% dua sisi)', () => {
    const r = calculateZScore(1.959963984540054, 0, 1);
    expectClose(r.leftTail, 0.975, 1e-6);
    expectClose(r.rightTail, 0.025, 1e-6);
    expectClose(r.twoTail, 0.05, 1e-6);
    expectClose(r.centerArea, 0.95, 1e-6);
  });

  it('z negatif (-1.96)', () => {
    const r = calculateZScore(-1.959963984540054, 0, 1);
    expectClose(r.leftTail, 0.025, 1e-6);
    expectClose(r.rightTail, 0.975, 1e-6);
    expectClose(r.twoTail, 0.05, 1e-6);
    expectClose(r.centerArea, 0.95, 1e-6);
  });
});

describe('calculateZBetween', () => {
  it('aturan empiris: rentang [-1, 1] mencakup ~68.27%', () => {
    const r = calculateZBetween(-1, 1, 0, 1);
    expectClose(r.betweenArea, 0.68268949, 1e-6);
    expectClose(r.outsideArea, 0.31731051, 1e-6);
  });

  it('aturan empiris: rentang [-2, 2] mencakup ~95.45%', () => {
    const r = calculateZBetween(-2, 2, 0, 1);
    expectClose(r.betweenArea, 0.95449974, 1e-6);
    expectClose(r.outsideArea, 0.04550026, 1e-6);
  });

  it('aturan empiris: rentang [-3, 3] mencakup ~99.73%', () => {
    const r = calculateZBetween(-3, 3, 0, 1);
    expectClose(r.betweenArea, 0.9973002, 1e-5);
    expectClose(r.outsideArea, 0.0026998, 1e-4, 1e-5);
  });

  it('urutan x1 dan x2 dibalik tetap konsisten', () => {
    const a = calculateZBetween(10, 20, 15, 5);
    const b = calculateZBetween(20, 10, 15, 5);
    expect(a.betweenArea).toBe(b.betweenArea);
    expect(a.zLower).toBe(-1);
    expect(a.zUpper).toBe(1);
  });
});

describe('calculateZInverse', () => {
  it('mode left tail: p = 0.5 -> z = 0', () => {
    const r = calculateZInverse(0.5, 0, 1, 'left');
    expect(r.z).toBe(0);
    expect(r.x).toBe(0);
  });

  it('mode left tail: p = 0.975 -> z ~ 1.96', () => {
    const r = calculateZInverse(0.975, 100, 15, 'left');
    expectClose(r.z, 1.95996398, 1e-5);
    expectClose(r.x, 100 + 1.95996398 * 15, 1e-4);
  });

  it('mode right tail: p = 0.05 -> z ~ 1.645', () => {
    const r = calculateZInverse(0.05, 0, 1, 'right');
    expectClose(r.z, 1.6448536, 1e-5);
  });

  it('mode center: area tengah 95% -> z ~ 1.96, rentang [-1.96, 1.96]', () => {
    const r = calculateZInverse(0.95, 0, 1, 'center');
    expectClose(r.z, 1.95996398, 1e-5);
    expect(r.zRange).toBeDefined();
    if (r.zRange) {
      expectClose(r.zRange[0], -1.95996398, 1e-5);
      expectClose(r.zRange[1], 1.95996398, 1e-5);
    }
  });

  it('mode two-tail: dua ekor 5% -> z ~ 1.96', () => {
    const r = calculateZInverse(0.05, 0, 1, 'two-tail');
    expectClose(r.z, 1.95996398, 1e-5);
  });

  it('validasi parameter probabilitas', () => {
    expectStatsError(() => calculateZInverse(0, 0, 1), 'INVALID_PARAMETER');
    expectStatsError(() => calculateZInverse(1, 0, 1), 'INVALID_PARAMETER');
    expectStatsError(() => calculateZInverse(-0.1, 0, 1), 'INVALID_PARAMETER');
    expectStatsError(() => calculateZInverse(1.05, 0, 1), 'INVALID_PARAMETER');
  });
});
