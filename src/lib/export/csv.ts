/** Ekspor tabel ke CSV (RFC 4180) dan TSV (tempel ke Excel/Sheets). Murni; tidak menyentuh DOM. */
import type { ResultTable } from '../tools/regressionTables';
import { rawCell, renderCell } from '../tools/regressionTables';
import type { NumberLocale } from '../format/number';

/** Kutip sel bila memuat koma, kutip ganda, atau baris baru; kutip ganda digandakan. */
export function csvEscape(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(rows: readonly (readonly string[])[]): string {
  return rows.map((r) => r.map(csvEscape).join(',')).join('\r\n') + '\r\n';
}

/** CSV mesin: titik desimal dan presisi penuh, aman dibaca R/Python/pandas. */
export function tableToCsv(table: ResultTable): string {
  return toCsv([table.headers, ...table.rows.map((r) => r.map(rawCell))]);
}

/** Gabungan semua tabel dalam satu CSV, dipisah judul tabel dan baris kosong. */
export function tablesToCsv(tables: readonly ResultTable[]): string {
  return tables
    .map((t) => toCsv([[t.title], t.headers, ...t.rows.map((r) => r.map(rawCell))]))
    .join('\r\n');
}

/** TSV untuk clipboard: angka berformat seperti tampilan (koma desimal bila locale 'id'). */
export function tableToTsv(
  table: ResultTable,
  opts: { decimals?: number; locale?: NumberLocale } = {},
): string {
  const clean = (s: string) => s.replace(/[\t\r\n]+/g, ' ');
  const lines = [
    table.headers.map(clean),
    ...table.rows.map((r) => r.map((c) => clean(renderCell(c, opts)))),
  ];
  return lines.map((l) => l.join('\t')).join('\n');
}
