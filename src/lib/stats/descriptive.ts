import { StatsError } from './errors';

export function mean(data: readonly number[]): number {
  if (data.length === 0) {
    throw new StatsError('EMPTY_INPUT', 'Data kosong');
  }
  let sum = 0;
  for (const v of data) {
    if (!Number.isFinite(v)) {
      throw new StatsError('NON_FINITE', 'Data memuat nilai yang bukan angka hingga');
    }
    sum += v;
  }
  return sum / data.length;
}

export function sumSquaredDeviations(data: readonly number[]): number {
  const m = mean(data);
  let ss = 0;
  for (const v of data) {
    const d = v - m;
    ss += d * d;
  }
  return ss;
}

export function sumCrossDeviations(x: readonly number[], y: readonly number[]): number {
  if (x.length !== y.length) {
    throw new StatsError('LENGTH_MISMATCH', 'Jumlah data X dan Y harus sama');
  }
  const mx = mean(x);
  const my = mean(y);
  let sxy = 0;
  for (let i = 0; i < x.length; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
  }
  return sxy;
}

export function variance(data: readonly number[], ddof = 1): number {
  if (data.length <= ddof) {
    throw new StatsError('TOO_FEW_POINTS', 'Data terlalu sedikit untuk menghitung varians');
  }
  return sumSquaredDeviations(data) / (data.length - ddof);
}

export function sd(data: readonly number[], ddof = 1): number {
  return Math.sqrt(variance(data, ddof));
}
