/**
 * Kalkulasi skor baku (Z-score), probabilitas normal, dan inversi distribusi normal.
 * Fungsi murni, presisi tinggi (teruji terhadap SciPy).
 */
import { normalCdf, normalSf, normalPpf } from './distributions';
import { StatsError } from './errors';

export type ZTailMode = 'left' | 'right' | 'two-tail' | 'center';

export interface ZScoreResult {
  x: number;
  mean: number;
  sd: number;
  z: number;
  /** P(Z <= z) — Probabilitas kumulatif ekor kiri */
  leftTail: number;
  /** P(Z >= z) — Probabilitas ekor kanan */
  rightTail: number;
  /** P(|Z| >= |z|) — Probabilitas dua ekor luar */
  twoTail: number;
  /** P(-|z| <= Z <= |z|) — Probabilitas area tengah simetris */
  centerArea: number;
  /** Peringkat persentil (0 - 100) */
  percentile: number;
}

export interface ZBetweenResult {
  x1: number;
  x2: number;
  mean: number;
  sd: number;
  z1: number;
  z2: number;
  /** Batas bawah z (min(z1, z2)) */
  zLower: number;
  /** Batas atas z (max(z1, z2)) */
  zUpper: number;
  /** P(zLower <= Z <= zUpper) */
  betweenArea: number;
  /** 1 - P(zLower <= Z <= zUpper) */
  outsideArea: number;
}

export interface ZInverseResult {
  probability: number;
  mean: number;
  sd: number;
  tailMode: ZTailMode;
  /** Nilai Z utama (atau batas atas positif untuk mode simetris) */
  z: number;
  /** Nilai X yang bersesuaian */
  x: number;
  /** Rentang [zBawah, zAtas] untuk mode center atau two-tail */
  zRange?: [number, number];
  /** Rentang [xBawah, xAtas] untuk mode center atau two-tail */
  xRange?: [number, number];
}

/**
 * Konversi nilai mentah X menjadi Z-score: Z = (X - μ) / σ
 */
export function zFromX(x: number, mean = 0, sd = 1): number {
  if (!Number.isFinite(x) || !Number.isFinite(mean) || !Number.isFinite(sd)) {
    throw new StatsError('NON_FINITE', 'Semua parameter harus berupa angka hingga');
  }
  if (sd <= 0) {
    throw new StatsError('INVALID_PARAMETER', 'Standar deviasi harus bernilai positif (> 0)');
  }
  return (x - mean) / sd;
}

/**
 * Konversi Z-score kembali menjadi nilai mentah X: X = μ + Z·σ
 */
export function xFromZ(z: number, mean = 0, sd = 1): number {
  if (!Number.isFinite(z) || !Number.isFinite(mean) || !Number.isFinite(sd)) {
    throw new StatsError('NON_FINITE', 'Semua parameter harus berupa angka hingga');
  }
  if (sd <= 0) {
    throw new StatsError('INVALID_PARAMETER', 'Standar deviasi harus bernilai positif (> 0)');
  }
  return mean + z * sd;
}

/**
 * Hitung Z-score dan seluruh probabilitas area terkait dari nilai X, rata-rata, dan SD.
 */
export function calculateZScore(x: number, mean = 0, sd = 1): ZScoreResult {
  const z = zFromX(x, mean, sd);
  const leftTail = normalCdf(z);
  const rightTail = normalSf(z);
  const absZ = Math.abs(z);
  const twoTail = 2 * normalSf(absZ);
  const centerArea = Math.max(0, 1 - twoTail);
  const percentile = leftTail * 100;

  return {
    x,
    mean,
    sd,
    z,
    leftTail,
    rightTail,
    twoTail,
    centerArea,
    percentile,
  };
}

/**
 * Hitung probabilitas area di antara dua nilai (X1 dan X2).
 */
export function calculateZBetween(x1: number, x2: number, mean = 0, sd = 1): ZBetweenResult {
  const z1 = zFromX(x1, mean, sd);
  const z2 = zFromX(x2, mean, sd);
  const zLower = Math.min(z1, z2);
  const zUpper = Math.max(z1, z2);

  const pLower = normalCdf(zLower);
  const pUpper = normalCdf(zUpper);
  const betweenArea = Math.max(0, Math.min(1, pUpper - pLower));
  const outsideArea = Math.max(0, 1 - betweenArea);

  return {
    x1,
    x2,
    mean,
    sd,
    z1,
    z2,
    zLower,
    zUpper,
    betweenArea,
    outsideArea,
  };
}

/**
 * Hitung nilai Z dan nilai X dari nilai probabilitas/area yang diketahui (Invers).
 */
export function calculateZInverse(
  probability: number,
  mean = 0,
  sd = 1,
  tailMode: ZTailMode = 'left',
): ZInverseResult {
  if (!Number.isFinite(probability)) {
    throw new StatsError('NON_FINITE', 'Probabilitas harus berupa angka hingga');
  }
  if (probability <= 0 || probability >= 1) {
    throw new StatsError(
      'INVALID_PARAMETER',
      'Probabilitas harus bernilai di antara 0 dan 1 (eksklusif)',
    );
  }
  if (!Number.isFinite(mean) || !Number.isFinite(sd)) {
    throw new StatsError('NON_FINITE', 'Rata-rata dan standar deviasi harus berupa angka hingga');
  }
  if (sd <= 0) {
    throw new StatsError('INVALID_PARAMETER', 'Standar deviasi harus bernilai positif (> 0)');
  }

  let z: number;
  let x: number;
  let zRange: [number, number] | undefined;
  let xRange: [number, number] | undefined;

  switch (tailMode) {
    case 'left': {
      z = normalPpf(probability);
      x = xFromZ(z, mean, sd);
      break;
    }
    case 'right': {
      z = normalPpf(1 - probability);
      x = xFromZ(z, mean, sd);
      break;
    }
    case 'center': {
      // Area tengah = probability, maka masing-masing ekor = (1 - probability)/2
      const zHigh = normalPpf(1 - (1 - probability) / 2);
      const zLow = -zHigh;
      z = zHigh;
      x = xFromZ(z, mean, sd);
      zRange = [zLow, zHigh];
      xRange = [xFromZ(zLow, mean, sd), xFromZ(zHigh, mean, sd)];
      break;
    }
    case 'two-tail': {
      // Dua ekor total = probability, masing-masing ekor = probability/2
      const zHigh = normalPpf(1 - probability / 2);
      const zLow = -zHigh;
      z = zHigh;
      x = xFromZ(z, mean, sd);
      zRange = [zLow, zHigh];
      xRange = [xFromZ(zLow, mean, sd), xFromZ(zHigh, mean, sd)];
      break;
    }
  }

  return {
    probability,
    mean,
    sd,
    tailMode,
    z,
    x,
    zRange,
    xRange,
  };
}
