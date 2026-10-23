/**
 * Interpretasi otomatis skor baku (Z-score) dalam bahasa Indonesia.
 */
import type { ZScoreResult, ZBetweenResult, ZInverseResult } from '../stats/zscore';
import { formatNumber, type NumberLocale } from '../format/number';

export interface ZInterpretation {
  paragraphs: string[];
  summary: string;
  category: string;
  warnings: string[];
}

/**
 * Buat interpretasi naratif untuk hasil kalkulasi Z-Score.
 */
export function interpretZScore(
  result: ZScoreResult,
  options: { locale?: NumberLocale; decimals?: number } = {},
): ZInterpretation {
  const { locale = 'id', decimals = 4 } = options;
  const f = (v: number, d = decimals) => formatNumber(v, { decimals: d, locale });
  const pct = (v: number) => `${formatNumber(v * 100, { decimals: 2, locale })}%`;

  const { x, mean, sd, z, leftTail, rightTail, twoTail, percentile } = result;
  const absZ = Math.abs(z);

  // Kategori kelangkaan / Aturan Empiris
  let category: string;
  let categoryDesc: string;
  if (absZ <= 1) {
    category = 'Sangat Umum (±1σ)';
    categoryDesc = 'berada dalam 68% pengamatan terdekat dengan rata-rata';
  } else if (absZ <= 2) {
    category = 'Umum (±2σ)';
    categoryDesc = 'berada dalam 95% pengamatan populasi';
  } else if (absZ <= 3) {
    category = 'Cukup Jarang (±3σ)';
    categoryDesc = 'berada di luar 95% data, namun masih dalam rentang 99,7% data';
  } else {
    category = 'Sangat Langka / Pencilan (>3σ)';
    categoryDesc =
      'merupakan nilai ekstrim (pencilan/outlier) yang terjadi pada kurang dari 0,3% populasi';
  }

  // Ringkasan 1 kalimat
  let positionText: string;
  if (z > 0) {
    positionText = `${f(absZ, 2)} standar deviasi di atas rata-rata`;
  } else if (z < 0) {
    positionText = `${f(absZ, 2)} standar deviasi di bawah rata-rata`;
  } else {
    positionText = 'tepat sama dengan rata-rata';
  }

  const summary = `Nilai X = ${f(x, 2)} memiliki Z = ${f(z, 2)} (${positionText}). Berada pada persentil ke-${f(percentile, 2)}%.`;

  const paragraphs: string[] = [];

  // Paragraf 1: Posisi dan Z-score
  if (mean !== 0 || sd !== 1) {
    paragraphs.push(
      `Dengan rata-rata μ = ${f(mean, 2)} dan standar deviasi σ = ${f(sd, 2)}, nilai X = ${f(x, 2)} menghasilkan skor baku Z = ${f(z, 4)}. Ini menunjukkan bahwa nilai tersebut berada ${positionText}.`,
    );
  } else {
    paragraphs.push(
      `Pada distribusi normal standar (μ = 0, σ = 1), skor baku Z = ${f(z, 4)} berada ${positionText}.`,
    );
  }

  // Paragraf 2: Persentil dan area probabilitas
  paragraphs.push(
    `Nilai ini berada pada persentil ke-${f(percentile, 2)}%: sekitar ${pct(leftTail)} data memiliki nilai yang lebih kecil atau sama (area ekor kiri P(Z ≤ ${f(z, 2)}) = ${f(leftTail)}), sedangkan ${pct(rightTail)} data memiliki nilai yang lebih besar (area ekor kanan P(Z ≥ ${f(z, 2)}) = ${f(rightTail)}).`,
  );

  // Paragraf 3: Uji dua sisi & Aturan Empiris
  paragraphs.push(
    `Berdasarkan aturan empiris distribusi normal, nilai ini dikategorikan ${category} (${categoryDesc}). Peluang mendapatkan nilai yang sama ekstrimnya atau lebih dari titik pusat (|Z| ≥ ${f(absZ, 2)}) adalah ${pct(twoTail)}.`,
  );

  const warnings: string[] = [
    'Interpretasi ini mengasumsikan data populasi berdistribusi normal (berbentuk lonceng simetris). Jika data Anda miring (skewed) atau memiliki ekor tebal, persentil sebenarnya di lapangan bisa berbeda.',
  ];

  if (absZ > 3) {
    warnings.push(
      'Nilai Z lebih besar dari 3 merupakan nilai ekstrim (pencilan). Pastikan tidak terjadi salah input atau galat instrumen pengukuran sebelum menarik kesimpulan.',
    );
  }

  return {
    paragraphs,
    summary,
    category,
    warnings,
  };
}

/**
 * Buat interpretasi naratif untuk rentang antara dua nilai.
 */
export function interpretZBetween(
  result: ZBetweenResult,
  options: { locale?: NumberLocale; decimals?: number } = {},
): ZInterpretation {
  const { locale = 'id', decimals = 4 } = options;
  const f = (v: number, d = decimals) => formatNumber(v, { decimals: d, locale });
  const pct = (v: number) => `${formatNumber(v * 100, { decimals: 2, locale })}%`;

  const { x1, x2, zLower, zUpper, betweenArea, outsideArea } = result;
  const xMin = Math.min(x1, x2);
  const xMax = Math.max(x1, x2);

  const summary = `Peluang menemukan nilai di antara X₁ = ${f(xMin, 2)} dan X₂ = ${f(xMax, 2)} (Z antara ${f(zLower, 2)} dan ${f(zUpper, 2)}) adalah ${pct(betweenArea)}.`;

  const paragraphs: string[] = [
    `Rentang nilai antara ${f(xMin, 2)} (Z = ${f(zLower, 2)}) dan ${f(xMax, 2)} (Z = ${f(zUpper, 2)}) mencakup area probabilitas sebesar ${f(betweenArea)} (${pct(betweenArea)} dari seluruh populasi).`,
    `Sebaliknya, peluang menemukan nilai di luar rentang tersebut (baik lebih kecil dari ${f(xMin, 2)} maupun lebih besar dari ${f(xMax, 2)}) adalah ${f(outsideArea)} (${pct(outsideArea)}).`,
  ];

  return {
    paragraphs,
    summary,
    category: 'Rentang Area',
    warnings: ['Perhitungan ini mengasumsikan variabel acak berdistribusi normal kontinu.'],
  };
}

/**
 * Buat interpretasi naratif untuk perhitungan nilai invers.
 */
export function interpretZInverse(
  result: ZInverseResult,
  options: { locale?: NumberLocale; decimals?: number } = {},
): ZInterpretation {
  const { locale = 'id', decimals = 4 } = options;
  const f = (v: number, d = decimals) => formatNumber(v, { decimals: d, locale });
  const pct = (v: number) => `${formatNumber(v * 100, { decimals: 2, locale })}%`;

  const { probability, tailMode, z, x, zRange, xRange } = result;

  let summary = '';
  const paragraphs: string[] = [];

  if (tailMode === 'left') {
    summary = `Batas nilai untuk persentil ke-${pct(probability)} adalah X = ${f(x, 2)} (Z = ${f(z, 2)}).`;
    paragraphs.push(
      `Untuk memotong ${pct(probability)} area terendah dari kurva normal, nilai batas yang diperlukan adalah X = ${f(x, 2)} atau skor baku Z = ${f(z, 4)}. Tepat ${pct(probability)} data bernilai ≤ ${f(x, 2)}.`,
    );
  } else if (tailMode === 'right') {
    summary = `Batas nilai untuk ${pct(probability)} data teratas adalah X = ${f(x, 2)} (Z = ${f(z, 2)}).`;
    paragraphs.push(
      `Untuk memotong ${pct(probability)} area teratas (ekor kanan), nilai batas minimum yang dibutuhkan adalah X = ${f(x, 2)} atau skor baku Z = ${f(z, 4)}.`,
    );
  } else if (tailMode === 'center' && xRange && zRange) {
    summary = `Rentang tengah ${pct(probability)} data berada di antara X = ${f(xRange[0], 2)} dan X = ${f(xRange[1], 2)} (Z: [${f(zRange[0], 2)}, ${f(zRange[1], 2)}]).`;
    paragraphs.push(
      `Sebanyak ${pct(probability)} pengamatan yang paling dekat dengan rata-rata berada pada interval X antara ${f(xRange[0], 2)} dan ${f(xRange[1], 2)} (skor Z dari ${f(zRange[0], 4)} hingga ${f(zRange[1], 4)}).`,
    );
  } else if (tailMode === 'two-tail' && xRange && zRange) {
    summary = `Batas dua ekor untuk probabilitas total ${pct(probability)} adalah di luar Z = ±${f(z, 2)} (X ≤ ${f(xRange[0], 2)} atau X ≥ ${f(xRange[1], 2)}).`;
    paragraphs.push(
      `Peluang gabungan di kedua ujung ekor sebesar ${pct(probability)} dihasilkan oleh nilai di luar rentang [${f(xRange[0], 2)}, ${f(xRange[1], 2)}] (skor Z < ${f(zRange[0], 4)} atau Z > ${f(zRange[1], 4)}).`,
    );
  }

  return {
    paragraphs,
    summary,
    category: 'Nilai Kritis / Invers',
    warnings: [
      'Gunakan nilai ini sebagai nilai kritis atau batas ambang persentil pada pengujian hipotesis dan standardisasi skor.',
    ],
  };
}
