/**
 * Controller murni untuk alat Regresi Linear: teks masukan -> hasil atau pesan galat berbahasa Indonesia.
 * Dipakai komponen UI agar logika bisa diuji tanpa DOM.
 */
import { parsePairs, splitFields, type Delimiter, type ParseIssue } from '../parse/parseNumbers';
import {
  simpleLinearRegression,
  StatsError,
  type SimpleRegressionResult,
  type StatsErrorCode,
} from '../stats';

export const STATS_ERROR_MESSAGES: Record<StatsErrorCode, string> = {
  EMPTY_INPUT: 'Belum ada data. Tempel data dua kolom (X dan Y) atau pakai data contoh.',
  LENGTH_MISMATCH: 'Jumlah data X dan Y harus sama.',
  TOO_FEW_POINTS: 'Regresi butuh minimal 3 pasang data.',
  NON_FINITE: 'Data memuat nilai yang bukan angka hingga.',
  ZERO_VARIANCE_X:
    'Semua nilai X sama, sehingga garis regresi tidak dapat dihitung. Beri variasi pada X.',
  ZERO_VARIANCE_Y:
    'Semua nilai Y sama, sehingga korelasi dan R² tidak terdefinisi. Beri variasi pada Y.',
  INVALID_PARAMETER: 'Pengaturan tidak valid (periksa tingkat kepercayaan).',
};

export function describeIssue(issue: ParseIssue): string {
  return issue.reason === 'NOT_A_NUMBER'
    ? `Baris ${issue.row}: "${issue.text}" bukan angka.`
    : `Baris ${issue.row}: harus berisi tepat 2 kolom (X dan Y), ditemukan "${issue.text}".`;
}

export interface AnalysisOptions {
  delimiter?: Delimiter;
  confidence?: number;
}

export interface AnalysisParsed {
  x: number[];
  y: number[];
  header: [string, string] | null;
  issues: ParseIssue[];
  ignoredEmpty: number;
}

export type AnalysisOutcome =
  | { ok: true; model: SimpleRegressionResult; parsed: AnalysisParsed }
  | {
      ok: false;
      kind: 'parse' | 'stats';
      messages: string[];
      parsed: AnalysisParsed;
      code?: StatsErrorCode;
    };

/**
 * Kebijakan: bila ada baris bermasalah, hasil TIDAK dihitung (tidak ada pembuangan data diam-diam).
 * Pengguna memperbaiki data lebih dulu; baris kosong saja yang boleh diabaikan.
 */
export function analyzeRegression(text: string, options: AnalysisOptions = {}): AnalysisOutcome {
  const p = parsePairs(text, { delimiter: options.delimiter });
  const parsed: AnalysisParsed = {
    x: p.x,
    y: p.y,
    header: p.header,
    issues: p.errors,
    ignoredEmpty: p.ignoredEmpty,
  };

  if (p.errors.length > 0) {
    return { ok: false, kind: 'parse', messages: p.errors.map(describeIssue), parsed };
  }
  try {
    const model = simpleLinearRegression(p.x, p.y, { confidence: options.confidence });
    return { ok: true, model, parsed };
  } catch (e) {
    if (e instanceof StatsError) {
      return {
        ok: false,
        kind: 'stats',
        messages: [STATS_ERROR_MESSAGES[e.code]],
        parsed,
        code: e.code,
      };
    }
    throw e;
  }
}

/** Gabungkan isian tabel (dua kolom teks) menjadi teks tempel; baris yang kedua selnya kosong dibuang. */
export function rowsToText(rows: readonly { x: string; y: string }[]): string {
  return rows
    .filter((r) => r.x.trim() !== '' || r.y.trim() !== '')
    .map((r) => `${r.x.trim()}\t${r.y.trim()}`)
    .join('\n');
}

/** Pecah teks menjadi baris isian tabel (untuk berpindah tab Tempel -> Tabel). */
export function textToRows(
  text: string,
  delimiter: Delimiter = 'auto',
): { x: string; y: string }[] {
  const out: { x: string; y: string }[] = [];
  for (const line of text.split(/\r\n|\r|\n/)) {
    if (line.trim() === '') continue;
    const f = splitFields(line, delimiter);
    out.push({ x: f[0] ?? '', y: f[1] ?? '' });
  }
  return out;
}

/** Data contoh: jam belajar vs nilai ujian (15 mahasiswa). Memakai koma desimal gaya Indonesia. */
export const REGRESSION_SAMPLE = `Jam belajar\tNilai ujian
1\t52
1,5\t55
2\t58
2,5\t61
3\t60
3,5\t66
4\t68
4,5\t67
5\t73
5,5\t75
6\t74
6,5\t80
7\t82
7,5\t81
8\t88`;
