import { describe, it, expect } from 'vitest';
import { buildGroupComparisonSvg } from '../../src/lib/chart/groupComparison';

describe('buildGroupComparisonSvg', () => {
  const g1 = [10, 12, 14, 15, 18];
  const g2 = [20, 22, 23, 25, 27, 28, 30];

  it('menghasilkan SVG mandiri dan atribut aksesibilitas', () => {
    const chart = buildGroupComparisonSvg({
      group1Data: g1,
      group2Data: g2,
      group1Name: 'Kelas A',
      group2Name: 'Kelas B',
      mean1: 13.8,
      mean2: 25.0,
      ci1: [10.5, 17.1],
      ci2: [22.0, 28.0],
      pValue: 0.0002,
      meanDifference: -11.2,
    });

    expect(chart.svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(chart.svg.includes('role="img"')).toBe(true);
    expect(chart.svg.includes('<title id="grp-title">')).toBe(true);
    expect(chart.svg.includes('<desc id="grp-desc">')).toBe(true);
    expect(chart.svg.endsWith('</svg>')).toBe(true);
    expect(chart.width).toBe(600);
    expect(chart.height).toBe(360);
  });

  it('menampilkan nama kelompok, jumlah sampel, dan nilai rata-rata', () => {
    const chart = buildGroupComparisonSvg({
      group1Data: g1,
      group2Data: g2,
      group1Name: 'Kelas A',
      group2Name: 'Kelas B',
      mean1: 13.8,
      mean2: 25.0,
      ci1: [10.5, 17.1],
      ci2: [22.0, 28.0],
      pValue: 0.0002,
      meanDifference: -11.2,
    });

    expect(chart.svg.includes('Kelas A')).toBe(true);
    expect(chart.svg.includes('Kelas B')).toBe(true);
    expect(chart.svg.includes('n = 5')).toBe(true);
    expect(chart.svg.includes('n = 7')).toBe(true);
    expect(chart.svg.includes('x̄ = 13,80')).toBe(true);
    expect(chart.svg.includes('x̄ = 25,00')).toBe(true);
  });

  it('menampilkan braket signifikansi', () => {
    const chart = buildGroupComparisonSvg({
      group1Data: g1,
      group2Data: g2,
      mean1: 13.8,
      mean2: 25.0,
      ci1: [10.5, 17.1],
      ci2: [22.0, 28.0],
      pValue: 0.0002,
      meanDifference: -11.2,
    });

    expect(chart.svg.includes('*** (p &lt; 0,001)')).toBe(true);
    expect(chart.svg.includes('Δ = -11,20')).toBe(true);
  });

  it('tidak memuat NaN atau undefined', () => {
    const chart = buildGroupComparisonSvg({
      group1Data: g1,
      group2Data: g2,
      mean1: 13.8,
      mean2: 25.0,
      ci1: [10.5, 17.1],
      ci2: [22.0, 28.0],
      pValue: 0.05,
      meanDifference: -11.2,
    });
    expect(/NaN|undefined/.test(chart.svg)).toBe(false);
  });
});
