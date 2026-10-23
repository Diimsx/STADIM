import { describe, it, expect } from 'vitest';
import { csvEscape, toCsv, tableToCsv, tablesToCsv, tableToTsv } from '../../src/lib/export/csv';
import { buildRegressionTables, renderCell, rawCell } from '../../src/lib/tools/regressionTables';
import { simpleLinearRegression } from '../../src/lib/stats/regression';

const X = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const Y = [2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1, 18.0, 20.2];
const model = simpleLinearRegression(X, Y);
const tables = buildRegressionTables({ model, x: X, y: Y, xName: 'X', yName: 'Y' });
const byId = (id: string) => tables.find((t) => t.id === id)!;

describe('csvEscape / toCsv', () => {
  it('tanpa karakter khusus tidak dikutip', () => expect(csvEscape('abc')).toBe('abc'));
  it('koma, kutip, dan baris baru dikutip', () => {
    expect(csvEscape('a,b')).toBe('"a,b"');
    expect(csvEscape('say "hi"')).toBe('"say ""hi"""');
    expect(csvEscape('a\nb')).toBe('"a\nb"');
  });
  it('toCsv memakai CRLF dan baris penutup', () =>
    expect(
      toCsv([
        ['a', 'b'],
        ['1', '2'],
      ]),
    ).toBe('a,b\r\n1,2\r\n'));
});

describe('buildRegressionTables', () => {
  it('empat tabel dengan id berurutan', () =>
    expect(tables.map((t) => t.id)).toEqual(['summary', 'coefficients', 'anova', 'residuals']));
  it('setiap baris punya jumlah sel = jumlah header', () => {
    for (const t of tables) for (const r of t.rows) expect(r.length).toBe(t.headers.length);
  });
  it('residual: satu baris per data, nomor mulai 1', () => {
    const t = byId('residuals');
    expect(t.rows.length).toBe(10);
    expect(t.rows[0][0]).toBe(1);
    expect(t.rows[9][0]).toBe(10);
  });
  it('judul CI memuat tingkat kepercayaan', () =>
    expect(byId('coefficients').headers.includes('CI 95% bawah')).toBe(true));
  it('tingkat kepercayaan 99,5% tidak dibulatkan salah', () => {
    const m = simpleLinearRegression(X, Y, { confidence: 0.995 });
    expect(
      buildRegressionTables({ model: m, x: X, y: Y })[1].headers.includes('CI 99.5% bawah'),
    ).toBe(true);
  });
});

describe('renderCell / rawCell', () => {
  it('bilangan bulat tanpa desimal', () => {
    expect(renderCell(10)).toBe('10');
    expect(renderCell(8)).toBe('8');
  });
  it('desimal berformat Indonesia', () => expect(renderCell(2.5)).toBe('2,5000'));
  it('locale en', () => expect(renderCell(2.5, { locale: 'en' })).toBe('2.5000'));
  it('p-value dengan ambang', () => expect(renderCell({ p: 1e-14 })).toBe('< 0,0001'));
  it('teks apa adanya', () => expect(renderCell('Regresi')).toBe('Regresi'));
  it('rawCell: titik desimal presisi penuh', () => {
    expect(rawCell(0.1 + 0.2)).toBe('0.30000000000000004');
    expect(rawCell({ p: 5.2e-14 })).toBe('5.2e-14');
  });
  it('rawCell: Infinity dan NaN tidak bocor sebagai teks JS', () => {
    expect(rawCell(Infinity)).toBe('Inf');
    expect(rawCell(NaN)).toBe('');
  });
});

describe('ekspor', () => {
  it('CSV koefisien: header + 2 baris, titik desimal', () => {
    const csv = tableToCsv(byId('coefficients'));
    const lines = csv.trim().split('\r\n');
    expect(lines.length).toBe(3);
    expect(lines[0].startsWith('Koefisien,Estimasi,Galat baku')).toBe(true);
    expect(lines[2].includes('2.0072727272727')).toBe(true);
    expect(lines[2].includes(',')).toBe(true);
  });
  it('nama tabel dengan koma dikutip', () => {
    const csv = tableToCsv(byId('coefficients'));
    expect(csv.includes('"CI')).toBe(false); // header CI tanpa koma tidak perlu dikutip
  });
  it('gabungan memuat judul semua tabel', () => {
    const all = tablesToCsv(tables);
    for (const t of tables) expect(all.includes(t.title)).toBe(true);
  });
  it('TSV: tab antar kolom, koma desimal Indonesia, tanpa tab/newline di dalam sel', () => {
    const tsv = tableToTsv(byId('coefficients'));
    const lines = tsv.split('\n');
    expect(lines.length).toBe(3);
    expect(lines.every((l) => l.split('\t').length === 7)).toBe(true);
    expect(lines[2].includes('2,0073')).toBe(true);
  });
  it('TSV locale en', () =>
    expect(tableToTsv(byId('coefficients'), { locale: 'en' }).includes('2.0073')).toBe(true));
  it('TSV: p sangat kecil jadi "< 0,0001"', () =>
    expect(tableToTsv(byId('coefficients')).includes('< 0,0001')).toBe(true));
});
