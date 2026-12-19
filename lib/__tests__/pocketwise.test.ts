import { describe, it, expect } from 'vitest';
import { formatMoney, parseAmountToPaise } from '@/lib/utils/money';
import { parseQuickAdd } from '@/lib/parsers/quickAdd';
import {
  calculateBudgetProgress,
  calculateDailyOverview,
  calculateInsightsSummary,
  getBudgetStatus,
} from '@/lib/calculations/budget';
import { DEFAULT_CATEGORIES } from '@/lib/storage/local';
import type { Budget, Transaction } from '@/types/models';

const REF_DATE = new Date('2026-12-19T14:30:00.000Z');

describe('money formatting and parsing', () => {
  it('formats INR using en-IN grouping without decimals for whole rupees', () => {
    expect(formatMoney(135_000, 'INR')).toBe('₹1,350');
    expect(formatMoney(1_081_000, 'INR')).toBe('₹10,810');
    expect(formatMoney(10_000_000, 'INR')).toBe('₹1,00,000');
  });

  it('formats fractional paise with two decimals and supports signs', () => {
    expect(formatMoney(15_050, 'INR')).toBe('₹150.50');
    expect(formatMoney(420_000, 'INR', { showSign: true })).toBe('+₹4,200');
    expect(formatMoney(-21_000, 'INR')).toBe('-₹210');
  });

  it('formats USD, EUR, GBP currencies', () => {
    expect(formatMoney(250_000, 'USD')).toBe('$2,500');
    expect(formatMoney(250_000, 'GBP')).toBe('£2,500');
  });

  it('parses valid rupee amounts to integer paise and rejects invalid ones', () => {
    expect(parseAmountToPaise('500')).toBe(50_000);
    expect(parseAmountToPaise('125.50')).toBe(12_550);
    expect(parseAmountToPaise('0')).toBeNull();
    expect(parseAmountToPaise('-100')).toBeNull();
    expect(parseAmountToPaise('abc')).toBeNull();
  });
});

describe('quick-add parser', () => {
  it('parses standard "category amount" input', () => {
    const res = parseQuickAdd('petrol 500', DEFAULT_CATEGORIES);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.categoryId).toBe('cat-petrol');
      expect(res.data.amountPaise).toBe(50_000);
      expect(res.data.type).toBe('expense');
    }
  });

  it('parses aliases and amount-first inputs', () => {
    const coffee = parseQuickAdd('filter coffee 180', DEFAULT_CATEGORIES);
    expect(coffee.ok).toBe(true);
    if (coffee.ok) {
      expect(coffee.data.categoryId).toBe('cat-food');
      expect(coffee.data.amountPaise).toBe(18_000);
    }

    const amountFirst = parseQuickAdd('440 groceries', DEFAULT_CATEGORIES);
    expect(amountFirst.ok).toBe(true);
    if (amountFirst.ok) {
      expect(amountFirst.data.categoryId).toBe('cat-groceries');
      expect(amountFirst.data.amountPaise).toBe(44_000);
    }
  });

  it('treats salary or +amount as income', () => {
    const res = parseQuickAdd('salary 4200', DEFAULT_CATEGORIES);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.categoryId).toBe('cat-salary');
      expect(res.data.type).toBe('income');
    }
  });

  it('returns friendly errors for invalid inputs', () => {
    expect(parseQuickAdd('', DEFAULT_CATEGORIES).ok).toBe(false);
    expect(parseQuickAdd('petrol', DEFAULT_CATEGORIES).ok).toBe(false);
    expect(parseQuickAdd('petrol 0', DEFAULT_CATEGORIES).ok).toBe(false);
    expect(parseQuickAdd('500', DEFAULT_CATEGORIES).ok).toBe(false);
  });
});

describe('budget and daily-left calculations', () => {
  const budgets: Budget[] = [
    {
      id: 'b1',
      categoryId: 'cat-food',
      monthlyLimitPaise: 1_500_000,
      dailyLimitPaise: 150_000,
    },
    {
      id: 'b2',
      categoryId: 'cat-shopping',
      monthlyLimitPaise: 500_000,
      dailyLimitPaise: 100_000,
    },
  ];

  const transactions: Transaction[] = [
    {
      id: 't1',
      type: 'expense',
      amountPaise: 50_000,
      categoryId: 'cat-food',
      note: 'Lunch',
      date: '2026-12-19T12:00:00.000Z',
      createdAt: '2026-12-19T12:00:00.000Z',
    },
    {
      id: 't2',
      type: 'expense',
      amountPaise: 65_000,
      categoryId: 'cat-shopping',
      note: 'Jacket',
      date: '2026-12-19T13:00:00.000Z',
      createdAt: '2026-12-19T13:00:00.000Z',
    },
    {
      id: 't3',
      type: 'expense',
      amountPaise: 477_000,
      categoryId: 'cat-shopping',
      note: 'Shoes earlier this month',
      date: '2026-12-10T10:00:00.000Z',
      createdAt: '2026-12-10T10:00:00.000Z',
    },
    {
      id: 't4',
      type: 'income',
      amountPaise: 420_000,
      categoryId: 'cat-salary',
      note: 'Retainer',
      date: '2026-12-19T14:00:00.000Z',
      createdAt: '2026-12-19T14:00:00.000Z',
    },
  ];

  it('determines budget status thresholds: <70% calm, 70-100% warning, >100% over', () => {
    expect(getBudgetStatus(69)).toBe('calm');
    expect(getBudgetStatus(70)).toBe('warning');
    expect(getBudgetStatus(100)).toBe('warning');
    expect(getBudgetStatus(101)).toBe('over');
  });

  it('calculates monthly budget progress accurately', () => {
    const foodProgress = calculateBudgetProgress(
      budgets[0],
      transactions,
      DEFAULT_CATEGORIES,
      REF_DATE
    );
    expect(foodProgress.spentPaise).toBe(50_000);
    expect(foodProgress.percentage).toBe(3);
    expect(foodProgress.status).toBe('calm');

    const shopProgress = calculateBudgetProgress(
      budgets[1],
      transactions,
      DEFAULT_CATEGORIES,
      REF_DATE
    );
    expect(shopProgress.spentPaise).toBe(542_000);
    expect(shopProgress.percentage).toBe(108);
    expect(shopProgress.status).toBe('over');
    expect(shopProgress.overByPaise).toBe(42_000);
  });

  it('calculates daily overview (left to spend today, spent, earned, month so far)', () => {
    const overview = calculateDailyOverview(budgets, transactions, REF_DATE);
    expect(overview.totalDailyLimitPaise).toBe(250_000);
    expect(overview.spentTodayPaise).toBe(115_000);
    expect(overview.leftTodayPaise).toBe(135_000);
    expect(overview.pctLeft).toBe(54);
    expect(overview.earnedTodayPaise).toBe(420_000);
    expect(overview.spentCountToday).toBe(2);
    expect(overview.earnedCountToday).toBe(1);
    expect(overview.monthSoFarPaise).toBe(592_000);
  });

  it('calculates insights summary with top category and breakdown', () => {
    const summary = calculateInsightsSummary(
      transactions,
      DEFAULT_CATEGORIES,
      budgets,
      'month',
      REF_DATE
    );
    expect(summary.totalSpentPaise).toBe(592_000);
    expect(summary.totalEarnedPaise).toBe(420_000);
    expect(summary.netPaise).toBe(-172_000);
    expect(summary.topCategory?.categoryName).toBe('Shopping');
    expect(summary.dailyTrend).toHaveLength(7);
  });
});
