import type { Category, CurrencyCode, Transaction } from '@/types/models';

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function sanitizeCsvCell(value: string): string {
  const str = String(value ?? '');
  const neutralized = FORMULA_PREFIX.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function buildTransactionsCsv(
  transactions: Transaction[],
  categories: Category[],
  currency: CurrencyCode
): string {
  const header = ['Date', 'Type', 'Category', 'Amount', 'Currency', 'Note'];
  const rows = transactions.map((tx) => {
    const catName =
      categories.find((c) => c.id === tx.categoryId)?.name ?? 'Other';
    const majorAmount = (tx.amountPaise / 100).toFixed(2);
    return [
      sanitizeCsvCell(tx.date),
      sanitizeCsvCell(tx.type),
      sanitizeCsvCell(catName),
      sanitizeCsvCell(majorAmount),
      sanitizeCsvCell(currency),
      sanitizeCsvCell(tx.note || ''),
    ].join(',');
  });
  return [header.map(sanitizeCsvCell).join(','), ...rows].join('\n');
}
