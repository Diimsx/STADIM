import { sumCrossDeviations, sumSquaredDeviations, mean } from './descriptive';
import { fSf, tPpf, tTwoSidedP } from './distributions';
import { StatsError } from './errors';

export interface CoefficientResult {
  estimate: number;
  standardError: number;
  /** Bernilai ±Infinity bila model cocok sempurna (galat baku = 0). */
  t: number;
  /** p-value dua sisi untuk H0: koefisien = 0. */
  p: number;
  /** Interval kepercayaan [bawah, atas] pada tingkat `confidence`. */
  ci: [number, number];
}

export interface AnovaResult {
  regression: { ss: number; df: number; ms: number };
  residual: { ss: number; df: number; ms: number };
  total: { ss: number; df: number };
  /** Bernilai Infinity bila model cocok sempurna. */
  f: number;
  p: number;
}

export interface SimpleRegressionResult {
  n: number;
  confidence: number;
  meanX: number;
  meanY: number;
  sxx: number;
  syy: number;
  sxy: number;
  b0: number;
  b1: number;
  /** Koefisien korelasi Pearson (bertanda sama dengan b1). */
  r: number;
  r2: number;
  adjR2: number;
  /** Galat baku estimasi, √(SSE / (n - 2)). */
  seRegression: number;
  /** true bila semua titik tepat di garis (SSE = 0). t dan F dapat bernilai Infinity. */
  perfectFit: boolean;
  intercept: CoefficientResult;
  slope: CoefficientResult;
  anova: AnovaResult;
  fitted: number[];
  residuals: number[];
  /** t kritis dua sisi yang dipakai untuk CI. */
  tCritical: number;
}

export interface RegressionOptions {
  /** Tingkat kepercayaan CI, default 0.95. Harus di antara 0 dan 1 (eksklusif). */
  confidence?: number;
}

/**
 * Regresi linear sederhana kuadrat terkecil: ŷ = b0 + b1·x.
 * Melempar StatsError untuk input yang tidak dapat dihitung (lihat errors.ts).
 */
export function simpleLinearRegression(
  x: readonly number[],
  y: readonly number[],
  options: RegressionOptions = {},
): SimpleRegressionResult {
  const confidence = options.confidence ?? 0.95;
  if (!(confidence > 0 && confidence < 1)) {
    throw new StatsError('INVALID_PARAMETER', 'Tingkat kepercayaan harus di antara 0 dan 1');
  }
  if (x.length !== y.length)
    throw new StatsError('LENGTH_MISMATCH', 'Jumlah data X dan Y harus sama');
  const n = x.length;
  if (n === 0) throw new StatsError('EMPTY_INPUT', 'Data kosong');
  if (n < 3) throw new StatsError('TOO_FEW_POINTS', 'Regresi butuh minimal 3 pasang data');

  const meanX = mean(x); // juga memvalidasi NON_FINITE
  const meanY = mean(y);
  const sxx = sumSquaredDeviations(x);
  const syy = sumSquaredDeviations(y);
  if (sxx === 0)
    throw new StatsError(
      'ZERO_VARIANCE_X',
      'Semua nilai X sama; garis regresi tidak dapat dihitung',
    );
  if (syy === 0)
    throw new StatsError(
      'ZERO_VARIANCE_Y',
      'Semua nilai Y sama; korelasi dan R² tidak terdefinisi',
    );
  const sxy = sumCrossDeviations(x, y);

  const b1 = sxy / sxx;
  const b0 = meanY - b1 * meanX;

  const fitted = x.map((xi) => b0 + b1 * xi);
  const residuals = y.map((yi, i) => yi - fitted[i]);
  let sse = 0;
  for (const e of residuals) sse += e * e;

  const df = n - 2;
  const ssReg = Math.max(syy - sse, 0);
  const r2 = Math.min(ssReg / syy, 1);
  const r = Math.sign(b1) * Math.sqrt(r2);
  const adjR2 = 1 - ((1 - r2) * (n - 1)) / df;

  const msRes = sse / df;
  const seRegression = Math.sqrt(msRes);
  const perfectFit = sse === 0;

  const seB1 = seRegression / Math.sqrt(sxx);
  const seB0 = seRegression * Math.sqrt(1 / n + (meanX * meanX) / sxx);

  const tCritical = tPpf(1 - (1 - confidence) / 2, df);

  const makeCoef = (estimate: number, se: number): CoefficientResult => {
    if (perfectFit || se === 0) {
      return {
        estimate,
        standardError: 0,
        t: estimate === 0 ? 0 : Math.sign(estimate) * Infinity,
        p: estimate === 0 ? 1 : 0,
        ci: [estimate, estimate],
      };
    }
    const t = estimate / se;
    return {
      estimate,
      standardError: se,
      t,
      p: tTwoSidedP(t, df),
      ci: [estimate - tCritical * se, estimate + tCritical * se],
    };
  };

  const fStat = perfectFit ? Infinity : ssReg / msRes;

  return {
    n,
    confidence,
    meanX,
    meanY,
    sxx,
    syy,
    sxy,
    b0,
    b1,
    r,
    r2,
    adjR2,
    seRegression,
    perfectFit,
    intercept: makeCoef(b0, seB0),
    slope: makeCoef(b1, seB1),
    anova: {
      regression: { ss: ssReg, df: 1, ms: ssReg },
      residual: { ss: sse, df, ms: msRes },
      total: { ss: syy, df: n - 1 },
      f: fStat,
      p: perfectFit ? 0 : fSf(fStat, 1, df),
    },
    fitted,
    residuals,
    tCritical,
  };
}

/** Prediksi ŷ untuk nilai x tertentu memakai model hasil regresi. */
export function predict(model: Pick<SimpleRegressionResult, 'b0' | 'b1'>, x: number): number {
  if (!Number.isFinite(x)) throw new StatsError('NON_FINITE', 'Nilai x harus berupa angka hingga');
  return model.b0 + model.b1 * x;
}

export interface MeanResponseInterval {
  x: number;
  fit: number;
  lower: number;
  upper: number;
}

/**
 * Interval kepercayaan untuk RATA-RATA respons pada x0 (bukan interval prediksi individu):
 * ŷ(x0) ± t·s·√(1/n + (x0 − x̄)² / Sxx), memakai `confidence` dan `tCritical` dari model.
 */
export function meanResponseInterval(
  model: Pick<
    SimpleRegressionResult,
    'b0' | 'b1' | 'n' | 'meanX' | 'sxx' | 'seRegression' | 'tCritical'
  >,
  x0: number,
): MeanResponseInterval {
  if (!Number.isFinite(x0)) throw new StatsError('NON_FINITE', 'Nilai x harus berupa angka hingga');
  const fit = model.b0 + model.b1 * x0;
  const d = x0 - model.meanX;
  const half = model.tCritical * model.seRegression * Math.sqrt(1 / model.n + (d * d) / model.sxx);
  return { x: x0, fit, lower: fit - half, upper: fit + half };
}

export interface IntervalResult {
  x: number;
  /** ŷ pada x. */
  fit: number;
  /** Galat baku yang dipakai untuk interval ini. */
  standardError: number;
  lower: number;
  upper: number;
}

type IntervalModel = Pick<
  SimpleRegressionResult,
  'b0' | 'b1' | 'n' | 'meanX' | 'sxx' | 'seRegression' | 'tCritical'
>;

function predictionIntervalAt(model: IntervalModel, x: number): IntervalResult {
  const extra = 1;
  if (!Number.isFinite(x)) throw new StatsError('NON_FINITE', 'Nilai x harus berupa angka hingga');
  const fit = model.b0 + model.b1 * x;
  const d = x - model.meanX;
  const se = model.seRegression * Math.sqrt(extra + 1 / model.n + (d * d) / model.sxx);
  const half = model.tCritical * se;
  return { x, fit, standardError: se, lower: fit - half, upper: fit + half };
}

/**
 * Interval prediksi untuk SATU observasi baru Y pada x (lebih lebar dari interval rata-rata):
 * ŷ(x0) ± t·s·√(1 + 1/n + (x0 − x̄)² / Sxx).
 */
export function predictionInterval(model: IntervalModel, x: number): IntervalResult {
  return predictionIntervalAt(model, x);
}
