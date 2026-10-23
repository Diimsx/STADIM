/**
 * Pembantu input berkas CSV dan deteksi angka ambigu. Murni (tanpa DOM).
 */
import { splitFields, type Delimiter } from './parseNumbers';

function unquote(field: string): string {
  const m = /^"(.*)"$/.exec(field);
  return m ? m[1].replace(/""/g, '"') : field;
}

/**
 * Ubah isi berkas CSV menjadi teks dua kolom berpemisah tab (format yang dipahami `parsePairs`).
 *  - Jika berkas memuat tab atau titik koma, itu dipakai sebagai pemisah (koma = desimal gaya Indonesia).
 *  - Selain itu pemisah adalah koma dan titik = desimal.
 * Keterbatasan: sel berkutip yang memuat pemisah di dalamnya tidak didukung.
 */
export function csvToPairText(content: string): string {
  const clean = content.replace(/^﻿/, '');
  const delimiter: Delimiter = /[\t;]/.test(clean) ? 'auto' : ',';
  return clean
    .split(/\r\n|\r|\n/)
    .filter((line) => line.trim() !== '')
    .map((line) => splitFields(line, delimiter).map(unquote).join('\t'))
    .join('\n');
}

const AMBIGUOUS = /^[+-]?[1-9]\d{0,2}[.,]\d{3}$/;

/**
 * Token seperti "1.234" atau "2,500" bisa berarti 1,234 / 2,5 (desimal) atau seribu dua ratus tiga puluh empat /
 * dua ribu lima ratus (ribuan). Parser membacanya sebagai desimal; UI sebaiknya memberi tahu pengguna.
 * Mengembalikan token unik (maksimal `limit`).
 */
export function findAmbiguousTokens(text: string, limit = 5): string[] {
  const found = new Set<string>();
  for (const line of text.split(/\r\n|\r|\n/)) {
    for (const token of splitFields(line)) {
      if (AMBIGUOUS.test(token)) {
        found.add(token);
        if (found.size >= limit) return [...found];
      }
    }
  }
  return [...found];
}
