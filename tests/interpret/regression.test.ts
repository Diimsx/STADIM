import { describe, it, expect } from 'vitest';
import {
  interpretRegression,
  interpretationToText,
  strengthLabel,
} from '../../src/lib/interpret/regression';
import { simpleLinearRegression } from '../../src/lib/stats/regression';

const strong = simpleLinearRegression(
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  [2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1, 18.0, 20.2],
);
const weak = simpleLinearRegression(
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  [5.1, 3.9, 6.8, 4.2, 5.5, 7.1, 3.3, 6.0, 4.8, 5.9, 4.1, 6.4],
);
const negative = simpleLinearRegression(
  [2, 4, 5, 7, 8, 11, 13, 14, 15, 16],
  [50.2, 44.1, 42.9, 35.5, 33.0, 24.8, 18.1, 15, 12, 9.5],
);

describe('strengthLabel', () => {
  const cases: [number, string][] = [
    [0, 'sangat lemah'],
    [0.19, 'sangat lemah'],
    [0.2, 'lemah'],
    [0.39, 'lemah'],
    [0.4, 'sedang'],
    [0.59, 'sedang'],
    [0.6, 'kuat'],
    [0.79, 'kuat'],
    [0.8, 'sangat kuat'],
    [-0.95, 'sangat kuat'],
    [-0.5, 'sedang'],
  ];
  for (const [r, label] of cases)
    it(`|r|=${Math.abs(r)} -> ${label}`, () => expect(strengthLabel(r)).toBe(label));
});

describe('interpretRegression', () => {
  const text = (m: typeof strong, o = {}) => interpretationToText({ ...interpretRegression(m, o) });

  it('hubungan kuat positif dan signifikan', () => {
    const i = interpretRegression(strong, { xName: 'Jam belajar', yName: 'Nilai' });
    const all = i.paragraphs.join('\n');
    expect(all.includes('positif (searah)')).toBe(true);
    expect(all.includes('sangat kuat')).toBe(true);
    expect(all.includes('r = 0,9997')).toBe(true);
    expect(all.includes('R² = 0,9993')).toBe(true);
    expect(all.includes('99,93%')).toBe(true);
    expect(all.includes('H0 (b1 = 0) ditolak')).toBe(true);
    expect(all.includes('p < 0,0001')).toBe(true);
    expect(all.includes('kenaikan Nilai')).toBe(true);
    expect(all.includes('α = 0,05')).toBe(true);
  });

  it('tidak signifikan: tidak menyatakan "tidak ada hubungan"', () => {
    const i = interpretRegression(weak);
    const all = i.paragraphs.join('\n');
    expect(all.includes('tidak ditolak')).toBe(true);
    expect(all.includes('bukan bukti bahwa tidak ada hubungan')).toBe(true);
    expect(all.includes('ditolak.') && !all.includes('tidak ditolak')).toBe(false);
  });

  it('kemiringan negatif memakai kata "penurunan" dan tanda minus pada persamaan', () => {
    const all = interpretRegression(negative).paragraphs.join('\n');
    expect(all.includes('negatif (berlawanan arah)')).toBe(true);
    expect(all.includes('penurunan')).toBe(true);
    expect(all.includes('− ')).toBe(true);
  });

  it('tidak menyiratkan sebab-akibat', () => {
    const all = interpretRegression(strong).paragraphs.join('\n');
    expect(all.includes('bukan bukti sebab-akibat')).toBe(true);
    expect(/menyebabkan|disebabkan oleh/.test(all)).toBe(false);
  });

  it('memperingatkan sampel kecil (n < 10)', () => {
    const small = simpleLinearRegression([1, 2, 3, 4, 5], [2, 4, 5, 4, 6]);
    expect(interpretRegression(small).warnings.some((w) => w.includes('hanya 5'))).toBe(true);
    expect(interpretRegression(strong).warnings.length).toBe(0);
  });

  it('cocok sempurna: peringatan dan tanpa NaN', () => {
    const perfect = simpleLinearRegression(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      [3, 5, 7, 9, 11, 13, 15, 17, 19, 21],
    );
    const i = interpretRegression(perfect);
    expect(i.warnings.some((w) => w.includes('tepat berada pada satu garis'))).toBe(true);
    expect(/NaN|undefined/.test(i.paragraphs.join(' '))).toBe(false);
  });

  it('locale en memakai titik desimal', () => {
    expect(
      interpretRegression(strong, { locale: 'en' }).paragraphs.join(' ').includes('r = 0.9997'),
    ).toBe(true);
  });

  it('alpha mengikuti confidence model bila tidak diberikan', () => {
    const m99 = simpleLinearRegression(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      [2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1, 18.0, 20.2],
      { confidence: 0.99 },
    );
    expect(interpretRegression(m99).paragraphs.join(' ').includes('α = 0,01')).toBe(true);
    expect(interpretRegression(m99).paragraphs.join(' ').includes('interval kepercayaan 99%')).toBe(
      true,
    );
  });

  it('selalu menyertakan asumsi', () => {
    expect(interpretRegression(strong).assumptions.length).toBe(5);
    expect(text(strong).includes('Asumsi yang perlu diperiksa')).toBe(true);
  });

  it('nama variabel kustom muncul di teks', () => {
    expect(
      interpretRegression(strong, { xName: 'Dosis', yName: 'Respons' }).paragraphs[0].includes(
        '·Dosis',
      ),
    ).toBe(true);
  });
});
