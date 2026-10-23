/** Skala dan tick "angka cantik" untuk sumbu grafik. Murni, tanpa DOM. */

export interface NiceScale {
  min: number;
  max: number;
  step: number;
  ticks: number[];
}

function niceNum(range: number, round: boolean): number {
  const exp = Math.floor(Math.log10(range));
  const f = range / 10 ** exp;
  let nf: number;
  if (round) nf = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
  else nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * 10 ** exp;
}

/** Jumlah desimal yang dibutuhkan agar kelipatan `step` tampil tanpa pembulatan. */
export function stepDecimals(step: number): number {
  if (!(step > 0) || !Number.isFinite(step)) return 0;
  const d = Math.ceil(-Math.log10(step) - 1e-9);
  return Math.min(Math.max(d, 0), 10);
}

/** Skala sumbu yang mencakup [min, max] dengan sekitar `maxTicks` tick pada kelipatan bulat. */
export function niceScale(min: number, max: number, maxTicks = 6): NiceScale {
  if (!Number.isFinite(min) || !Number.isFinite(max))
    throw new RangeError('niceScale: batas harus hingga');
  if (min > max) [min, max] = [max, min];
  if (min === max) {
    const pad = min === 0 ? 1 : Math.abs(min) * 0.1;
    min -= pad;
    max += pad;
  }
  const range = niceNum(max - min, false);
  const step = niceNum(range / Math.max(maxTicks - 1, 1), true);
  const nMin = Math.floor(min / step + 1e-9) * step;
  const nMax = Math.ceil(max / step - 1e-9) * step;
  const dec = stepDecimals(step);
  const ticks: number[] = [];
  const count = Math.round((nMax - nMin) / step);
  for (let i = 0; i <= count; i++) ticks.push(Number((nMin + i * step).toFixed(dec)));
  return { min: ticks[0], max: ticks[ticks.length - 1], step, ticks };
}

/** Label tick: pemisah ribuan dan desimal sesuai locale; tanpa "-0". */
export function formatTick(v: number, decimals: number, locale: 'id' | 'en' = 'id'): string {
  const nf = new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping: true,
  });
  const s = nf.format(Object.is(v, -0) ? 0 : v);
  return /^-0([.,]0+)?$/.test(s) ? s.slice(1) : s;
}

export function linearMap(
  domain: [number, number],
  range: [number, number],
): (v: number) => number {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  const k = d1 === d0 ? 0 : (r1 - r0) / (d1 - d0);
  return (v) => r0 + (v - d0) * k;
}
