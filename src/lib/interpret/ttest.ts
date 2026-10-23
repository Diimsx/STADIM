/**
 * Interpretasi naratif otomatis untuk Uji T Dua Sampel Independen dalam bahasa Indonesia.
 */
import type { IndependentTTestResult } from '../stats/ttest';
import { formatNumber, formatP, type NumberLocale } from '../format/number';

export interface TTestInterpretation {
  summary: string;
  decision: 'reject' | 'fail_to_reject';
  effectSizeCategory: string;
  paragraphs: string[];
  assumptions: string[];
  warnings: string[];
}

export function interpretTTest(
  result: IndependentTTestResult,
  options: { locale?: NumberLocale; decimals?: number; alpha?: number } = {},
): TTestInterpretation {
  const { locale = 'id', decimals = 4, alpha = 0.05 } = options;
  const f = (v: number, d = decimals) => formatNumber(v, { decimals: d, locale });
  const fp = (v: number) => formatP(v, { decimals, locale });
  const pEq = (v: number) => (fp(v).startsWith('<') ? fp(v) : `= ${fp(v)}`);

  const {
    group1,
    group2,
    meanDifference,
    confidence,
    alternative,
    recommendedMethod,
    student,
    welch,
    varianceTest,
    cohensD,
    hedgesG,
  } = result;

  // Gunakan metode yang direkomendasikan untuk keputusan utama
  const activeMethod = recommendedMethod === 'welch' ? welch : student;
  const methodName = recommendedMethod === 'welch' ? 'Uji T Welch' : 'Uji T Student';

  const isReject = activeMethod.p < alpha;
  const decision: 'reject' | 'fail_to_reject' = isReject ? 'reject' : 'fail_to_reject';

  // Kategori Effect Size (Cohen's d)
  const absD = Math.abs(cohensD);
  let effectSizeCategory: string;
  if (absD < 0.2) effectSizeCategory = 'Sangat kecil / dapat diabaikan';
  else if (absD < 0.5) effectSizeCategory = 'Kecil (Small)';
  else if (absD < 0.8) effectSizeCategory = 'Sedang (Medium)';
  else effectSizeCategory = 'Besar (Large)';

  const paragraphs: string[] = [];
  const confPct = Math.round(confidence * 1000) / 10;

  // 1. Ringkasan singkat
  let summary = '';
  if (isReject) {
    const arah =
      meanDifference > 0
        ? `secara signifikan lebih tinggi daripada ${group2.name}`
        : `secara signifikan lebih rendah daripada ${group2.name}`;
    summary = `Terdapat perbedaan yang signifikan secara statistik antara ${group1.name} dan ${group2.name} (${methodName}: t = ${f(activeMethod.t, 2)}, p ${pEq(activeMethod.p)}, α = ${f(alpha, 2)}). Rata-rata ${group1.name} ${arah}.`;
  } else {
    summary = `Tidak ditemukan bukti perbedaan yang signifikan secara statistik antara rata-rata ${group1.name} dan ${group2.name} (${methodName}: t = ${f(activeMethod.t, 2)}, p ${pEq(activeMethod.p)}, α = ${f(alpha, 2)}).`;
  }

  // 2. Paragraf deskriptif & hipotesis
  paragraphs.push(
    `${group1.name} memiliki rata-rata x̄₁ = ${f(group1.mean, 2)} (SD = ${f(group1.sd, 2)}, n = ${group1.n}), sedangkan ${group2.name} memiliki rata-rata x̄₂ = ${f(group2.mean, 2)} (SD = ${f(group2.sd, 2)}, n = ${group2.n}). Selisih rata-rata kedua kelompok adalah ${f(meanDifference, 2)} satuan.`,
  );

  // 3. Paragraf keputusan statistik & CI
  const altDesc =
    alternative === 'two-sided'
      ? 'hipotesis dua arah (μ₁ ≠ μ₂)'
      : alternative === 'greater'
        ? 'hipotesis satu arah (μ₁ > μ₂)'
        : 'hipotesis satu arah (μ₁ < μ₂)';

  if (isReject) {
    paragraphs.push(
      `Berdasarkan ${methodName} dengan ${altDesc} pada taraf signifikansi α = ${f(alpha, 2)}, hipotesis nol (H₀) ditolak (t(${f(activeMethod.df, 1)}) = ${f(activeMethod.t, 3)}, p ${pEq(activeMethod.p)}). Interval kepercayaan ${confPct}% untuk selisih rata-rata adalah [${f(activeMethod.ci[0], 2)} hingga ${f(activeMethod.ci[1], 2)}], yang tidak mencakup angka 0.`,
    );
  } else {
    paragraphs.push(
      `Berdasarkan ${methodName} dengan ${altDesc} pada taraf signifikansi α = ${f(alpha, 2)}, belum cukup bukti statistik untuk menolak hipotesis nol (H₀) (t(${f(activeMethod.df, 1)}) = ${f(activeMethod.t, 3)}, p ${pEq(activeMethod.p)}). Interval kepercayaan ${confPct}% untuk selisih rata-rata adalah [${f(activeMethod.ci[0], 2)} hingga ${f(activeMethod.ci[1], 2)}], yang mencakup angka 0.`,
    );
  }

  // 4. Ukuran Efek (Effect Size)
  paragraphs.push(
    `Besaran pengaruh perbedaan (Effect Size) menunjukkan Cohen's d = ${f(cohensD, 2)} dan Hedges' g = ${f(hedgesG, 2)} (kategori: ${effectSizeCategory}). Hal ini menggambarkan signifikansi praktis di lapangan terlepas dari ukuran sampel.`,
  );

  // 5. Kesamaan Varians & Pemilihan Metode
  if (varianceTest.equalVarianceAssumed) {
    paragraphs.push(
      `Uji kesamaan varians (F = ${f(varianceTest.f, 2)}, p ${pEq(varianceTest.p)}) menunjukkan bahwa varians kedua kelompok relatif homogen (asumsi terpenuhi). Meskipun demikian, Uji T Welch tetap disertakan sebagai perbandingan bebas asumsi.`,
    );
  } else {
    paragraphs.push(
      `Uji kesamaan varians (F = ${f(varianceTest.f, 2)}, p ${pEq(varianceTest.p)}) menunjukkan bahwa varians kedua kelompok berbeda secara signifikan (heterogen). Oleh karena itu, Uji T Welch sangat disarankan karena menyesuaikan derajat kebebasan dan melindungi dari galat tipe I.`,
    );
  }

  const warnings: string[] = [];
  if (group1.n < 15 || group2.n < 15) {
    warnings.push(
      `Ukuran sampel salah satu kelompok kurang dari 15 (n₁ = ${group1.n}, n₂ = ${group2.n}). Pada sampel kecil, uji T sensitif terhadap pelanggaran normalitas; pastikan data tidak memiliki pencilan ekstrim.`,
    );
  }

  const assumptions: string[] = [
    'Independensi: Data pada kelompok 1 dan kelompok 2 harus berasal dari sampel atau subjek yang saling bebas.',
    'Skala Pengukuran: Variabel yang diukur harus berupa data numerik kontinu (skala interval atau rasio).',
    'Normalitas: Data pada masing-masing kelompok idealnya berdistribusi kira-kira normal (Teorema Limit Pusat menjamin keandalan uji jika n masing-masing > 30).',
  ];

  return {
    summary,
    decision,
    effectSizeCategory,
    paragraphs,
    assumptions,
    warnings,
  };
}
