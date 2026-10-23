/**
 * Interpretasi otomatis hasil regresi linear sederhana dalam bahasa Indonesia.
 * Bahasa sengaja hati-hati: menyatakan keterkaitan statistik, bukan sebab-akibat.
 */
import type { SimpleRegressionResult } from '../stats/regression';
import { formatNumber, formatP, type NumberLocale } from '../format/number';

export interface InterpretOptions {
  /** Taraf signifikansi α untuk keputusan terhadap H0. Default: 1 - confidence model. */
  alpha?: number;
  xName?: string;
  yName?: string;
  decimals?: number;
  locale?: NumberLocale;
}

export interface Interpretation {
  /** Paragraf hasil, berurutan. */
  paragraphs: string[];
  /** Peringatan khusus data ini (sampel kecil, cocok sempurna, ...). */
  warnings: string[];
  /** Asumsi regresi yang perlu diperiksa pengguna. */
  assumptions: string[];
}

export const REGRESSION_ASSUMPTIONS: readonly string[] = [
  'Linearitas: hubungan X dan Y mendekati garis lurus (periksa scatter plot dan pola residual).',
  'Independensi: setiap pasangan data berasal dari pengamatan yang saling bebas.',
  'Normalitas residual: sisaan berdistribusi kira-kira normal (penting terutama untuk sampel kecil).',
  'Homoskedastisitas: sebaran residual kira-kira sama di seluruh rentang X.',
  'Tidak ada pencilan atau titik berpengaruh yang mendominasi garis.',
];

/** Kategori kekuatan hubungan menurut |r| (pedoman umum, bukan aturan baku). */
export function strengthLabel(r: number): string {
  const a = Math.abs(r);
  if (a < 0.2) return 'sangat lemah';
  if (a < 0.4) return 'lemah';
  if (a < 0.6) return 'sedang';
  if (a < 0.8) return 'kuat';
  return 'sangat kuat';
}

function signed(n: number, f: (v: number) => string): string {
  return n < 0 ? `− ${f(Math.abs(n))}` : `+ ${f(n)}`;
}

export function interpretRegression(
  model: SimpleRegressionResult,
  options: InterpretOptions = {},
): Interpretation {
  const { xName = 'X', yName = 'Y', decimals = 4, locale = 'id' } = options;
  const alpha = options.alpha ?? Math.round((1 - model.confidence) * 1e6) / 1e6;
  const f = (v: number) => formatNumber(v, { decimals, locale });
  const fp = (v: number) => formatP(v, { decimals, locale });
  /** "= 0,0123" atau "< 0,0001" (tanda dibawa oleh teks formatP). */
  const pEq = (v: number) => (fp(v).startsWith('<') ? fp(v) : `= ${fp(v)}`);
  const pct = (v: number) => `${formatNumber(v * 100, { decimals: 2, locale })}%`;
  const cl = Math.round(model.confidence * 1000) / 10;

  const warnings: string[] = [];
  const paragraphs: string[] = [];

  if (model.perfectFit) {
    warnings.push(
      'Semua titik tepat berada pada satu garis lurus (galat = 0). Pada data pengukuran nyata hal ini jarang terjadi; periksa kembali apakah data sudah benar atau salah satu variabel dihitung langsung dari yang lain.',
    );
  }
  if (model.n < 10) {
    warnings.push(
      `Jumlah data hanya ${model.n}. Dengan sampel kecil, hasil regresi tidak stabil dan asumsi sulit diperiksa; tafsirkan dengan hati-hati.`,
    );
  }

  paragraphs.push(
    `Persamaan regresi: ŷ = ${f(model.b0)} ${signed(model.b1, f)}·${xName}, dengan ŷ adalah perkiraan rata-rata ${yName} untuk nilai ${xName} tertentu (n = ${model.n}).`,
  );

  const direction =
    model.b1 > 0 ? 'positif (searah)' : model.b1 < 0 ? 'negatif (berlawanan arah)' : 'nol';
  paragraphs.push(
    `Hubungan linear antara ${xName} dan ${yName} bersifat ${direction} dengan kekuatan ${strengthLabel(model.r)} (r = ${f(model.r)}). Kategori kekuatan hanyalah pedoman umum; konteks penelitian tetap menentukan.`,
  );

  paragraphs.push(
    `Koefisien determinasi R² = ${f(model.r2)}: sekitar ${pct(model.r2)} variasi ${yName} dalam sampel ini dapat dijelaskan oleh hubungan linearnya dengan ${xName} (R² terkoreksi = ${f(model.adjR2)}).`,
  );

  const sig = model.slope.p < alpha;
  paragraphs.push(
    sig
      ? `Pada taraf signifikansi α = ${formatNumber(alpha, { decimals: 2, locale })}, terdapat bukti statistik bahwa kemiringan berbeda dari nol (t = ${f(model.slope.t)}, p ${pEq(model.slope.p)}), sehingga H0 (b1 = 0) ditolak.`
      : `Pada taraf signifikansi α = ${formatNumber(alpha, { decimals: 2, locale })}, belum cukup bukti statistik bahwa kemiringan berbeda dari nol (t = ${f(model.slope.t)}, p ${pEq(model.slope.p)}), sehingga H0 (b1 = 0) tidak ditolak. Ini bukan bukti bahwa tidak ada hubungan.`,
  );

  const move = model.b1 >= 0 ? 'kenaikan' : 'penurunan';
  paragraphs.push(
    `Setiap kenaikan 1 satuan ${xName} dikaitkan dengan rata-rata ${move} ${yName} sebesar ${f(Math.abs(model.b1))} satuan (interval kepercayaan ${cl}% untuk kemiringan: ${f(model.slope.ci[0])} sampai ${f(model.slope.ci[1])}). Ini menggambarkan keterkaitan dalam data, bukan bukti sebab-akibat.`,
  );

  paragraphs.push(
    `Uji F pada tabel ANOVA (F = ${f(model.anova.f)}, p ${pEq(model.anova.p)}) konsisten dengan uji t kemiringan; pada regresi sederhana F = t².`,
  );

  return { paragraphs, warnings, assumptions: [...REGRESSION_ASSUMPTIONS] };
}

/** Gabungkan interpretasi menjadi teks polos untuk disalin. */
export function interpretationToText(i: Interpretation): string {
  const parts = [...i.paragraphs];
  if (i.warnings.length) parts.push('Catatan:\n' + i.warnings.map((w) => `- ${w}`).join('\n'));
  parts.push('Asumsi yang perlu diperiksa:\n' + i.assumptions.map((a) => `- ${a}`).join('\n'));
  return parts.join('\n\n');
}
