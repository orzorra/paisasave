import { describe, it, expect } from 'vitest';
import {
  buildLastMonthCopyItems,
  calculatePercentageSavings,
  calculateSavingsPercent,
  calculateWaterfall,
  getDaysInMonth,
  getMonthKey,
  getPlanDailyLimitsTotalPaise,
  getPreviousMonthKey,
  migrateBudgetsToPlan,
  suggestDailyLimitPaise,
  validatePlanItemAllocation,
} from '@/lib/calculations/plan';
import { DEFAULT_CATEGORIES } from '@/lib/storage/local';
import type { Budget, PlanItem, Transaction } from '@/types/models';

describe('monthly plan waterfall & helpers', () => {
  it('computes waterfall order (savings -> fixed -> spending) and running left-after-this', () => {
    const incomePaise = 5_000_000; // ₹50,000
    const items: PlanItem[] = [
      {
        id: 'i-food',
        planId: 'p1',
        categoryId: 'cat-food',
        type: 'spending',
        amountPaise: 350_000, // ₹3,500
        dailyLimitPaise: 11_300,
      },
      {
        id: 'i-savings',
        planId: 'p1',
        categoryId: 'cat-savings',
        type: 'savings',
        amountPaise: 2_000_000, // ₹20,000
      },
      {
        id: 'i-rent',
        planId: 'p1',
        categoryId: 'cat-rent',
        type: 'fixed',
        amountPaise: 500_000, // ₹5,000
      },
    ];

    const res = calculateWaterfall(incomePaise, items, DEFAULT_CATEGORIES);
    expect(res.orderedRows.map((r) => r.item.id)).toEqual([
      'i-savings',
      'i-rent',
      'i-food',
    ]);
    expect(res.orderedRows[0].leftAfterThisPaise).toBe(3_000_000); // ₹30,000
    expect(res.orderedRows[1].leftAfterThisPaise).toBe(2_500_000); // ₹25,000
    expect(res.orderedRows[2].leftAfterThisPaise).toBe(2_150_000); // ₹21,500
    expect(res.savingsPaise).toBe(2_000_000);
    expect(res.fixedPaise).toBe(500_000);
    expect(res.spendingPaise).toBe(350_000);
    expect(res.totalPlannedPaise).toBe(2_850_000);
    expect(res.unallocatedPaise).toBe(2_150_000);
    expect(res.isOverspent).toBe(false);
  });

  it('calculates percentage savings and reverse percentage accurately', () => {
    expect(calculatePercentageSavings(5_000_000, 40)).toBe(2_000_000);
    expect(calculateSavingsPercent(5_000_000, 2_000_000)).toBe(40);
    expect(calculatePercentageSavings(0, 20)).toBe(0);
  });

  it('suggests daily limit based on days in the target month', () => {
    expect(getDaysInMonth('2026-12')).toBe(31);
    expect(getDaysInMonth('2026-02')).toBe(28);
    expect(suggestDailyLimitPaise(310_000, '2026-12')).toBe(10_000); // ₹3,100 / 31 = ₹100
    expect(suggestDailyLimitPaise(350_000, '2026-12')).toBe(11_290); // ₹3,500 / 31 ≈ ₹112.90
  });

  it('blocks over-allocation with a friendly message', () => {
    const existing: PlanItem[] = [
      {
        id: 'i-1',
        planId: 'p1',
        categoryId: 'cat-savings',
        type: 'savings',
        amountPaise: 4_000_000, // ₹40,000
      },
    ];
    const fail = validatePlanItemAllocation(
      5_000_000,
      existing,
      { amountPaise: 1_500_000 }, // ₹15,000 -> ₹5,000 over
      'INR'
    );
    expect(fail.ok).toBe(false);
    if (!fail.ok) {
      expect(fail.overByPaise).toBe(500_000);
      expect(fail.error).toBe("That's ₹5,000 more than you have left to plan.");
    }

    const ok = validatePlanItemAllocation(
      5_000_000,
      existing,
      { amountPaise: 1_000_000 },
      'INR'
    );
    expect(ok.ok).toBe(true);
  });

  it('supports month rollover and copying last month plan items', () => {
    expect(getMonthKey(new Date(2026, 11, 19))).toBe('2026-12');
    expect(getPreviousMonthKey('2026-01')).toBe('2025-12');
    expect(getPreviousMonthKey('2026-12')).toBe('2026-11');

    const prevItems: PlanItem[] = [
      {
        id: 'old-1',
        planId: 'plan-2026-11',
        categoryId: 'cat-savings',
        type: 'savings',
        amountPaise: 2_000_000,
      },
      {
        id: 'old-2',
        planId: 'plan-2026-11',
        categoryId: 'cat-food',
        type: 'spending',
        amountPaise: 350_000,
        dailyLimitPaise: 11_300,
      },
    ];

    let counter = 0;
    const copied = buildLastMonthCopyItems(
      prevItems,
      'plan-2026-12',
      () => `new-${++counter}`
    );
    expect(copied).toHaveLength(2);
    expect(copied[0].planId).toBe('plan-2026-12');
    expect(copied[0].id).toBe('new-1');
    expect(getPlanDailyLimitsTotalPaise(copied)).toBe(11_300);
  });

  it('migrates standalone budgets into spending plan items without losing data', () => {
    const budgets: Budget[] = [
      {
        id: 'b1',
        categoryId: 'cat-food',
        monthlyLimitPaise: 1_500_000,
        dailyLimitPaise: 50_000,
      },
      {
        id: 'b2',
        categoryId: 'cat-petrol',
        monthlyLimitPaise: 500_000,
        dailyLimitPaise: 16_500,
      },
    ];
    const txs: Transaction[] = [
      {
        id: 't1',
        type: 'income',
        amountPaise: 5_000_000,
        categoryId: 'cat-salary',
        note: 'Salary',
        date: '2026-12-05T10:00:00.000Z',
        createdAt: '2026-12-05T10:00:00.000Z',
      },
    ];

    let seq = 0;
    const migrated = migrateBudgetsToPlan(
      budgets,
      txs,
      '2026-12',
      () => String(++seq)
    );
    expect(migrated.plan.month).toBe('2026-12');
    expect(migrated.plan.incomeSource).toBe('auto');
    expect(migrated.plan.incomeAmountPaise).toBe(5_000_000);
    expect(migrated.items).toHaveLength(2);
    expect(migrated.items[0].type).toBe('spending');
    expect(migrated.items[0].amountPaise).toBe(1_500_000);
    expect(migrated.items[0].dailyLimitPaise).toBe(50_000);
  });
});
