/**
 * Tabel hasil regresi sebagai data murni. Satu sumber untuk tampilan UI, salin ke clipboard, dan CSV.
 * Sel berupa teks, angka mentah, atau p-value (diformat khusus).
 */
import type { SimpleRegressionResult } from '../stats/regression';
import { formatNumber, formatP, type NumberLocale } from '../format/number';

export type Cell = string | number | { p: number };

export interface ResultTable {
  id: 'summary' | 'coefficients' | 'anova' | 'residuals';
  title: string;
  headers: string[];
  rows: Cell[][];
}

export interface RegressionTableInput {
  model: SimpleRegressionResult;
  x: readonly number[];
  y: readonly number[];
  xName?: string;
  yName?: string;
}

export function buildRegressionTables({
  model,
  x,
  y,
  xName = 'X',
  yName = 'Y',
}: RegressionTableInput): ResultTable[] {
  const pct = Math.round(model.confidence * 1000) / 10;
  const m = model;
  return [
    {
      id: 'summary',
      title: 'Ringkasan model',
      headers: ['Statistik', 'Nilai'],
      rows: [
        ['n (jumlah pasangan data)', m.n],
        [`Rata-rata ${xName}`, m.meanX],
        [`Rata-rata ${yName}`, m.meanY],
        ['Intersep (b0)', m.b0],
        ['Kemiringan (b1)', m.b1],
        ['Koefisien korelasi (r)', m.r],
        ['Koefisien determinasi (R²)', m.r2],
        ['R² terkoreksi', m.adjR2],
        ['Galat baku estimasi', m.seRegression],
      ],
    },
    {
      id: 'coefficients',
      title: 'Koefisien regresi',
      headers: [
        'Koefisien',
        'Estimasi',
        'Galat baku',
        't',
        'Nilai-p',
        `CI ${pct}% bawah`,
        `CI ${pct}% atas`,
      ],
      rows: [
        [
          'Intersep (b0)',
          m.intercept.estimate,
          m.intercept.standardError,
          m.intercept.t,
          { p: m.intercept.p },
          m.intercept.ci[0],
          m.intercept.ci[1],
        ],
        [
          `Kemiringan (b1) — ${xName}`,
          m.slope.estimate,
          m.slope.standardError,
          m.slope.t,
          { p: m.slope.p },
          m.slope.ci[0],
          m.slope.ci[1],
        ],
      ],
    },
    {
      id: 'anova',
      title: 'Tabel ANOVA',
      headers: [
        'Sumber variasi',
        'Jumlah kuadrat (SS)',
        'df',
        'Rata-rata kuadrat (MS)',
        'F',
        'Nilai-p',
      ],
      rows: [
        [
          'Regresi',
          m.anova.regression.ss,
          m.anova.regression.df,
          m.anova.regression.ms,
          m.anova.f,
          { p: m.anova.p },
        ],
        ['Residual', m.anova.residual.ss, m.anova.residual.df, m.anova.residual.ms, '', ''],
        ['Total', m.anova.total.ss, m.anova.total.df, '', '', ''],
      ],
    },
    {
      id: 'residuals',
      title: 'Nilai prediksi dan residual',
      headers: ['No', xName, yName, `${yName} prediksi (ŷ)`, 'Residual'],
      rows: x.map((xi, i) => [i + 1, xi, y[i], m.fitted[i], m.residuals[i]]),
    },
  ];
}

/** Ubah sel menjadi teks tampilan (angka berformat lokal, p-value dengan ambang). */
export function renderCell(
  cell: Cell,
  opts: { decimals?: number; locale?: NumberLocale } = {},
): string {
  if (typeof cell === 'string') return cell;
  if (typeof cell === 'number') {
    // bilangan bulat (n, df, nomor) ditampilkan tanpa desimal
    return Number.isInteger(cell) && Math.abs(cell) < 1e15
      ? String(cell)
      : formatNumber(cell, opts);
  }
  return formatP(cell.p, opts);
}

/** Ubah sel menjadi nilai mesin: titik desimal, presisi penuh, tanpa pembulatan. */
export function rawCell(cell: Cell): string {
  if (typeof cell === 'string') return cell;
  const v = typeof cell === 'number' ? cell : cell.p;
  if (Number.isNaN(v)) return '';
  if (v === Infinity) return 'Inf';
  if (v === -Infinity) return '-Inf';
  return String(v);
}
