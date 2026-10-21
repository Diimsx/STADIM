/**
 * Visualisasi perbandingan dua kelompok data (Group Comparison SVG).
 * Menampilkan sebaran data (strip/jitter), titik rata-rata (mean),
 * error bar interval kepercayaan (CI 95%), serta braket perbedaan signifikansi.
 */
import { niceScale, linearMap, formatTick, stepDecimals } from './scale';
import { formatNumber, formatP, type NumberLocale } from '../format/number';
import { LIGHT_THEME, type ChartTheme, escapeXml } from './scatter';

export interface GroupComparisonOptions {
  group1Data: readonly number[];
  group2Data: readonly number[];
  group1Name?: string;
  group2Name?: string;
  mean1: number;
  mean2: number;
  ci1: [number, number];
  ci2: [number, number];
  pValue: number;
  meanDifference: number;
  width?: number;
  height?: number;
  locale?: NumberLocale;
  theme?: ChartTheme;
  idPrefix?: string;
}

export interface GroupComparisonChart {
  svg: string;
  width: number;
  height: number;
  description: string;
}

const FONT = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";

function n2(v: number): string {
  return Number.isFinite(v) ? v.toFixed(2) : '0';
}

/**
 * Pseudo-random deterministik berbasis index agar posisi jitter titik konsisten.
 */
function pseudoRandom(seed: number): number {
  const x = Math.sin(seed * 9999 + 1) * 10000;
  return x - Math.floor(x);
}

export function buildGroupComparisonSvg(options: GroupComparisonOptions): GroupComparisonChart {
  const {
    group1Data,
    group2Data,
    group1Name = 'Kelompok 1',
    group2Name = 'Kelompok 2',
    mean1,
    mean2,
    ci1,
    ci2,
    pValue,
    meanDifference,
    width = 600,
    height = 360,
    locale = 'id',
    theme = LIGHT_THEME,
    idPrefix = 'grp',
  } = options;

  // Tentukan rentang data global
  const allValues = [...group1Data, ...group2Data, ci1[0], ci1[1], ci2[0], ci2[1]];
  let minVal = Math.min(...allValues);
  let maxVal = Math.max(...allValues);
  if (minVal === maxVal) {
    minVal -= 1;
    maxVal += 1;
  }

  // Hitung skala sumbu Y yang rapi
  const yScale = niceScale(minVal, maxVal, 5);
  const stepDec = stepDecimals(yScale.step);
  const yLabels = yScale.ticks.map((t) => formatTick(t, stepDec, locale));

  // Margin tata letak
  const top = 54;
  const bottom = 48;
  const left = 56;
  const right = 36;
  const innerW = width - left - right;
  const innerH = height - top - bottom;

  const toY = linearMap([yScale.min, yScale.max], [top + innerH, top]);

  // Kolom X untuk kelompok 1 dan 2
  const col1X = left + innerW * 0.3;
  const col2X = left + innerW * 0.7;

  const parts: string[] = [];

  // 1. Grid horizontal dan label sumbu Y
  yScale.ticks.forEach((t, i) => {
    const yPos = toY(t);
    parts.push(
      `<line x1="${left}" x2="${left + innerW}" y1="${n2(yPos)}" y2="${n2(yPos)}" stroke="${theme.grid}" stroke-width="1"/>`,
      `<text x="${left - 10}" y="${n2(yPos + 4)}" text-anchor="end" font-size="12" font-family="${FONT}" fill="${theme.muted}">${escapeXml(yLabels[i])}</text>`,
    );
  });

  // Garis sumbu dasar
  parts.push(
    `<line x1="${left}" x2="${left + innerW}" y1="${n2(top + innerH)}" y2="${n2(top + innerH)}" stroke="${theme.axis}" stroke-width="1.5"/>`,
  );

  // Fungsi helper render kelompok (titik jitter + error bar + mean)
  const renderGroup = (
    data: readonly number[],
    colX: number,
    name: string,
    grpMean: number,
    grpCi: [number, number],
    color: string,
    seedOffset: number,
  ) => {
    // Label nama kelompok di bawah
    parts.push(
      `<text x="${n2(colX)}" y="${n2(top + innerH + 24)}" text-anchor="middle" font-size="13" font-weight="600" font-family="${FONT}" fill="${theme.ink}">${escapeXml(name)}</text>`,
      `<text x="${n2(colX)}" y="${n2(top + innerH + 38)}" text-anchor="middle" font-size="11" font-family="${FONT}" fill="${theme.muted}">n = ${data.length}</text>`,
    );

    // Titik data individual dengan jitter
    const jitterSpread = 38;
    data.forEach((val, idx) => {
      const jx = (pseudoRandom(idx + seedOffset) - 0.5) * jitterSpread;
      const xPos = colX + jx;
      const yPos = toY(val);
      parts.push(
        `<circle cx="${n2(xPos)}" cy="${n2(yPos)}" r="4" fill="${color}" fill-opacity="0.32" stroke="${color}" stroke-width="1"/>`,
      );
    });

    // Error bar Interval Kepercayaan (CI)
    const yCiLo = toY(grpCi[0]);
    const yCiHi = toY(grpCi[1]);
    const capWidth = 14;

    // Batang vertikal CI
    parts.push(
      `<line x1="${n2(colX)}" x2="${n2(colX)}" y1="${n2(yCiLo)}" y2="${n2(yCiHi)}" stroke="${theme.ink}" stroke-width="2.5" stroke-linecap="round"/>`,
    );
    // Topi bawah CI
    parts.push(
      `<line x1="${n2(colX - capWidth)}" x2="${n2(colX + capWidth)}" y1="${n2(yCiLo)}" y2="${n2(yCiLo)}" stroke="${theme.ink}" stroke-width="2"/>`,
    );
    // Topi atas CI
    parts.push(
      `<line x1="${n2(colX - capWidth)}" x2="${n2(colX + capWidth)}" y1="${n2(yCiHi)}" y2="${n2(yCiHi)}" stroke="${theme.ink}" stroke-width="2"/>`,
    );

    // Titik Rata-rata (Mean marker)
    const yMean = toY(grpMean);
    parts.push(
      `<circle cx="${n2(colX)}" cy="${n2(yMean)}" r="6" fill="#FFFFFF" stroke="${color}" stroke-width="3"/>`,
      `<circle cx="${n2(colX)}" cy="${n2(yMean)}" r="2.5" fill="${color}"/>`,
    );

    // Teks nilai rata-rata di samping marker
    const meanTxt = `x̄ = ${formatNumber(grpMean, { decimals: 2, locale })}`;
    parts.push(
      `<text x="${n2(colX + 16)}" y="${n2(yMean + 4)}" font-size="11" font-weight="600" font-family="${FONT}" fill="${color}">${escapeXml(meanTxt)}</text>`,
    );
  };

  // Render kedua kelompok
  renderGroup(group1Data, col1X, group1Name, mean1, ci1, '#2563EB', 10);
  renderGroup(group2Data, col2X, group2Name, mean2, ci2, '#0D9488', 80);

  // 3. Braket perbandingan signifikansi di atas
  const bracketY = top - 18;
  const bracketHeight = 6;
  parts.push(
    `<path d="M ${n2(col1X)},${n2(bracketY + bracketHeight)} L ${n2(col1X)},${n2(bracketY)} L ${n2(col2X)},${n2(bracketY)} L ${n2(col2X)},${n2(bracketY + bracketHeight)}" fill="none" stroke="${theme.ink}" stroke-width="1.5"/>`,
  );

  // Label signifikansi (p-value & stars)
  let sigText = 'ns';
  if (pValue < 0.001) sigText = '*** (p < 0,001)';
  else if (pValue < 0.01) sigText = `** (p = ${formatP(pValue, { decimals: 3, locale })})`;
  else if (pValue < 0.05) sigText = `* (p = ${formatP(pValue, { decimals: 3, locale })})`;
  else sigText = `ns (p = ${formatP(pValue, { decimals: 3, locale })})`;

  const diffTxt = `Δ = ${formatNumber(meanDifference, { decimals: 2, locale })}  •  ${sigText}`;
  const midX = (col1X + col2X) / 2;
  parts.push(
    `<text x="${n2(midX)}" y="${n2(bracketY - 6)}" text-anchor="middle" font-size="11" font-weight="600" font-family="${FONT}" fill="${theme.ink}">${escapeXml(diffTxt)}</text>`,
  );

  const description = `Grafik perbandingan rata-rata antara ${group1Name} (rata-rata ${formatNumber(mean1, { decimals: 2, locale })}) dan ${group2Name} (rata-rata ${formatNumber(mean2, { decimals: 2, locale })}). Selisih rata-rata adalah ${formatNumber(meanDifference, { decimals: 2, locale })} dengan nilai-p = ${formatP(pValue, { decimals: 4, locale })}.`;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${idPrefix}-title ${idPrefix}-desc" style="width:100%;height:auto;max-width:${width}px;background:${theme.surface};">`,
    `<title id="${idPrefix}-title">Grafik Perbandingan Rata-Rata Dua Kelompok</title>`,
    `<desc id="${idPrefix}-desc">${escapeXml(description)}</desc>`,
    ...parts,
    `</svg>`,
  ].join('\n');

  return {
    svg,
    width,
    height,
    description,
  };
}
