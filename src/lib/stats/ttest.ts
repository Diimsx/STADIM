/**
 * Uji T Dua Sampel Independen (Independent Two-Sample T-Test).
 * Mendukung Uji T Student klasik (pooled variance) dan Uji T Welch (unpooled variance).
 * Fungsi murni numerik berpresisi tinggi.
 */
import { mean, variance, sd } from './descriptive';
import { tCdf, tSf, tTwoSidedP, tPpf, fSf } from './distributions';
import { StatsError } from './errors';

export type TTestAlternative = 'two-sided' | 'less' | 'greater';

export interface GroupStats {
  name: string;
  n: number;
  mean: number;
  variance: number;
  sd: number;
  standardError: number;
  /** Interval kepercayaan untuk rata-rata kelompok ini */
  ci: [number, number];
}

export interface VarianceTestResult {
  f: number;
  df1: number;
  df2: number;
  p: number;
  equalVarianceAssumed: boolean;
}

export interface TTestMethodResult {
  t: number;
  df: number;
  p: number;
  standardError: number;
  ci: [number, number];
  criticalValue: number;
}

export interface IndependentTTestResult {
  group1: GroupStats;
  group2: GroupStats;
  meanDifference: number;
  confidence: number;
  alternative: TTestAlternative;
  student: TTestMethodResult;
  welch: TTestMethodResult;
  varianceTest: VarianceTestResult;
  cohensD: number;
  hedgesG: number;
  /** Metode yang disarankan berdasarkan ukuran sampel dan kesamaan varians */
  recommendedMethod: 'welch' | 'student';
}

export interface TTestOptions {
  confidence?: number;
  alternative?: TTestAlternative;
  group1Name?: string;
  group2Name?: string;
}

/**
 * Uji T dua sampel independen.
 * Menghitung varians pooled (Student) dan unpooled (Welch) secara bersamaan.
 */
export function independentTTest(
  group1Data: readonly number[],
  group2Data: readonly number[],
  options: TTestOptions = {},
): IndependentTTestResult {
  const {
    confidence = 0.95,
    alternative = 'two-sided',
    group1Name = 'Kelompok 1',
    group2Name = 'Kelompok 2',
  } = options;

  if (!Number.isFinite(confidence) || confidence <= 0 || confidence >= 1) {
    throw new StatsError(
      'INVALID_PARAMETER',
      'Tingkat kepercayaan harus di antara 0 dan 1 (eksklusif)',
    );
  }

  const n1 = group1Data.length;
  const n2 = group2Data.length;

  if (n1 === 0 || n2 === 0) {
    throw new StatsError('EMPTY_INPUT', 'Kedua kelompok data tidak boleh kosong');
  }

  if (n1 < 2 || n2 < 2) {
    throw new StatsError(
      'TOO_FEW_POINTS',
      'Setiap kelompok data butuh minimal 2 pengamatan untuk menghitung varians',
    );
  }

  // Statistik deskriptif kelompok 1
  const m1 = mean(group1Data);
  const v1 = variance(group1Data);
  const s1 = sd(group1Data);
  const se1 = s1 / Math.sqrt(n1);
  const tCritGroup1 = tPpf(1 - (1 - confidence) / 2, n1 - 1);
  const ci1: [number, number] = [m1 - tCritGroup1 * se1, m1 + tCritGroup1 * se1];

  // Statistik deskriptif kelompok 2
  const m2 = mean(group2Data);
  const v2 = variance(group2Data);
  const s2 = sd(group2Data);
  const se2 = s2 / Math.sqrt(n2);
  const tCritGroup2 = tPpf(1 - (1 - confidence) / 2, n2 - 1);
  const ci2: [number, number] = [m2 - tCritGroup2 * se2, m2 + tCritGroup2 * se2];

  const meanDiff = m1 - m2;

  // 1. Uji Kesamaan Varians (F-Test)
  let fStat: number;
  let dfF1: number;
  let dfF2: number;
  if (v1 >= v2) {
    fStat = v2 === 0 ? 1 : v1 / v2;
    dfF1 = n1 - 1;
    dfF2 = n2 - 1;
  } else {
    fStat = v1 === 0 ? 1 : v2 / v1;
    dfF1 = n2 - 1;
    dfF2 = n1 - 1;
  }
  const pF = Math.min(1, 2 * fSf(fStat, dfF1, dfF2));
  const equalVarianceAssumed = pF >= 0.05;

  // 2. Student's T-Test (Pooled Variance)
  const dfStudent = n1 + n2 - 2;
  const pooledVar = ((n1 - 1) * v1 + (n2 - 1) * v2) / dfStudent;
  const pooledSd = Math.sqrt(pooledVar);
  const seStudent = Math.sqrt(pooledVar * (1 / n1 + 1 / n2));
  const tStudent = seStudent === 0 ? 0 : meanDiff / seStudent;

  let pStudent: number;
  if (alternative === 'two-sided') {
    pStudent = tTwoSidedP(tStudent, dfStudent);
  } else if (alternative === 'less') {
    pStudent = tCdf(tStudent, dfStudent);
  } else {
    pStudent = tSf(tStudent, dfStudent);
  }

  const tCritStudent = tPpf(1 - (1 - confidence) / 2, dfStudent);
  const ciStudent: [number, number] = [
    meanDiff - tCritStudent * seStudent,
    meanDiff + tCritStudent * seStudent,
  ];

  // 3. Welch's T-Test (Unpooled Variance / Satterthwaite)
  const seWelch = Math.sqrt(v1 / n1 + v2 / n2);
  const tWelch = seWelch === 0 ? 0 : meanDiff / seWelch;

  const numWelchDf = Math.pow(v1 / n1 + v2 / n2, 2);
  const denomWelchDf = Math.pow(v1 / n1, 2) / (n1 - 1) + Math.pow(v2 / n2, 2) / (n2 - 1);
  const dfWelch = denomWelchDf === 0 ? dfStudent : numWelchDf / denomWelchDf;

  let pWelch: number;
  if (alternative === 'two-sided') {
    pWelch = tTwoSidedP(tWelch, dfWelch);
  } else if (alternative === 'less') {
    pWelch = tCdf(tWelch, dfWelch);
  } else {
    pWelch = tSf(tWelch, dfWelch);
  }

  const tCritWelch = tPpf(1 - (1 - confidence) / 2, dfWelch);
  const ciWelch: [number, number] = [
    meanDiff - tCritWelch * seWelch,
    meanDiff + tCritWelch * seWelch,
  ];

  // 4. Ukuran Efek (Cohen's d & Hedges' g)
  const cohensD = pooledSd === 0 ? 0 : meanDiff / pooledSd;
  // Koreksi bias sampel kecil Hedges (1 - 3 / (4*(n1+n2) - 9))
  const hedgesCorrection = 1 - 3 / (4 * (n1 + n2) - 9);
  const hedgesG = cohensD * hedgesCorrection;

  // Rekomendasi: Welch adalah default modern yang lebih aman, kecuali varians benar-benar homogen dan n sama
  const recommendedMethod = equalVarianceAssumed && n1 === n2 ? 'student' : 'welch';

  return {
    group1: {
      name: group1Name,
      n: n1,
      mean: m1,
      variance: v1,
      sd: s1,
      standardError: se1,
      ci: ci1,
    },
    group2: {
      name: group2Name,
      n: n2,
      mean: m2,
      variance: v2,
      sd: s2,
      standardError: se2,
      ci: ci2,
    },
    meanDifference: meanDiff,
    confidence,
    alternative,
    student: {
      t: tStudent,
      df: dfStudent,
      p: pStudent,
      standardError: seStudent,
      ci: ciStudent,
      criticalValue: tCritStudent,
    },
    welch: {
      t: tWelch,
      df: dfWelch,
      p: pWelch,
      standardError: seWelch,
      ci: ciWelch,
      criticalValue: tCritWelch,
    },
    varianceTest: {
      f: fStat,
      df1: dfF1,
      df2: dfF2,
      p: pF,
      equalVarianceAssumed,
    },
    cohensD,
    hedgesG,
    recommendedMethod,
  };
}
