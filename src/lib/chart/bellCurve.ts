/**
 * Visualisasi Kurva Lonceng Distribusi Normal (Bell Curve SVG).
 * Dihasilkan sebagai string SVG mandiri yang siap tampil dan diekspor (PNG/SVG).
 */
import { normalPdf } from '../stats/distributions';
import { formatNumber, type NumberLocale } from '../format/number';
import { LIGHT_THEME, type ChartTheme, escapeXml } from './scatter';

export type BellCurveMode = 'left' | 'right' | 'two-tail' | 'center' | 'between' | 'outside';

export interface BellCurveOptions {
  z?: number;
  z1?: number;
  z2?: number;
  mean?: number;
  sd?: number;
  mode?: BellCurveMode;
  probability?: number;
  width?: number;
  height?: number;
  locale?: NumberLocale;
  theme?: ChartTheme;
  idPrefix?: string;
  showRawScale?: boolean;
}

export interface BellCurveChart {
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
 * Buat string SVG kurva distribusi normal dengan area probabilitas terarsir.
 */
export function buildBellCurveSvg(options: BellCurveOptions = {}): BellCurveChart {
  const {
    mean = 0,
    sd = 1,
    mode = 'left',
    probability,
    width = 640,
    height = 340,
    locale = 'id',
    theme = LIGHT_THEME,
    idPrefix = 'bell',
    showRawScale = true,
  } = options;

  let z1 = options.z1 ?? options.z ?? 0;
  let z2 = options.z2 ?? (mode === 'two-tail' || mode === 'center' ? -z1 : z1);
  if (z1 > z2 && (mode === 'between' || mode === 'outside')) {
    const tmp = z1;
    z1 = z2;
    z2 = tmp;
  }

  // Tentukan batas rentang kurva Z (default [-4, 4], diperluas jika z ekstrim)
  const maxAbsZ = Math.max(Math.abs(z1), Math.abs(z2), 3.5);
  const zLimit = Math.max(4, Math.min(6, Math.ceil(maxAbsZ + 0.5)));
  const zMin = -zLimit;
  const zMax = zLimit;

  // Margin tata letak
  const hasRaw = showRawScale && (mean !== 0 || sd !== 1);
  const top = hasRaw ? 54 : 36;
  const bottom = 54;
  const left = 44;
  const right = 44;
  const innerW = width - left - right;
  const innerH = height - top - bottom;
  const yBase = top + innerH;

  // Fungsi mapping koordinat
  const toX = (z: number) => left + ((z - zMin) / (zMax - zMin)) * innerW;
  const maxPdf = normalPdf(0) * 1.14; // beri ruang atas ~14%
  const toY = (pdf: number) => yBase - (pdf / maxPdf) * innerH;

  // Bangun garis kurva lonceng
  const steps = 160;
  const curvePoints: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const zVal = zMin + (i / steps) * (zMax - zMin);
    const xCoord = toX(zVal);
    const yCoord = toY(normalPdf(zVal));
    curvePoints.push([xCoord, yCoord]);
  }

  const curvePathD = curvePoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${n2(p[0])},${n2(p[1])}`)
    .join(' ');

  // Bangun area arsiran berdasarkan mode
  const shadingPolygons: string[] = [];

  const makePolygon = (fromZ: number, toZ: number): string => {
    const clampedFrom = Math.max(zMin, Math.min(zMax, fromZ));
    const clampedTo = Math.max(zMin, Math.min(zMax, toZ));
    if (clampedFrom >= clampedTo) return '';

    const pts: string[] = [];
    pts.push(`${n2(toX(clampedFrom))},${n2(yBase)}`);

    const polySteps = Math.max(10, Math.round(((clampedTo - clampedFrom) / (zMax - zMin)) * steps));
    for (let i = 0; i <= polySteps; i++) {
      const zv = clampedFrom + (i / polySteps) * (clampedTo - clampedFrom);
      pts.push(`${n2(toX(zv))},${n2(toY(normalPdf(zv)))}`);
    }
    pts.push(`${n2(toX(clampedTo))},${n2(yBase)}`);
    return `<polygon points="${pts.join(' ')}" fill="${theme.series}" fill-opacity="0.18" />`;
  };

  const absVal = Math.abs(z1);

  switch (mode) {
    case 'left':
      shadingPolygons.push(makePolygon(zMin, z1));
      break;
    case 'right':
      shadingPolygons.push(makePolygon(z1, zMax));
      break;
    case 'center':
      shadingPolygons.push(makePolygon(-absVal, absVal));
      break;
    case 'two-tail':
      shadingPolygons.push(makePolygon(zMin, -absVal));
      shadingPolygons.push(makePolygon(absVal, zMax));
      break;
    case 'between':
      shadingPolygons.push(makePolygon(Math.min(z1, z2), Math.max(z1, z2)));
      break;
    case 'outside':
      shadingPolygons.push(makePolygon(zMin, Math.min(z1, z2)));
      shadingPolygons.push(makePolygon(Math.max(z1, z2), zMax));
      break;
  }

  // Elemen SVG parts
  const parts: string[] = [];

  // 1. Grid vertikal dan garis sumbu standar deviasi (-3 sampai +3)
  const ticks = [-3, -2, -1, 0, 1, 2, 3];
  ticks.forEach((t) => {
    const xPos = toX(t);
    const isCenter = t === 0;
    parts.push(
      `<line x1="${n2(xPos)}" x2="${n2(xPos)}" y1="${top}" y2="${yBase}" stroke="${
        isCenter ? theme.axis : theme.grid
      }" stroke-width="${isCenter ? '1.5' : '1'}" stroke-dasharray="${isCenter ? '' : '3 3'}"/>`,
    );

    // Teks skala Z di bawah
    const labelZ = t === 0 ? '0' : t > 0 ? `+${t}` : `${t}`;
    parts.push(
      `<text x="${n2(xPos)}" y="${yBase + 18}" text-anchor="middle" font-size="12" font-family="${FONT}" fill="${theme.muted}">${labelZ}</text>`,
    );

    // Teks skala X mentah di atas (jika parameter bukan standar)
    if (hasRaw) {
      const rawVal = mean + t * sd;
      const fmtRaw = formatNumber(rawVal, { decimals: Number.isInteger(rawVal) ? 0 : 2, locale });
      parts.push(
        `<text x="${n2(xPos)}" y="${top - 12}" text-anchor="middle" font-size="11" font-family="${FONT}" fill="${theme.muted}">${escapeXml(fmtRaw)}</text>`,
      );
    }
  });

  // Label nama sumbu Z dan X
  parts.push(
    `<text x="${left + innerW / 2}" y="${yBase + 38}" text-anchor="middle" font-size="12" font-weight="600" font-family="${FONT}" fill="${theme.ink}">Skor Baku (Z)</text>`,
  );
  if (hasRaw) {
    parts.push(
      `<text x="${left + innerW / 2}" y="${top - 30}" text-anchor="middle" font-size="11" font-weight="600" font-family="${FONT}" fill="${theme.muted}">Nilai Riil (X = μ + Z·σ)</text>`,
    );
  }

  // 2. Garis sumbu dasar horizontal
  parts.push(
    `<line x1="${left}" x2="${left + innerW}" y1="${yBase}" y2="${yBase}" stroke="${theme.axis}" stroke-width="1.5"/>`,
  );

  // 3. Area arsiran probabilitas
  parts.push(...shadingPolygons);

  // 4. Garis kurva lonceng utama
  parts.push(
    `<path d="${curvePathD}" fill="none" stroke="${theme.series}" stroke-width="2.5" stroke-linecap="round"/>`,
  );

  // 5. Garis penanda posisi Z aktif
  const activeZList = mode === 'between' || mode === 'outside' ? [z1, z2] : [z1];
  if (mode === 'two-tail' || mode === 'center') {
    if (Math.abs(z1) > 0.001) activeZList.push(-z1);
  }

  activeZList.forEach((az) => {
    if (az >= zMin && az <= zMax) {
      const xPos = toX(az);
      const yTopCurve = toY(normalPdf(az));
      parts.push(
        `<line x1="${n2(xPos)}" x2="${n2(xPos)}" y1="${n2(yTopCurve)}" y2="${yBase}" stroke="#DC2626" stroke-width="2" stroke-dasharray="4 2"/>`,
      );
      parts.push(
        `<circle cx="${n2(xPos)}" cy="${n2(yTopCurve)}" r="4.5" fill="#DC2626" stroke="#FFFFFF" stroke-width="2"/>`,
      );
    }
  });

  // 6. Badge/Keterangan Probabilitas (jika diberikan)
  if (probability !== undefined && Number.isFinite(probability)) {
    const pct = formatNumber(probability * 100, { decimals: 2, locale });
    const pStr = formatNumber(probability, { decimals: 4, locale });
    const badgeText = `Area = ${pct}% (p = ${pStr})`;
    const badgeW = Math.max(160, badgeText.length * 7.5 + 24);
    const badgeX = left + innerW - badgeW - 8;
    const badgeY = top + 10;

    parts.push(
      `<g transform="translate(${n2(badgeX)}, ${n2(badgeY)})">`,
      `<rect width="${n2(badgeW)}" height="26" rx="13" fill="#EFF6FF" stroke="#BFDBFE" stroke-width="1"/>`,
      `<text x="${n2(badgeW / 2)}" y="17" text-anchor="middle" font-size="12" font-weight="600" font-family="${FONT}" fill="#1E40AF">${escapeXml(badgeText)}</text>`,
      `</g>`,
    );
  }

  // Keterangan Aksesibilitas
  const zDesc = activeZList.map((v) => formatNumber(v, { decimals: 2, locale })).join(', ');
  const description = `Grafik kurva distribusi normal baku dengan z = ${zDesc}, rata-rata μ = ${formatNumber(mean, { decimals: 2, locale })}, dan standar deviasi σ = ${formatNumber(sd, { decimals: 2, locale })}. Mode area: ${mode}.`;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${idPrefix}-title ${idPrefix}-desc" style="width:100%;height:auto;max-width:${width}px;background:${theme.surface};">`,
    `<title id="${idPrefix}-title">Kurva Distribusi Normal Baku (Z-Score)</title>`,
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
