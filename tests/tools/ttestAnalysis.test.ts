import { describe, it, expect } from 'vitest';
import {
  parseNumberList,
  analyzeIndependentTTest,
  buildTTestTables,
  TTEST_SAMPLE_METODE,
} from '../../src/lib/tools/ttestAnalysis';

describe('parseNumberList', () => {
  it('memisahkan angka dengan berbagai delimiter dan desimal koma', () => {
    const res = parseNumberList('12,5 14; 16.8\n18\t20,2');
    expect(res.values).toEqual([12.5, 14, 16.8, 18, 20.2]);
    expect(res.invalidTokens).toEqual([]);
  });

  it('mendeteksi token tidak valid', () => {
    const res = parseNumberList('10, abc, 20, def');
    expect(res.values).toEqual([10, 20]);
    expect(res.invalidTokens).toEqual(['abc', 'def']);
  });
});

describe('analyzeIndependentTTest', () => {
  it('menghasilkan model valid dari data contoh metode mengajar', () => {
    const outcome = analyzeIndependentTTest(TTEST_SAMPLE_METODE.data1, TTEST_SAMPLE_METODE.data2, {
      group1Name: TTEST_SAMPLE_METODE.name1,
      group2Name: TTEST_SAMPLE_METODE.name2,
    });

    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      expect(outcome.result.group1.n).toBe(15);
      expect(outcome.result.group2.n).toBe(15);
      expect(outcome.result.meanDifference > 0).toBe(true);
      expect(outcome.result.welch.p < 0.001).toBe(true);
    }
  });

  it('melaporkan galat parsing jika ada teks bukan angka', () => {
    const outcome = analyzeIndependentTTest('10, 20, xyz', '15, 25, 30');
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.kind).toBe('parse');
      expect(outcome.messages[0].includes('xyz')).toBe(true);
    }
  });

  it('melaporkan galat statistik jika data terlalu sedikit', () => {
    const outcome = analyzeIndependentTTest('10', '15, 25');
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.kind).toBe('stats');
    }
  });

  it('membangun tabel hasil t-test dengan benar', () => {
    const outcome = analyzeIndependentTTest(TTEST_SAMPLE_METODE.data1, TTEST_SAMPLE_METODE.data2, {
      group1Name: 'Eksperimen',
      group2Name: 'Kontrol',
    });
    expect(outcome.ok).toBe(true);
    if (outcome.ok) {
      const tables = buildTTestTables(outcome.result, 'Eksperimen', 'Kontrol');
      expect(tables.length).toBe(3);
      expect(tables[0].id).toBe('descriptive');
      expect(tables[1].id).toBe('ttest-comparison');
      expect(tables[2].id).toBe('variance-effect');
      expect(tables[0].rows.length).toBe(2);
      expect(tables[1].rows.length).toBe(2);
      expect(tables[2].rows.length).toBe(3);
    }
  });
});
