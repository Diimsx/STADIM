import { describe, it, expect } from 'vitest';
import {
  analyzeRegression,
  rowsToText,
  textToRows,
  REGRESSION_SAMPLE,
  STATS_ERROR_MESSAGES,
} from '../../src/lib/tools/regressionAnalysis';

describe('analyzeRegression', () => {
  it('data contoh bawaan menghasilkan model valid (n=15) dengan header terdeteksi', () => {
    const r = analyzeRegression(REGRESSION_SAMPLE);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.model.n).toBe(15);
      expect(r.parsed.header).toEqual(['Jam belajar', 'Nilai ujian']);
      expect(r.model.b1 > 0).toBe(true);
      expect(r.model.r2 > 0.9).toBe(true);
    }
  });

  it('koma desimal Indonesia dan titik desimal memberi hasil identik', () => {
    const a = analyzeRegression('1,5\t2,5\n2\t4,25\n3\t6\n4\t8,1');
    const b = analyzeRegression('1.5\t2.5\n2\t4.25\n3\t6\n4\t8.1');
    expect(a.ok && b.ok).toBe(true);
    if (a.ok && b.ok) expect(a.model.b1).toBe(b.model.b1);
  });

  it('kosong -> pesan EMPTY_INPUT', () => {
    const r = analyzeRegression('');
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.kind).toBe('stats');
      expect(r.messages[0]).toBe(STATS_ERROR_MESSAGES.EMPTY_INPUT);
    }
  });

  it('baris bermasalah: TIDAK menghitung dan menyebut nomor baris', () => {
    const r = analyzeRegression('1\t2\n2\tabc\n3\t6\n4\t8');
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.kind).toBe('parse');
      expect(r.messages).toEqual(['Baris 2: "abc" bukan angka.']);
      expect(r.parsed.x.length).toBe(3); // data valid tetap tersedia untuk pratinjau
    }
  });

  it('jumlah kolom salah dilaporkan', () => {
    const r = analyzeRegression('1\t2\n3\n4\t5\t6');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.messages.length).toBe(2);
  });

  it('galat statistik dipetakan ke pesan Indonesia', () => {
    const cases: [string, keyof typeof STATS_ERROR_MESSAGES][] = [
      ['1\t2\n2\t3', 'TOO_FEW_POINTS'],
      ['1\t2\n1\t3\n1\t5', 'ZERO_VARIANCE_X'],
      ['1\t2\n2\t2\n3\t2', 'ZERO_VARIANCE_Y'],
    ];
    for (const [text, code] of cases) {
      const r = analyzeRegression(text);
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.code).toBe(code);
        expect(r.messages[0]).toBe(STATS_ERROR_MESSAGES[code]);
      }
    }
  });

  it('CSV dengan delimiter koma', () => {
    const r = analyzeRegression('x,y\n1.5,2\n2.5,4.1\n3,5.9\n4,8', { delimiter: ',' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.parsed.header).toEqual(['x', 'y']);
  });

  it('confidence diteruskan', () => {
    const r = analyzeRegression('1\t2\n2\t4.1\n3\t5.9\n4\t8.3', { confidence: 0.99 });
    expect(r.ok && r.model.confidence).toBe(0.99);
  });

  it('confidence tidak valid -> pesan, bukan crash', () => {
    const r = analyzeRegression('1\t2\n2\t4.1\n3\t5.9', { confidence: 2 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe('INVALID_PARAMETER');
  });

  it('semua kode galat punya pesan', () => {
    for (const code of [
      'EMPTY_INPUT',
      'LENGTH_MISMATCH',
      'TOO_FEW_POINTS',
      'NON_FINITE',
      'ZERO_VARIANCE_X',
      'ZERO_VARIANCE_Y',
      'INVALID_PARAMETER',
    ] as const) {
      expect(typeof STATS_ERROR_MESSAGES[code]).toBe('string');
    }
  });
});

describe('rowsToText / textToRows', () => {
  it('menggabungkan baris isian dan membuang baris kosong', () => {
    expect(
      rowsToText([
        { x: '1', y: '2' },
        { x: '', y: '' },
        { x: '3,5', y: '4' },
      ]),
    ).toBe('1\t2\n3,5\t4');
  });
  it('baris setengah terisi dipertahankan agar galatnya terlihat', () => {
    expect(rowsToText([{ x: '1', y: '' }])).toBe('1\t');
  });
  it('bolak-balik', () => {
    const rows = textToRows('1\t2\n3,5\t4\n\n5\t6');
    expect(rows).toEqual([
      { x: '1', y: '2' },
      { x: '3,5', y: '4' },
      { x: '5', y: '6' },
    ]);
  });
  it('header dengan spasi di dalam nama tidak terpecah', () => {
    expect(textToRows('Jam belajar\tNilai ujian')[0]).toEqual({
      x: 'Jam belajar',
      y: 'Nilai ujian',
    });
  });
  it('satu kolom -> y kosong', () => expect(textToRows('7')[0]).toEqual({ x: '7', y: '' }));
});

describe('REGRESSION_SAMPLE (data contoh yang dilihat pengunjung) vs SciPy linregress', () => {
  // Referensi: scipy.stats.linregress pada 15 pasangan (jam belajar, nilai ujian) — lihat REGRESSION_SAMPLE.
  it('hasil cocok dengan SciPy dan header terbaca', async () => {
    const { analyzeRegression, REGRESSION_SAMPLE } =
      await import('../../src/lib/tools/regressionAnalysis');
    const { expectClose } = await import('../helpers');
    const o = analyzeRegression(REGRESSION_SAMPLE);
    expect(o.ok).toBe(true);
    if (!o.ok) return;
    expect(o.parsed.header).toEqual(['Jam belajar', 'Nilai ujian']);
    expect(o.model.n).toBe(15);
    expectClose(o.model.b0, 47.829761904761895, 1e-9, 0, 'b0');
    expectClose(o.model.b1, 4.778571428571429, 1e-9, 0, 'b1');
    expectClose(o.model.r, 0.98865315704501, 1e-9, 0, 'r');
    expectClose(o.model.r2, 0.9774350649350652, 1e-9, 0, 'r2');
    expectClose(o.model.slope.p, 4.34746559846756e-12, 1e-6, 0, 'p');
    expectClose(o.model.slope.standardError, 0.2013721896515109, 1e-9, 0, 'se b1');
    expectClose(o.model.intercept.standardError, 1.0051814459235782, 1e-9, 0, 'se b0');
  });
});
