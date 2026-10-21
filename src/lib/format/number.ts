export type NumberLocale = 'id' | 'en';

export interface FormatNumberOptions {
  decimals?: number;
  locale?: NumberLocale;
}

export function formatNumber(value: number, options: FormatNumberOptions = {}): string {
  const { decimals = 4, locale = 'id' } = options;
  if (!Number.isFinite(value)) return String(value);

  const fixed = value.toFixed(decimals);
  if (locale === 'id') {
    return fixed.replace('.', ',');
  }
  return fixed;
}

export function formatP(p: number, options: FormatNumberOptions = {}): string {
  const { decimals = 4, locale = 'id' } = options;
  if (!Number.isFinite(p)) return String(p);

  const threshold = Math.pow(10, -decimals);
  if (p < threshold) {
    return `< ${formatNumber(threshold, { decimals, locale })}`;
  }
  return formatNumber(p, { decimals, locale });
}
