import { describe, it, expect } from 'vitest';
import { calculateZScore, calculateZBetween, calculateZInverse } from '../../src/lib/stats/zscore';
import {
  interpretZScore,
  interpretZBetween,
  interpretZInverse,
} from '../../src/lib/interpret/zscore';

describe('interpretZScore', () => {
  it('interpretasi nilai z positif umum', () => {
    const res = calculateZScore(115, 100, 15);
    const interp = interpretZScore(res);
    expect(interp.summary.includes('1,00 standar deviasi di atas rata-rata')).toBe(true);
    expect(interp.category).toBe('Sangat Umum (±1σ)');
    expect(interp.paragraphs[1].includes('persentil ke-84,13%')).toBe(true);
    expect(interp.warnings.length).toBe(1);
  });

  it('interpretasi nilai z negatif', () => {
    const res = calculateZScore(70, 100, 15);
    const interp = interpretZScore(res);
    expect(interp.summary.includes('standar deviasi di bawah rata-rata')).toBe(true);
    expect(interp.category).toBe('Umum (±2σ)');
  });

  it('peringatan pencilan pada z > 3', () => {
    const res = calculateZScore(150, 100, 15); // z = 3.333
    const interp = interpretZScore(res);
    expect(interp.category.includes('Pencilan')).toBe(true);
    expect(interp.warnings.length).toBe(2);
    expect(interp.warnings[1].includes('pencilan')).toBe(true);
  });
});

describe('interpretZBetween', () => {
  it('interpretasi area antara dua nilai', () => {
    const res = calculateZBetween(85, 115, 100, 15);
    const interp = interpretZBetween(res);
    expect(interp.summary.includes('Peluang menemukan nilai di antara')).toBe(true);
    expect(interp.summary.includes('68,27%')).toBe(true);
    expect(interp.paragraphs[0].includes('68,27%')).toBe(true);
  });
});

describe('interpretZInverse', () => {
  it('interpretasi persentil invers (left tail)', () => {
    const res = calculateZInverse(0.95, 100, 15, 'left');
    const interp = interpretZInverse(res);
    expect(interp.summary.includes('Batas nilai untuk persentil ke-95,00%')).toBe(true);
    expect(interp.paragraphs[0].includes('X = 124,67')).toBe(true);
  });

  it('interpretasi center area 95%', () => {
    const res = calculateZInverse(0.95, 100, 15, 'center');
    const interp = interpretZInverse(res);
    expect(interp.summary.includes('Rentang tengah 95,00%')).toBe(true);
  });
});
