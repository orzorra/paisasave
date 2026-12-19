import type {
  Budget,
  Category,
  Goal,
  GoalContribution,
  MonthlyPlan,
  PlanItem,
  Transaction,
} from '@/types/models';
import { DEFAULT_CATEGORIES } from '@/lib/storage/local';
import {
  getMonthKey,
  getPreviousMonthKey,
  suggestDailyLimitPaise,
} from '@/lib/calculations/plan';
import { toLocalDateInputValue } from '@/lib/utils/dates';

function daysAgoAt(
  reference: Date,
  daysAgo: number,
  hours: number,
  minutes: number
): string {
  const d = new Date(reference);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

export function createSampleData(referenceDate: Date = new Date()): {
  categories: Category[];
  budgets: Budget[];
  transactions: Transaction[];
  plans: MonthlyPlan[];
  planItems: PlanItem[];
  goals: Goal[];
  goalContributions: GoalContribution[];
} {
  const categories = [...DEFAULT_CATEGORIES];
  const monthKey = getMonthKey(referenceDate);
  const prevMonthKey = getPreviousMonthKey(monthKey);

  const budgets: Budget[] = [
    {
      id: 'bgt-food',
      categoryId: 'cat-food',
      monthlyLimitPaise: 350_000,
      dailyLimitPaise: suggestDailyLimitPaise(350_000, monthKey),
    },
    {
      id: 'bgt-groceries',
      categoryId: 'cat-groceries',
      monthlyLimitPaise: 600_000,
      dailyLimitPaise: suggestDailyLimitPaise(600_000, monthKey),
    },
    {
      id: 'bgt-petrol',
      categoryId: 'cat-petrol',
      monthlyLimitPaise: 200_000,
      dailyLimitPaise: suggestDailyLimitPaise(200_000, monthKey),
    },
    {
      id: 'bgt-shopping',
      categoryId: 'cat-shopping',
      monthlyLimitPaise: 450_000,
      dailyLimitPaise: suggestDailyLimitPaise(450_000, monthKey),
    },
  ];

  const currentPlan: MonthlyPlan = {
    id: `plan-${monthKey}`,
    month: monthKey,
    incomeAmountPaise: 5_000_000, // ₹50,000
    incomeSource: 'auto',
    createdAt: referenceDate.toISOString(),
  };

  const prevPlan: MonthlyPlan = {
    id: `plan-${prevMonthKey}`,
    month: prevMonthKey,
    incomeAmountPaise: 5_000_000,
    incomeSource: 'manual',
    createdAt: referenceDate.toISOString(),
  };

  const planItems: PlanItem[] = [
    {
      id: 'pi-savings',
      planId: currentPlan.id,
      categoryId: 'cat-savings',
      type: 'savings',
      amountPaise: 2_000_000, // ₹20,000
    },
    {
      id: 'pi-rent',
      planId: currentPlan.id,
      categoryId: 'cat-rent',
      type: 'fixed',
      amountPaise: 500_000, // ₹5,000
    },
    {
      id: 'pi-bills',
      planId: currentPlan.id,
      categoryId: 'cat-bills',
      type: 'fixed',
      amountPaise: 300_000, // ₹3,000
    },
    {
      id: 'pi-food',
      planId: currentPlan.id,
      categoryId: 'cat-food',
      type: 'spending',
      amountPaise: 350_000, // ₹3,500
      dailyLimitPaise: suggestDailyLimitPaise(350_000, monthKey),
    },
    {
      id: 'pi-petrol',
      planId: currentPlan.id,
      categoryId: 'cat-petrol',
      type: 'spending',
      amountPaise: 200_000, // ₹2,000
      dailyLimitPaise: suggestDailyLimitPaise(200_000, monthKey),
    },
    {
      id: 'pi-groceries',
      planId: currentPlan.id,
      categoryId: 'cat-groceries',
      type: 'spending',
      amountPaise: 600_000, // ₹6,000
      dailyLimitPaise: suggestDailyLimitPaise(600_000, monthKey),
    },
    {
      id: 'pi-shopping',
      planId: currentPlan.id,
      categoryId: 'cat-shopping',
      type: 'spending',
      amountPaise: 450_000, // ₹4,500
      dailyLimitPaise: suggestDailyLimitPaise(450_000, monthKey),
    },
    // Previous month's items for copy-last-month demo
    {
      id: 'pi-prev-savings',
      planId: prevPlan.id,
      categoryId: 'cat-savings',
      type: 'savings',
      amountPaise: 2_000_000,
    },
    {
      id: 'pi-prev-rent',
      planId: prevPlan.id,
      categoryId: 'cat-rent',
      type: 'fixed',
      amountPaise: 500_000,
    },
    {
      id: 'pi-prev-food',
      planId: prevPlan.id,
      categoryId: 'cat-food',
      type: 'spending',
      amountPaise: 350_000,
      dailyLimitPaise: suggestDailyLimitPaise(350_000, prevMonthKey),
    },
  ];

  const transactions: Transaction[] = [
    // Today's entries
    {
      id: 'tx-1',
      type: 'income',
      amountPaise: 420_000, // ₹4,200
      categoryId: 'cat-salary',
      note: 'Design advisory retainer',
      date: daysAgoAt(referenceDate, 0, 14, 10),
      createdAt: daysAgoAt(referenceDate, 0, 14, 10),
    },
    {
      id: 'tx-2',
      type: 'expense',
      amountPaise: 50_000, // ₹500
      categoryId: 'cat-petrol',
      note: 'IndianOil highway refill',
      date: daysAgoAt(referenceDate, 0, 13, 5),
      createdAt: daysAgoAt(referenceDate, 0, 13, 5),
    },
    {
      id: 'tx-3',
      type: 'expense',
      amountPaise: 44_000, // ₹440
      categoryId: 'cat-groceries',
      note: 'Fresh vegetables & milk',
      date: daysAgoAt(referenceDate, 0, 11, 40),
      createdAt: daysAgoAt(referenceDate, 0, 11, 40),
    },
    {
      id: 'tx-4',
      type: 'expense',
      amountPaise: 21_000, // ₹210
      categoryId: 'cat-food',
      note: 'Filter coffee & masala dosa',
      date: daysAgoAt(referenceDate, 0, 9, 15),
      createdAt: daysAgoAt(referenceDate, 0, 9, 15),
    },
    // Earlier this month (total salary = ₹50,000 = ₹4,200 + ₹45,800)
    {
      id: 'tx-5',
      type: 'expense',
      amountPaise: 155_000,
      categoryId: 'cat-food',
      note: 'Team lunch at MTR',
      date: daysAgoAt(referenceDate, 1, 13, 30),
      createdAt: daysAgoAt(referenceDate, 1, 13, 30),
    },
    {
      id: 'tx-6',
      type: 'expense',
      amountPaise: 135_000,
      categoryId: 'cat-groceries',
      note: 'Weekly pantry staples',
      date: daysAgoAt(referenceDate, 2, 18, 20),
      createdAt: daysAgoAt(referenceDate, 2, 18, 20),
    },
    {
      id: 'tx-7',
      type: 'expense',
      amountPaise: 284_000,
      categoryId: 'cat-shopping',
      note: 'Winter jacket & running socks',
      date: daysAgoAt(referenceDate, 3, 19, 10),
      createdAt: daysAgoAt(referenceDate, 3, 19, 10),
    },
    {
      id: 'tx-8',
      type: 'expense',
      amountPaise: 90_000,
      categoryId: 'cat-petrol',
      note: 'City commute fuel',
      date: daysAgoAt(referenceDate, 4, 10, 0),
      createdAt: daysAgoAt(referenceDate, 4, 10, 0),
    },
    {
      id: 'tx-9',
      type: 'expense',
      amountPaise: 170_000,
      categoryId: 'cat-bills',
      note: 'Fiber broadband & mobile',
      date: daysAgoAt(referenceDate, 5, 11, 0),
      createdAt: daysAgoAt(referenceDate, 5, 11, 0),
    },
    {
      id: 'tx-10',
      type: 'expense',
      amountPaise: 120_000,
      categoryId: 'cat-food',
      note: 'Sunday family brunch',
      date: daysAgoAt(referenceDate, 6, 12, 15),
      createdAt: daysAgoAt(referenceDate, 6, 12, 15),
    },
    {
      id: 'tx-11',
      type: 'expense',
      amountPaise: 500_000,
      categoryId: 'cat-rent',
      note: 'December house rent',
      date: daysAgoAt(referenceDate, 8, 10, 0),
      createdAt: daysAgoAt(referenceDate, 8, 10, 0),
    },
    {
      id: 'tx-12',
      type: 'expense',
      amountPaise: 301_000,
      categoryId: 'cat-groceries',
      note: 'Organic market haul',
      date: daysAgoAt(referenceDate, 9, 17, 45),
      createdAt: daysAgoAt(referenceDate, 9, 17, 45),
    },
    {
      id: 'tx-13',
      type: 'expense',
      amountPaise: 258_000,
      categoryId: 'cat-shopping',
      note: 'Desk lamp & notebooks',
      date: daysAgoAt(referenceDate, 11, 16, 20),
      createdAt: daysAgoAt(referenceDate, 11, 16, 20),
    },
    {
      id: 'tx-17',
      type: 'income',
      amountPaise: 4_580_000, // ₹45,800 -> total month income ₹50,000
      categoryId: 'cat-salary',
      note: 'Monthly salary credit',
      date: daysAgoAt(referenceDate, 14, 9, 30),
      createdAt: daysAgoAt(referenceDate, 14, 9, 30),
    },
  ];

  const goalStart = new Date(referenceDate);
  goalStart.setDate(goalStart.getDate() - 10);

  const goals: Goal[] = [
    {
      id: 'goal-iphone',
      name: 'iPhone 17',
      targetAmountPaise: 8_000_000, // ₹80,000
      startDate: toLocalDateInputValue(goalStart),
      status: 'active',
      iconKey: 'DeviceMobile',
      priority: 1,
      createdAt: goalStart.toISOString(),
    },
  ];

  const goalContributions: GoalContribution[] = [
    {
      id: 'gc-1',
      goalId: 'goal-iphone',
      date: daysAgoAt(referenceDate, 5, 10, 0),
      amountPaise: 1_500_000, // ₹15,000 initial manual boost
      source: 'manual',
    },
  ];

  return {
    categories,
    budgets,
    transactions,
    plans: [currentPlan, prevPlan],
    planItems,
    goals,
    goalContributions,
  };
}
