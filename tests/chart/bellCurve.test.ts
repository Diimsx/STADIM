import { describe, it, expect } from 'vitest';
import { buildBellCurveSvg } from '../../src/lib/chart/bellCurve';

describe('buildBellCurveSvg', () => {
  it('menghasilkan SVG mandiri dan atribut aksesibilitas', () => {
    const chart = buildBellCurveSvg({ z: 1.5, mode: 'left', probability: 0.9332 });
    expect(chart.svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(chart.svg.includes('role="img"')).toBe(true);
    expect(chart.svg.includes('<title id="bell-title">')).toBe(true);
    expect(chart.svg.includes('<desc id="bell-desc">')).toBe(true);
    expect(chart.svg.endsWith('</svg>')).toBe(true);
    expect(chart.width).toBe(640);
    expect(chart.height).toBe(340);
  });

  it('membuat kurva lonceng path dan poligon arsiran untuk mode left', () => {
    const chart = buildBellCurveSvg({ z: 1, mode: 'left' });
    expect(chart.svg.includes('<path d="M')).toBe(true);
    expect(chart.svg.includes('<polygon points=')).toBe(true);
  });

  it('mode two-tail memiliki dua poligon arsiran', () => {
    const chart = buildBellCurveSvg({ z: 1.96, mode: 'two-tail' });
    const matches = chart.svg.match(/<polygon /g);
    expect(matches?.length).toBe(2);
  });

  it('mode center memiliki satu poligon arsiran tengah', () => {
    const chart = buildBellCurveSvg({ z: 1.96, mode: 'center' });
    const matches = chart.svg.match(/<polygon /g);
    expect(matches?.length).toBe(1);
  });

  it('mode between antara z1 dan z2', () => {
    const chart = buildBellCurveSvg({ z1: -1, z2: 1, mode: 'between' });
    const matches = chart.svg.match(/<polygon /g);
    expect(matches?.length).toBe(1);
  });

  it('menampilkan skala nilai riil X jika mean != 0 atau sd != 1', () => {
    const chart = buildBellCurveSvg({ z: 1, mean: 100, sd: 15, showRawScale: true });
    expect(chart.svg.includes('Nilai Riil (X = μ + Z·σ)')).toBe(true);
    // Skala X: 100 - 3*15 = 55, 100 + 3*15 = 145
    expect(chart.svg.includes('100')).toBe(true);
    expect(chart.svg.includes('115')).toBe(true);
  });

  it('menampilkan badge area probabilitas jika diberikan', () => {
    const chart = buildBellCurveSvg({ z: 1, probability: 0.8413, locale: 'id' });
    expect(chart.svg.includes('Area = 84,13% (p = 0,8413)')).toBe(true);
  });

  it('tidak menghasilkan NaN atau undefined', () => {
    const chart = buildBellCurveSvg({ z: 2.5, mean: 50, sd: 5 });
    expect(/NaN|undefined/.test(chart.svg)).toBe(false);
  });
});
