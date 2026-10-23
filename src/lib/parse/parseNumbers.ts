export type Delimiter = 'auto' | '\t' | ',' | ';' | ' ';

export interface ParseIssue {
  row: number;
  text: string;
  reason: 'NOT_A_NUMBER' | 'COLUMN_COUNT';
}

export interface ParsePairsResult {
  header: [string, string] | null;
  x: number[];
  y: number[];
  errors: ParseIssue[];
  ignoredEmpty: number;
}

/**
 * Pecah baris menjadi kolom-kolom berdasarkan pemisah.
 */
export function splitFields(line: string, delimiter: Delimiter = 'auto'): string[] {
  if (line.trim() === '') return [];

  let delim = delimiter;
  if (delim === 'auto') {
    if (line.includes('\t')) delim = '\t';
    else if (line.includes(';')) delim = ';';
    else if (line.includes(',')) delim = ',';
    else delim = ' ';
  }

  if (delim === ' ') {
    return line.trim().split(/\s+/);
  }
  return line.split(delim).map((s) => s.trim());
}

/**
 * Parsing angka tunggal dengan dukungan desimal Indonesia (koma) atau internasional (titik).
 */
export function parseNumber(raw: string): number {
  const text = raw.trim();
  if (text === '') return NaN;

  // Tangani kemungkinan pemisah ribuan dan desimal
  const hasComma = text.includes(',');
  const hasDot = text.includes('.');

  let cleaned = text;
  if (hasComma && hasDot) {
    const lastComma = text.lastIndexOf(',');
    const lastDot = text.lastIndexOf('.');
    if (lastComma > lastDot) {
      // Format 1.234,56 (koma adalah desimal)
      cleaned = text.replace(/\./g, '').replace(',', '.');
    } else {
      // Format 1,234.56 (titik adalah desimal)
      cleaned = text.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Hanya koma: desimal Indonesia
    cleaned = text.replace(',', '.');
  } else if (hasDot) {
    const parts = text.split('.');
    if (parts.length > 2) {
      // Lebih dari satu titik, kemungkinan ribuan: 1.234.567
      cleaned = text.replace(/\./g, '');
    }
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

/**
 * Parsing token angka tunggal yang mengembalikan null jika kosong atau tidak valid.
 */
export function parseNumberToken(text: string): number | null {
  const n = parseNumber(text);
  return Number.isFinite(n) ? n : null;
}

/**
 * Parsing pasangan dua kolom X dan Y dari teks.
 */
export function parsePairs(
  text: string,
  options: { delimiter?: Delimiter } = {},
): ParsePairsResult {
  const lines = text.split(/\r\n|\r|\n/);
  const x: number[] = [];
  const y: number[] = [];
  const errors: ParseIssue[] = [];
  let header: [string, string] | null = null;
  let ignoredEmpty = 0;
  let firstNonEmptyChecked = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const rowNumber = i + 1;

    if (line.trim() === '') {
      ignoredEmpty++;
      continue;
    }

    const fields = splitFields(line, options.delimiter);

    if (!firstNonEmptyChecked) {
      firstNonEmptyChecked = true;
      if (fields.length === 2) {
        const n0 = parseNumber(fields[0]);
        const n1 = parseNumber(fields[1]);
        if (Number.isNaN(n0) && Number.isNaN(n1)) {
          header = [fields[0], fields[1]];
          continue;
        }
      }
    }

    if (fields.length !== 2) {
      errors.push({
        row: rowNumber,
        text: line.trim(),
        reason: 'COLUMN_COUNT',
      });
      continue;
    }

    const nx = parseNumber(fields[0]);
    const ny = parseNumber(fields[1]);
    let hasErr = false;

    if (Number.isNaN(nx)) {
      errors.push({
        row: rowNumber,
        text: fields[0],
        reason: 'NOT_A_NUMBER',
      });
      hasErr = true;
    }
    if (Number.isNaN(ny)) {
      errors.push({
        row: rowNumber,
        text: fields[1],
        reason: 'NOT_A_NUMBER',
      });
      hasErr = true;
    }

    if (!hasErr) {
      x.push(nx);
      y.push(ny);
    }
  }

  return { header, x, y, errors, ignoredEmpty };
}
