import type { CurrencyCode } from '@/types/models';

export const MAX_AMOUNT_PAISE = 1_000_000_000; // ₹1,00,00,000

const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; locale: string }
> = {
  INR: { symbol: '₹', locale: 'en-IN' },
  USD: { symbol: '$', locale: 'en-US' },
  EUR: { symbol: '€', locale: 'de-DE' },
  GBP: { symbol: '£', locale: 'en-GB' },
};

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_META[currency]?.symbol ?? '₹';
}

export function formatMoney(
  paise: number,
  currency: CurrencyCode = 'INR',
  options?: { showSign?: boolean; forceDecimals?: boolean }
): string {
  const { symbol, locale } = CURRENCY_META[currency] ?? CURRENCY_META.INR;
  const isNegative = paise < 0;
  const absPaise = Math.abs(Math.round(paise));
  const major = absPaise / 100;
  const hasFraction = absPaise % 100 !== 0;

  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: options?.forceDecimals || hasFraction ? 2 : 0,
    maximumFractionDigits: options?.forceDecimals || hasFraction ? 2 : 0,
  }).format(major);

  const sign = isNegative ? '-' : options?.showSign && absPaise > 0 ? '+' : '';
  return `${sign}${symbol}${formatted}`;
}

export function parseAmountToPaise(raw: string): number | null {
  const cleaned = raw.replace(/[,₹$€£\s]/g, '').trim();
  if (!cleaned || !/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) {
    return null;
  }
  const paise = Math.round(num * 100);
  if (paise <= 0 || paise > MAX_AMOUNT_PAISE) {
    return null;
  }
  return paise;
}

export function paiseToInputString(paise: number): string {
  if (paise <= 0) return '0';
  if (paise % 100 === 0) return String(paise / 100);
  return (paise / 100).toFixed(2);
}
