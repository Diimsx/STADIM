/**
 * Scatter plot regresi sebagai string SVG mandiri (siap tampil dan siap diekspor PNG/SVG).
 * Spesifikasi mengikuti panduan dataviz: garis 2px, titik r>=4 dengan ring permukaan 2px,
 * pita CI wash ~10%, grid hairline solid, teks memakai warna teks (bukan warna seri).
 * Semua teks dari luar di-escape; angka hanya masuk lewat format numerik.
 */
import { meanResponseInterval, type SimpleRegressionResult } from '../stats/regression';
import { formatNumber, type NumberLocale } from '../format/number';
import { formatTick, linearMap, niceScale, stepDecimals } from './scale';

export interface ChartTheme {
  surface: string;
  ink: string;
  muted: string;
  grid: string;
  axis: string;
  series: string;
}

export const LIGHT_THEME: ChartTheme = {
  surface: '#FFFFFF',
  ink: '#0F172A',
  muted: '#64748B',
  grid: '#E2E8F0',
  axis: '#CBD5E1',
  series: '#2563EB',
};

export interface ScatterOptions {
  width?: number;
  height?: number;
  xName?: string;
  yName?: string;
  showBand?: boolean;
  locale?: NumberLocale;
  theme?: ChartTheme;
  /** Awalan id elemen agar unik bila ada lebih dari satu grafik di halaman. */
  idPrefix?: string;
}

export interface ScatterChart {
  svg: string;
  width: number;
  height: number;
  /** Deskripsi teks grafik (juga dipakai sebagai <desc> aksesibilitas). */
  description: string;
}

const FONT = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
const CHAR_W = 6.4; // lebar rata-rata karakter 12px, untuk estimasi tata letak

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const n2 = (v: number) => (Math.round(v * 100) / 100).toString();

export function buildScatterSvg(
  x: readonly number[],
  y: readonly number[],
  model: SimpleRegressionResult,
  options: ScatterOptions = {},
): ScatterChart {
  const {
    width = 640,
    height = 400,
    xName = 'X',
    yName = 'Y',
    showBand = true,
    locale = 'id',
    theme = LIGHT_THEME,
    idPrefix = 'scatter',
  } = options;
  if (x.length !== y.length || x.length === 0)
    throw new RangeError('buildScatterSvg: x dan y harus sama panjang dan tidak kosong');

  const xMinData = Math.min(...x);
  const xMaxData = Math.max(...x);

  // Pita CI di sepanjang rentang data (tidak diekstrapolasi di luar data).
  const SAMPLES = 40;
  const band = showBand
    ? Array.from({ length: SAMPLES + 1 }, (_, i) =>
        meanResponseInterval(model, xMinData + ((xMaxData - xMinData) * i) / SAMPLES),
      )
    : [];

  const yLo = Math.min(
    ...y,
    model.b0 + model.b1 * xMinData,
    model.b0 + model.b1 * xMaxData,
    ...band.map((b) => b.lower),
  );
  const yHi = Math.max(
    ...y,
    model.b0 + model.b1 * xMinData,
    model.b0 + model.b1 * xMaxData,
    ...band.map((b) => b.upper),
  );
  const xPad = (xMaxData - xMinData) * 0.05;
  const yPad = (yHi - yLo) * 0.06;

  const compact = width < 480;
  const xScale = niceScale(xMinData - xPad, xMaxData + xPad, compact ? 5 : 7);
  const yScale = niceScale(yLo - yPad, yHi + yPad, compact ? 5 : 6);
  const xDec = stepDecimals(xScale.step);
  const yDec = stepDecimals(yScale.step);
  const yLabels = yScale.ticks.map((t) => formatTick(t, yDec, locale));
  const xLabels = xScale.ticks.map((t) => formatTick(t, xDec, locale));

  // Legenda (alur baris otomatis bila tidak muat).
  const legendItems: { kind: 'dot' | 'line' | 'band'; label: string }[] = [
    { kind: 'dot', label: 'Data' },
    { kind: 'line', label: 'Garis regresi' },
  ];
  if (showBand)
    legendItems.push({
      kind: 'band',
      label: `Pita CI ${Math.round(model.confidence * 1000) / 10}%`,
    });

  const maxYLabel = Math.max(...yLabels.map((l) => l.length));
  const left = Math.round(26 + maxYLabel * CHAR_W + 10);
  const right = 16;
  const innerW = width - left - right;
  const legendRowH = 20;
  const legendPos: { x: number; row: number }[] = [];
  let cx = 0;
  let row = 0;
  for (const it of legendItems) {
    const w = 22 + it.label.length * CHAR_W + 18;
    if (cx > 0 && cx + w > innerW) {
      cx = 0;
      row++;
    }
    legendPos.push({ x: cx, row });
    cx += w;
  }
  const legendRows = row + 1;
  const top = 12 + legendRows * legendRowH + 8;
  const bottom = 52;
  const innerH = height - top - bottom;

  const sx = linearMap([xScale.min, xScale.max], [left, left + innerW]);
  const sy = linearMap([yScale.min, yScale.max], [top + innerH, top]);

  const id = (s: string) => `${idPrefix}-${s}`;
  const parts: string[] = [];

  // Grid horizontal hairline + label sumbu Y
  yScale.ticks.forEach((t, i) => {
    const yy = n2(sy(t));
    parts.push(
      `<line x1="${left}" x2="${left + innerW}" y1="${yy}" y2="${yy}" stroke="${theme.grid}" stroke-width="1"/>`,
    );
    parts.push(
      `<text x="${left - 8}" y="${n2(sy(t) + 4)}" text-anchor="end" font-size="12" fill="${theme.muted}">${escapeXml(yLabels[i])}</text>`,
    );
  });
  // Label sumbu X + tick pendek
  xScale.ticks.forEach((t, i) => {
    const xx = n2(sx(t));
    parts.push(
      `<line x1="${xx}" x2="${xx}" y1="${top + innerH}" y2="${top + innerH + 4}" stroke="${theme.axis}" stroke-width="1"/>`,
    );
    parts.push(
      `<text x="${xx}" y="${top + innerH + 19}" text-anchor="middle" font-size="12" fill="${theme.muted}">${escapeXml(xLabels[i])}</text>`,
    );
  });
  // Garis sumbu
  parts.push(
    `<line x1="${left}" x2="${left + innerW}" y1="${top + innerH}" y2="${top + innerH}" stroke="${theme.axis}" stroke-width="1"/>`,
  );
  parts.push(
    `<line x1="${left}" x2="${left}" y1="${top}" y2="${top + innerH}" stroke="${theme.axis}" stroke-width="1"/>`,
  );

  // Pita CI
  if (band.length) {
    const upper = band.map((b) => `${n2(sx(b.x))},${n2(sy(b.upper))}`);
    const lower = band.map((b) => `${n2(sx(b.x))},${n2(sy(b.lower))}`).reverse();
    parts.push(
      `<polygon points="${upper.concat(lower).join(' ')}" fill="${theme.series}" fill-opacity="0.12" stroke="none"/>`,
    );
  }

  // Garis regresi (hanya di rentang data)
  const yAt = (v: number) => model.b0 + model.b1 * v;
  parts.push(
    `<line x1="${n2(sx(xMinData))}" y1="${n2(sy(yAt(xMinData)))}" x2="${n2(sx(xMaxData))}" y2="${n2(sy(yAt(xMaxData)))}" stroke="${theme.series}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  );

  // Titik data: area sentuh 10px transparan + ring permukaan 2px; <title> = tooltip bawaan
  const fx = (v: number) => formatNumber(v, { decimals: 4, locale }).replace(/(,|\.)?0+$/, '');
  x.forEach((xi, i) => {
    const cxp = n2(sx(xi));
    const cyp = n2(sy(y[i]));
    parts.push(
      `<g data-index="${i}"><title>${escapeXml(`Titik ${i + 1}: ${xName} = ${fx(xi)}; ${yName} = ${fx(y[i])}`)}</title>` +
        `<circle cx="${cxp}" cy="${cyp}" r="10" fill="transparent"/>` +
        `<circle cx="${cxp}" cy="${cyp}" r="4.5" fill="${theme.series}" stroke="${theme.surface}" stroke-width="2"/></g>`,
    );
  });

  // Judul sumbu (warna teks, bukan warna seri)
  parts.push(
    `<text x="${n2(left + innerW / 2)}" y="${height - 10}" text-anchor="middle" font-size="12" font-weight="600" fill="${theme.ink}">${escapeXml(xName)}</text>`,
  );
  parts.push(
    `<text transform="translate(14 ${n2(top + innerH / 2)}) rotate(-90)" text-anchor="middle" font-size="12" font-weight="600" fill="${theme.ink}">${escapeXml(yName)}</text>`,
  );

  // Legenda
  legendItems.forEach((it, i) => {
    const p = legendPos[i];
    const lx = left + p.x;
    const ly = 12 + p.row * legendRowH + 10;
    let key = '';
    if (it.kind === 'dot')
      key = `<circle cx="${lx + 8}" cy="${ly}" r="4.5" fill="${theme.series}" stroke="${theme.surface}" stroke-width="2"/>`;
    if (it.kind === 'line')
      key = `<line x1="${lx}" x2="${lx + 16}" y1="${ly}" y2="${ly}" stroke="${theme.series}" stroke-width="2" stroke-linecap="round"/>`;
    if (it.kind === 'band')
      key = `<rect x="${lx}" y="${ly - 5}" width="16" height="10" rx="2" fill="${theme.series}" fill-opacity="0.12"/>`;
    parts.push(
      key +
        `<text x="${lx + 22}" y="${ly + 4}" font-size="12" fill="${theme.muted}">${escapeXml(it.label)}</text>`,
    );
  });

  const sign = model.b1 < 0 ? '−' : '+';
  const description =
    `Diagram pencar ${model.n} titik data ${yName} terhadap ${xName} dengan garis regresi ` +
    `ŷ = ${formatNumber(model.b0, { decimals: 4, locale })} ${sign} ${formatNumber(Math.abs(model.b1), { decimals: 4, locale })}·x; ` +
    `r = ${formatNumber(model.r, { decimals: 4, locale })}, R² = ${formatNumber(model.r2, { decimals: 4, locale })}.`;
  const title = `Scatter plot ${yName} terhadap ${xName}`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" ` +
    `role="img" aria-labelledby="${id('title')} ${id('desc')}" font-family="${FONT}">` +
    `<title id="${id('title')}">${escapeXml(title)}</title><desc id="${id('desc')}">${escapeXml(description)}</desc>` +
    `<rect width="${width}" height="${height}" fill="${theme.surface}"/>` +
    parts.join('') +
    `</svg>`;

  return { svg, width, height, description };
}
