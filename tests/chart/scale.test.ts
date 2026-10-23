import { describe, it, expect } from 'vitest';
import { niceScale, formatTick, stepDecimals, linearMap } from '../../src/lib/chart/scale';

describe('niceScale', () => {
  it('0..10 -> kelipatan bulat', () => {
    const s = niceScale(0, 10, 6);
    expect(s.ticks).toEqual([0, 2, 4, 6, 8, 10]);
    expect(s.min).toBe(0);
    expect(s.max).toBe(10);
  });
  it('mencakup rentang data', () => {
    const s = niceScale(0.3, 9.4, 6);
    expect(s.min <= 0.3).toBe(true);
    expect(s.max >= 9.4).toBe(true);
  });
  it('rentang pecahan tanpa derau float', () => {
    const s = niceScale(0, 1, 6);
    expect(s.ticks).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
  });
  it('rentang negatif ke positif', () => {
    const s = niceScale(-3.2, 7.9, 6);
    expect(s.ticks.includes(0)).toBe(true);
    expect(s.min <= -3.2 && s.max >= 7.9).toBe(true);
  });
  it('skala besar (x ≈ 1e6, rentang sempit)', () => {
    const s = niceScale(1000000.4, 1000013.2, 6);
    expect(s.min <= 1000000.4 && s.max >= 1000013.2).toBe(true);
    expect(s.ticks.length >= 3 && s.ticks.length <= 9).toBe(true);
  });
  it('min = max diperluas', () => {
    const s = niceScale(5, 5);
    expect(s.min < 5 && s.max > 5).toBe(true);
  });
  it('urutan terbalik ditukar', () => expect(niceScale(10, 0).min).toBe(0));
  it('menolak non-hingga', () => {
    let threw = false;
    try {
      niceScale(NaN, 1);
    } catch {
      threw = true;
    }
    expect(threw).toBe(true);
  });
  it('jumlah tick wajar', () => {
    for (const [a, b] of [
      [0, 7],
      [0, 100],
      [13, 88],
      [0.001, 0.009],
      [-1e6, 3e6],
    ]) {
      const n = niceScale(a, b, 6).ticks.length;
      expect(n >= 3 && n <= 10).toBe(true);
    }
  });
});

describe('stepDecimals', () => {
  it('bilangan bulat', () => expect(stepDecimals(2)).toBe(0));
  it('0,5 -> 1', () => expect(stepDecimals(0.5)).toBe(1));
  it('0,2 -> 1', () => expect(stepDecimals(0.2)).toBe(1));
  it('0,05 -> 2', () => expect(stepDecimals(0.05)).toBe(2));
  it('250 -> 0', () => expect(stepDecimals(250)).toBe(0));
});

describe('formatTick', () => {
  it('locale id: koma desimal dan titik ribuan', () => {
    expect(formatTick(1234.5, 1, 'id')).toBe('1.234,5');
    expect(formatTick(1000000, 0, 'id')).toBe('1.000.000');
  });
  it('locale en', () => expect(formatTick(1234.5, 1, 'en')).toBe('1,234.5'));
  it('tanpa -0', () => {
    expect(formatTick(-0, 1, 'id')).toBe('0,0');
    expect(formatTick(-0.00001, 1, 'id')).toBe('0,0');
  });
});

describe('linearMap', () => {
  it('memetakan domain ke rentang', () => {
    const f = linearMap([0, 10], [100, 200]);
    expect(f(0)).toBe(100);
    expect(f(5)).toBe(150);
    expect(f(10)).toBe(200);
  });
  it('rentang terbalik (sumbu Y)', () => expect(linearMap([0, 10], [300, 100])(10)).toBe(100));
  it('domain nol tidak menghasilkan NaN', () =>
    expect(Number.isNaN(linearMap([5, 5], [0, 10])(5))).toBe(false));
});
