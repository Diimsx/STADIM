/**
 * Controller logika parser teks masukan ke analisis Uji T Independen.
 * Dipakai komponen UI agar logika dapat diuji secara mandiri tanpa ketergantungan DOM.
 */
import { parseNumber } from '../parse/parseNumbers';
import { independentTTest, type IndependentTTestResult, type TTestOptions } from '../stats/ttest';
import { StatsError } from '../stats/errors';
import type { ResultTable } from './regressionTables';

export interface ParseListResult {
  values: number[];
  invalidTokens: string[];
}

/**
 * Parsing daftar angka dari teks bebas (pemisah spasi, koma, titik koma, atau baris baru).
 */
export function parseNumberList(text: string): ParseListResult {
  const values: number[] = [];
  const invalidTokens: string[] = [];

  // Pecah teks menjadi token awal.
  // Delimiter utama: baris baru, tab, titik-koma (;), dan koma yang diikuti/didahului spasi (", ").
  // Koma langsung di antara digit tanpa spasi (seperti "12,5") dipertahankan sebagai kandidat desimal.
  const rawTokens = text
    .replace(/[\r\n\t;]+/g, ' ')
    .replace(/\s*,\s+/g, ' ')
    .replace(/\s+,\s*/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((s) => s !== '');

  const tokens: string[] = [];
  for (const raw of rawTokens) {
    const cleaned = raw.replace(/^,+|,+$/g, '');
    if (cleaned === '') continue;

    // Jika masih ada lebih dari satu koma dalam satu token (misal '1,2,3'), pecah berdasarkan koma
    const commaCount = (cleaned.match(/,/g) || []).length;
    if (commaCount > 1) {
      const sub = cleaned.split(',').filter((s) => s !== '');
      tokens.push(...sub);
    } else {
      tokens.push(cleaned);
    }
  }

  for (const token of tokens) {
    const num = parseNumber(token);
    if (Number.isFinite(num)) {
      values.push(num);
    } else {
      invalidTokens.push(token);
    }
  }

  return { values, invalidTokens };
}

export type TTestAnalysisOutcome =
  | {
      ok: true;
      result: IndependentTTestResult;
      group1Values: number[];
      group2Values: number[];
    }
  | {
      ok: false;
      kind: 'parse' | 'stats';
      messages: string[];
    };

export function analyzeIndependentTTest(
  textGroup1: string,
  textGroup2: string,
  options: TTestOptions = {},
): TTestAnalysisOutcome {
  const p1 = parseNumberList(textGroup1);
  const p2 = parseNumberList(textGroup2);

  const parseErrors: string[] = [];
  if (p1.invalidTokens.length > 0) {
    parseErrors.push(
      `Kelompok 1 memuat nilai bukan angka: "${p1.invalidTokens.slice(0, 3).join('", "')}"`,
    );
  }
  if (p2.invalidTokens.length > 0) {
    parseErrors.push(
      `Kelompok 2 memuat nilai bukan angka: "${p2.invalidTokens.slice(0, 3).join('", "')}"`,
    );
  }

  if (parseErrors.length > 0) {
    return { ok: false, kind: 'parse', messages: parseErrors };
  }

  try {
    const result = independentTTest(p1.values, p2.values, options);
    return {
      ok: true,
      result,
      group1Values: p1.values,
      group2Values: p2.values,
    };
  } catch (e) {
    if (e instanceof StatsError) {
      return { ok: false, kind: 'stats', messages: [e.message] };
    }
    throw e;
  }
}

// Preset data contoh untuk pengujian dan eksplorasi pengguna
export const TTEST_SAMPLE_METODE = {
  name1: 'Kelas Eksperimen (Metode Baru)',
  name2: 'Kelas Kontrol (Metode Tradisional)',
  data1: `78, 82, 85, 88, 90, 76, 84, 89, 92, 85, 80, 87, 91, 84, 88`,
  data2: `70, 72, 75, 78, 80, 68, 74, 76, 82, 75, 71, 77, 79, 73, 76`,
};

export const TTEST_SAMPLE_OBAT = {
  name1: 'Obat Aktif',
  name2: 'Plasebo',
  data1: `12, 14, 15, 11, 13, 16, 12, 14, 10, 15`,
  data2: `18, 20, 19, 17, 22, 21, 19, 20, 18, 23`,
};

export function buildTTestTables(
  result: IndependentTTestResult,
  group1Name = 'Kelompok 1',
  group2Name = 'Kelompok 2',
): ResultTable[] {
  const g1 = result.group1;
  const g2 = result.group2;
  const pct = Math.round(result.confidence * 1000) / 10;

  const absD = Math.abs(result.cohensD);
  const effectText =
    absD < 0.2 ? 'Sangat kecil' : absD < 0.5 ? 'Kecil' : absD < 0.8 ? 'Sedang' : 'Besar';

  return [
    {
      id: 'descriptive',
      title: 'Statistik Deskriptif Kelompok',
      headers: [
        'Kelompok',
        'N',
        'Rata-rata',
        'Deviasi Baku (SD)',
        'Galat Baku (SE)',
        `${pct}% CI Bawah`,
        `${pct}% CI Atas`,
      ],
      rows: [
        [group1Name, g1.n, g1.mean, g1.sd, g1.standardError, g1.ci[0], g1.ci[1]],
        [group2Name, g2.n, g2.mean, g2.sd, g2.standardError, g2.ci[0], g2.ci[1]],
      ],
    },
    {
      id: 'ttest-comparison',
      title: 'Hasil Uji T Independen (Student vs. Welch)',
      headers: [
        'Metode',
        'Beda Rata-rata',
        't hitung',
        'df',
        'Nilai-p',
        `${pct}% CI Bawah`,
        `${pct}% CI Atas`,
      ],
      rows: [
        [
          'Student (Varians Sama)',
          result.meanDifference,
          result.student.t,
          result.student.df,
          { p: result.student.p },
          result.student.ci[0],
          result.student.ci[1],
        ],
        [
          'Welch (Varians Berbeda - Direkomendasikan)',
          result.meanDifference,
          result.welch.t,
          result.welch.df,
          { p: result.welch.p },
          result.welch.ci[0],
          result.welch.ci[1],
        ],
      ],
    },
    {
      id: 'variance-effect',
      title: 'Uji Kesamaan Varians & Ukuran Efek',
      headers: ['Parameter / Ukuran', 'Nilai', 'Interpretasi'],
      rows: [
        [
          'Uji F Kesamaan Varians',
          result.varianceTest.f,
          `p = ${result.varianceTest.p < 0.001 ? '< 0,001' : result.varianceTest.p.toFixed(4)} (${result.varianceTest.equalVarianceAssumed ? 'Varians homogen (p ≥ 0,05)' : 'Varians heterogen (p < 0,05)'})`,
        ],
        ["Cohen's d", result.cohensD, `Efek ${effectText}`],
        ["Hedges' g (koreksi sampel kecil)", result.hedgesG, `Efek ${effectText}`],
      ],
    },
  ];
}
