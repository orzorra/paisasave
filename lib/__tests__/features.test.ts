import { describe, it, expect } from 'vitest';
import { evaluateOverspendWarning } from '@/lib/calculations/overspend';
import {
  allocateGoalsProgress,
  calculateDailySurplusForDate,
  calculateTodayPotentialSaving,
} from '@/lib/calculations/goals';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '@/lib/storage/local';
import type { Goal, GoalContribution, PlanItem, Transaction } from '@/types/models';

const REF_DATE = new Date(2026, 11, 19, 15, 0, 0); // Dec 19, 2026

const SPENDING_ITEMS: PlanItem[] = [
  {
    id: 'pi-food',
    planId: 'plan-2026-12',
    categoryId: 'cat-food',
    type: 'spending',
    amountPaise: 350_000,
    dailyLimitPaise: 100_000, // ₹1,000 / day
  },
  {
    id: 'pi-petrol',
    planId: 'plan-2026-12',
    categoryId: 'cat-petrol',
    type: 'spending',
    amountPaise: 200_000,
    dailyLimitPaise: 50_000, // ₹500 / day
  },
];

describe('overspend warning trigger', () => {
  it('never fires when category has no daily limit or for money in entries', () => {
    const noLimitTx: Transaction = {
      id: 't1',
      type: 'expense',
      amountPaise: 500_000,
      categoryId: 'cat-shopping', // no daily limit in SPENDING_ITEMS
      note: 'Shoes',
      date: REF_DATE.toISOString(),
      createdAt: REF_DATE.toISOString(),
    };

    expect(
      evaluateOverspendWarning({
        transaction: noLimitTx,
        allTransactions: [noLimitTx],
        planItems: SPENDING_ITEMS,
        budgets: [],
        categories: DEFAULT_CATEGORIES,
        settings: DEFAULT_SETTINGS,
        referenceDate: REF_DATE,
      })
    ).toBeNull();

    const incomeTx: Transaction = {
      id: 't-inc',
      type: 'income',
      amountPaise: 500_000,
      categoryId: 'cat-food',
      note: 'Refund',
      date: REF_DATE.toISOString(),
      createdAt: REF_DATE.toISOString(),
    };

    expect(
      evaluateOverspendWarning({
        transaction: incomeTx,
        allTransactions: [incomeTx],
        planItems: SPENDING_ITEMS,
        budgets: [],
        categories: DEFAULT_CATEGORIES,
        settings: DEFAULT_SETTINGS,
        referenceDate: REF_DATE,
      })
    ).toBeNull();
  });

  it('triggers modal on first crossing, and triggers again with wasAlreadyOver on 2nd and 3rd entries', () => {
    // Food daily limit = ₹1,000 (100_000 paise)
    const tx1: Transaction = {
      id: 't1',
      type: 'expense',
      amountPaise: 120_000, // ₹1,200 -> over by ₹200
      categoryId: 'cat-food',
      note: 'Dinner',
      date: REF_DATE.toISOString(),
      createdAt: REF_DATE.toISOString(),
    };

    const first = evaluateOverspendWarning({
      transaction: tx1,
      allTransactions: [tx1],
      planItems: SPENDING_ITEMS,
      budgets: [],
      categories: DEFAULT_CATEGORIES,
      settings: DEFAULT_SETTINGS,
      referenceDate: REF_DATE,
    });

    expect(first?.kind).toBe('modal');
    if (first?.kind === 'modal') {
      expect(first.wasAlreadyOver).toBe(false);
      expect(first.overByPaise).toBe(20_000);
      expect(first.entryAmountPaise).toBe(120_000);
    }

    const tx2: Transaction = {
      id: 't2',
      type: 'expense',
      amountPaise: 30_000, // +₹300 -> total ₹1,500, over by ₹500
      categoryId: 'cat-food',
      note: 'Dessert',
      date: REF_DATE.toISOString(),
      createdAt: REF_DATE.toISOString(),
    };

    const second = evaluateOverspendWarning({
      transaction: tx2,
      allTransactions: [tx1, tx2],
      planItems: SPENDING_ITEMS,
      budgets: [],
      categories: DEFAULT_CATEGORIES,
      settings: DEFAULT_SETTINGS,
      referenceDate: REF_DATE,
    });

    expect(second?.kind).toBe('modal');
    if (second?.kind === 'modal') {
      expect(second.wasAlreadyOver).toBe(true);
      expect(second.overByPaise).toBe(50_000);
      expect(second.entryAmountPaise).toBe(30_000);
    }

    const tx3: Transaction = {
      id: 't3',
      type: 'expense',
      amountPaise: 20_000, // +₹200 -> total ₹1,700, over by ₹700
      categoryId: 'cat-food',
      note: 'Coffee',
      date: REF_DATE.toISOString(),
      createdAt: REF_DATE.toISOString(),
    };

    const third = evaluateOverspendWarning({
      transaction: tx3,
      allTransactions: [tx1, tx2, tx3],
      planItems: SPENDING_ITEMS,
      budgets: [],
      categories: DEFAULT_CATEGORIES,
      settings: DEFAULT_SETTINGS,
      referenceDate: REF_DATE,
    });

    expect(third?.kind).toBe('modal');
    if (third?.kind === 'modal') {
      expect(third.wasAlreadyOver).toBe(true);
      expect(third.overByPaise).toBe(70_000);
      expect(third.entryAmountPaise).toBe(20_000);
    }
  });

  it('triggers on edit only when amount increases, and uses toast in gentle mode', () => {
    const editedSmaller: Transaction = {
      id: 't1',
      type: 'expense',
      amountPaise: 110_000,
      categoryId: 'cat-food',
      note: 'Dinner',
      date: REF_DATE.toISOString(),
      createdAt: REF_DATE.toISOString(),
    };

    // Decreased from 120_000 -> 110_000: should NOT trigger
    expect(
      evaluateOverspendWarning({
        transaction: editedSmaller,
        previousEntryAmountPaise: 120_000,
        allTransactions: [editedSmaller],
        planItems: SPENDING_ITEMS,
        budgets: [],
        categories: DEFAULT_CATEGORIES,
        settings: DEFAULT_SETTINGS,
        referenceDate: REF_DATE,
      })
    ).toBeNull();

    // Gentle mode: always returns toast
    const gentle = evaluateOverspendWarning({
      transaction: editedSmaller,
      allTransactions: [editedSmaller],
      planItems: SPENDING_ITEMS,
      budgets: [],
      categories: DEFAULT_CATEGORIES,
      settings: { ...DEFAULT_SETTINGS, overspendIntensity: 'gentle' },
      referenceDate: REF_DATE,
    });
    expect(gentle?.kind).toBe('toast');
  });
});

describe('savings goals & daily surplus calculations', () => {
  const limits = [
    { categoryId: 'cat-food', dailyLimitPaise: 100_000 }, // ₹1,000
    { categoryId: 'cat-petrol', dailyLimitPaise: 50_000 }, // ₹500
  ];

  it('computes daily surplus and treats overspent days as 0 when toggle is OFF, or subtracts when ON', () => {
    // Dec 17: Food spent ₹1,300 (over ₹300), Petrol spent ₹200 (saved ₹300)
    const txs: Transaction[] = [
      {
        id: 't-food-17',
        type: 'expense',
        amountPaise: 130_000,
        categoryId: 'cat-food',
        note: 'Dinner',
        date: new Date(2026, 11, 17, 19, 0, 0).toISOString(),
        createdAt: new Date(2026, 11, 17, 19, 0, 0).toISOString(),
      },
      {
        id: 't-petrol-17',
        type: 'expense',
        amountPaise: 20_000,
        categoryId: 'cat-petrol',
        note: 'Fuel',
        date: new Date(2026, 11, 17, 10, 0, 0).toISOString(),
        createdAt: new Date(2026, 11, 17, 10, 0, 0).toISOString(),
      },
    ];

    const offRes = calculateDailySurplusForDate('2026-12-17', limits, txs, false);
    expect(offRes.stayedUnderAll).toBe(false);
    expect(offRes.surplusPaise).toBe(30_000); // ₹300 from Petrol, Food overage ignored

    const onRes = calculateDailySurplusForDate('2026-12-17', limits, txs, true);
    expect(onRes.stayedUnderAll).toBe(false);
    expect(onRes.surplusPaise).toBe(0); // +300 - 300 = 0
  });

  it('excludes today from goal total until day ends, and shows today potential saving', () => {
    const goal: Goal = {
      id: 'g1',
      name: 'iPhone 17',
      targetAmountPaise: 8_000_000,
      startDate: '2026-12-18', // yesterday only is completed
      status: 'active',
      iconKey: 'DeviceMobile',
      priority: 1,
      createdAt: REF_DATE.toISOString(),
    };

    const txs: Transaction[] = [
      // Yesterday (Dec 18): spent ₹500 on Food -> saved ₹500 + ₹500 = ₹1,000
      {
        id: 't-yest',
        type: 'expense',
        amountPaise: 50_000,
        categoryId: 'cat-food',
        note: 'Lunch',
        date: new Date(2026, 11, 18, 12, 0, 0).toISOString(),
        createdAt: new Date(2026, 11, 18, 12, 0, 0).toISOString(),
      },
      // Today (Dec 19): spent ₹200 on Food -> potential today = ₹800 + ₹500 = ₹1,300
      {
        id: 't-today',
        type: 'expense',
        amountPaise: 20_000,
        categoryId: 'cat-food',
        note: 'Coffee',
        date: REF_DATE.toISOString(),
        createdAt: REF_DATE.toISOString(),
      },
    ];

    const res = allocateGoalsProgress({
      goals: [goal],
      contributions: [],
      spendingLimits: limits,
      transactions: txs,
      overspendReducesSavings: false,
      referenceDate: REF_DATE,
    });

    expect(res.goalProgressList[0].autoSavedPaise).toBe(100_000); // only Dec 18 (₹1,000)
    expect(res.todayPotentialSavingPaise).toBe(130_000); // Dec 19 live preview (₹1,300)
    expect(res.yesterdayStayedUnderAll).toBe(true);
    expect(res.yesterdaySavedPaise).toBe(100_000);
  });

  it('recalculates when a past entry is edited and marks goal achieved when saved >= target', () => {
    const goal: Goal = {
      id: 'g1',
      name: 'Headphones',
      targetAmountPaise: 250_000, // ₹2,500
      startDate: '2026-12-17', // Dec 17 & Dec 18 = 2 completed days (max ₹1,500/day = ₹3,000)
      status: 'active',
      iconKey: 'Target',
      priority: 1,
      createdAt: REF_DATE.toISOString(),
    };
    const manual: GoalContribution[] = [
      {
        id: 'c1',
        goalId: 'g1',
        date: REF_DATE.toISOString(),
        amountPaise: 50_000, // ₹500 manual
        source: 'manual',
      },
    ];

    // No expenses on Dec 17 & 18 -> ₹3,000 auto + ₹500 manual, capped at target ₹2,500
    const achievedRes = allocateGoalsProgress({
      goals: [goal],
      contributions: manual,
      spendingLimits: limits,
      transactions: [],
      overspendReducesSavings: false,
      referenceDate: REF_DATE,
    });
    expect(achievedRes.goalProgressList[0].isAchieved).toBe(true);
    expect(achievedRes.goalProgressList[0].progressPct).toBe(100);

    // Edit past entry: spent ₹1,500 on Dec 17 -> Dec 17 surplus becomes 0, total = ₹1,500 + ₹500 = ₹2,000
    const editedTxs: Transaction[] = [
      {
        id: 't-17-food',
        type: 'expense',
        amountPaise: 100_000,
        categoryId: 'cat-food',
        note: 'Dinner',
        date: new Date(2026, 11, 17, 19, 0, 0).toISOString(),
        createdAt: new Date(2026, 11, 17, 19, 0, 0).toISOString(),
      },
      {
        id: 't-17-petrol',
        type: 'expense',
        amountPaise: 50_000,
        categoryId: 'cat-petrol',
        note: 'Fuel',
        date: new Date(2026, 11, 17, 10, 0, 0).toISOString(),
        createdAt: new Date(2026, 11, 17, 10, 0, 0).toISOString(),
      },
    ];

    const updatedRes = allocateGoalsProgress({
      goals: [goal],
      contributions: manual,
      spendingLimits: limits,
      transactions: editedTxs,
      overspendReducesSavings: false,
      referenceDate: REF_DATE,
    });
    expect(updatedRes.goalProgressList[0].isAchieved).toBe(false);
    expect(updatedRes.goalProgressList[0].totalSavedPaise).toBe(200_000);
    expect(updatedRes.goalProgressList[0].projectedDaysLeft).toBe(1);
  });

  it('computes today potential saving directly', () => {
    expect(
      calculateTodayPotentialSaving(limits, [], false, REF_DATE)
    ).toBe(150_000);
  });
});
