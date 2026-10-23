import { describe, it, expect } from 'vitest';
import { buildScatterSvg, escapeXml } from '../../src/lib/chart/scatter';
import { simpleLinearRegression } from '../../src/lib/stats/regression';

const X = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const Y = [2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1, 18.0, 20.2];
const model = simpleLinearRegression(X, Y);

describe('escapeXml', () => {
  it('meloloskan karakter khusus', () =>
    expect(escapeXml(`<a href="x">&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;',
    ));
});

describe('buildScatterSvg', () => {
  const c = buildScatterSvg(X, Y, model, { xName: 'Jam belajar', yName: 'Nilai' });
  it('SVG mandiri beraksesibilitas', () => {
    expect(c.svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(c.svg.includes('role="img"')).toBe(true);
    expect(c.svg.includes('<title id="scatter-title">')).toBe(true);
    expect(c.svg.includes('<desc id="scatter-desc">')).toBe(true);
    expect(c.svg.endsWith('</svg>')).toBe(true);
  });
  it('satu titik per data (r=4.5 + area sentuh), satu garis regresi, satu pita', () => {
    expect((c.svg.match(/r="4\.5"/g) ?? []).length).toBe(X.length + 1 /* legenda */);
    expect((c.svg.match(/<g data-index=/g) ?? []).length).toBe(X.length);
    expect((c.svg.match(/<polygon /g) ?? []).length).toBe(1);
  });
  it('spesifikasi marka: garis 2px, ring permukaan 2px, grid solid', () => {
    expect(c.svg.includes('stroke-width="2" stroke-linecap="round"')).toBe(true);
    expect(c.svg.includes('stroke="#FFFFFF" stroke-width="2"')).toBe(true);
    expect(c.svg.includes('stroke-dasharray')).toBe(false);
  });
  it('tidak ada NaN/undefined/Infinity', () => {
    expect(/NaN|undefined|Infinity/.test(c.svg)).toBe(false);
  });
  it('teks sumbu memakai warna teks, bukan warna seri', () => {
    const textFills = [...c.svg.matchAll(/<text[^>]*fill="([^"]+)"/g)].map((m) => m[1]);
    expect(textFills.length > 5).toBe(true);
    expect(textFills.every((f) => f !== '#2563EB')).toBe(true);
  });
  it('tooltip per titik', () =>
    expect(c.svg.includes('Titik 1: Jam belajar = 1; Nilai = 2,1')).toBe(true));
  it('pita dapat dimatikan', () => {
    const nb = buildScatterSvg(X, Y, model, { showBand: false });
    expect(nb.svg.includes('<polygon')).toBe(false);
    expect(nb.svg.includes('Pita CI')).toBe(false);
  });
  it('nama sumbu di-escape (anti injeksi)', () => {
    const e = buildScatterSvg(X, Y, model, { xName: '<script>alert(1)</script>', yName: 'a&b' });
    expect(e.svg.includes('<script>')).toBe(false);
    expect(e.svg.includes('&lt;script&gt;')).toBe(true);
    expect(e.svg.includes('a&amp;b')).toBe(true);
  });
  it('ukuran dan viewBox sesuai opsi', () => {
    const s = buildScatterSvg(X, Y, model, { width: 360, height: 300 });
    expect(s.svg.includes('viewBox="0 0 360 300"')).toBe(true);
    expect(s.width).toBe(360);
  });
  it('deskripsi memuat persamaan dan R²', () => {
    expect(c.description.includes('R² = 0,9993')).toBe(true);
    expect(c.description.includes('ŷ =')).toBe(true);
  });
  it('idPrefix unik', () =>
    expect(buildScatterSvg(X, Y, model, { idPrefix: 'g2' }).svg.includes('id="g2-title"')).toBe(
      true,
    ));
  it('data skala besar tidak runtuh', () => {
    const bx = [1000001, 1000003, 1000004, 1000008, 1000010, 1000013];
    const by = [3.2, 4.1, 4.4, 6.0, 6.9, 8.3];
    const g = buildScatterSvg(bx, by, simpleLinearRegression(bx, by));
    expect(/NaN|undefined|Infinity/.test(g.svg)).toBe(false);
  });
  it('menolak data kosong atau beda panjang', () => {
    let t = 0;
    try {
      buildScatterSvg([], [], model);
    } catch {
      t++;
    }
    try {
      buildScatterSvg([1, 2], [1], model);
    } catch {
      t++;
    }
    expect(t).toBe(2);
  });
});
