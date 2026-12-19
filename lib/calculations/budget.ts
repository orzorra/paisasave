import type { Budget, Category, Transaction } from '@/types/models';
import {
  formatShortDayLabel,
  isSameLocalDay,
  isSameLocalMonth,
  isWithinLastDays,
} from '@/lib/utils/dates';

export type BudgetStatus = 'calm' | 'warning' | 'over';

export interface BudgetProgress {
  budget: Budget;
  category?: Category;
  spentPaise: number;
  remainingPaise: number;
  overByPaise: number;
  percentage: number;
  status: BudgetStatus;
}

export interface DailyOverview {
  totalDailyLimitPaise: number;
  spentTodayPaise: number;
  earnedTodayPaise: number;
  spentCountToday: number;
  earnedCountToday: number;
  leftTodayPaise: number;
  pctLeft: number;
  monthSoFarPaise: number;
  dailyAvgPaise: number;
}

export interface CategoryInsightRow {
  categoryId: string;
  categoryName: string;
  spentPaise: number;
  sharePct: number;
  sparkline: number[];
}

export interface DailyTrendPoint {
  dateKey: string;
  label: string;
  spentPaise: number;
  isToday: boolean;
  isOverTarget: boolean;
}

export interface InsightsSummary {
  totalSpentPaise: number;
  totalEarnedPaise: number;
  netPaise: number;
  topCategory: CategoryInsightRow | null;
  categoryBreakdown: CategoryInsightRow[];
  dailyTrend: DailyTrendPoint[];
  dailyAvgPaise: number;
}

export function getBudgetStatus(percentage: number): BudgetStatus {
  if (percentage > 100) return 'over';
  if (percentage >= 70) return 'warning';
  return 'calm';
}

export function calculateBudgetProgress(
  budget: Budget,
  transactions: Transaction[],
  categories: Category[],
  referenceDate: Date = new Date()
): BudgetProgress {
  const spentPaise = transactions
    .filter(
      (tx) =>
        tx.type === 'expense' &&
        tx.categoryId === budget.categoryId &&
        isSameLocalMonth(tx.date, referenceDate)
    )
    .reduce((sum, tx) => sum + tx.amountPaise, 0);

  const percentage =
    budget.monthlyLimitPaise > 0
      ? Math.round((spentPaise / budget.monthlyLimitPaise) * 100)
      : 0;

  const remainingPaise = Math.max(0, budget.monthlyLimitPaise - spentPaise);
  const overByPaise = Math.max(0, spentPaise - budget.monthlyLimitPaise);

  return {
    budget,
    category: categories.find((c) => c.id === budget.categoryId),
    spentPaise,
    remainingPaise,
    overByPaise,
    percentage,
    status: getBudgetStatus(percentage),
  };
}

export function calculateDailyOverview(
  budgets: Budget[],
  transactions: Transaction[],
  referenceDate: Date = new Date()
): DailyOverview {
  const totalDailyLimitPaise = budgets.reduce(
    (sum, b) => sum + b.dailyLimitPaise,
    0
  );

  const todayTx = transactions.filter((tx) =>
    isSameLocalDay(tx.date, referenceDate)
  );
  const todayExpenses = todayTx.filter((tx) => tx.type === 'expense');
  const todayIncomes = todayTx.filter((tx) => tx.type === 'income');

  const spentTodayPaise = todayExpenses.reduce(
    (sum, tx) => sum + tx.amountPaise,
    0
  );
  const earnedTodayPaise = todayIncomes.reduce(
    (sum, tx) => sum + tx.amountPaise,
    0
  );

  const leftTodayPaise = Math.max(0, totalDailyLimitPaise - spentTodayPaise);
  const pctLeft =
    totalDailyLimitPaise > 0
      ? Math.max(0, Math.round((leftTodayPaise / totalDailyLimitPaise) * 100))
      : 0;

  const monthSoFarPaise = transactions
    .filter(
      (tx) => tx.type === 'expense' && isSameLocalMonth(tx.date, referenceDate)
    )
    .reduce((sum, tx) => sum + tx.amountPaise, 0);

  const dayOfMonth = Math.max(1, referenceDate.getDate());
  const dailyAvgPaise = Math.round(monthSoFarPaise / dayOfMonth);

  return {
    totalDailyLimitPaise,
    spentTodayPaise,
    earnedTodayPaise,
    spentCountToday: todayExpenses.length,
    earnedCountToday: todayIncomes.length,
    leftTodayPaise,
    pctLeft,
    monthSoFarPaise,
    dailyAvgPaise,
  };
}

export function calculateInsightsSummary(
  transactions: Transaction[],
  categories: Category[],
  budgets: Budget[],
  period: 'week' | 'month',
  referenceDate: Date = new Date()
): InsightsSummary {
  const filtered = transactions.filter((tx) =>
    period === 'week'
      ? isWithinLastDays(tx.date, 7, referenceDate)
      : isSameLocalMonth(tx.date, referenceDate)
  );

  const expenses = filtered.filter((tx) => tx.type === 'expense');
  const incomes = filtered.filter((tx) => tx.type === 'income');

  const totalSpentPaise = expenses.reduce((s, t) => s + t.amountPaise, 0);
  const totalEarnedPaise = incomes.reduce((s, t) => s + t.amountPaise, 0);
  const netPaise = totalEarnedPaise - totalSpentPaise;

  const dailyTargetPaise = budgets.reduce(
    (s, b) => s + b.dailyLimitPaise,
    0
  );

  // Build 7-day trend ending on referenceDate
  const last7Days: Date[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(referenceDate);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    last7Days.push(d);
  }

  const dailyTrend: DailyTrendPoint[] = last7Days.map((d, idx) => {
    const daySpent = transactions
      .filter((tx) => tx.type === 'expense' && isSameLocalDay(tx.date, d))
      .reduce((s, t) => s + t.amountPaise, 0);
    const isToday = idx === 6;
    return {
      dateKey: d.toISOString().slice(0, 10),
      label: isToday ? 'Today' : formatShortDayLabel(d),
      spentPaise: daySpent,
      isToday,
      isOverTarget: dailyTargetPaise > 0 && daySpent > dailyTargetPaise,
    };
  });

  // Group expenses by category
  const byCategory = new Map<string, number>();
  for (const tx of expenses) {
    byCategory.set(
      tx.categoryId,
      (byCategory.get(tx.categoryId) ?? 0) + tx.amountPaise
    );
  }

  const categoryBreakdown: CategoryInsightRow[] = Array.from(
    byCategory.entries()
  )
    .map(([categoryId, spentPaise]) => {
      const cat = categories.find((c) => c.id === categoryId);
      const sharePct =
        totalSpentPaise > 0
          ? Math.round((spentPaise / totalSpentPaise) * 100)
          : 0;

      const sparkline = last7Days.map((d) =>
        transactions
          .filter(
            (tx) =>
              tx.type === 'expense' &&
              tx.categoryId === categoryId &&
              isSameLocalDay(tx.date, d)
          )
          .reduce((s, t) => s + t.amountPaise, 0)
      );

      return {
        categoryId,
        categoryName: cat?.name ?? 'Other',
        spentPaise,
        sharePct,
        sparkline,
      };
    })
    .sort((a, b) => b.spentPaise - a.spentPaise);

  const daysDivisor =
    period === 'week' ? 7 : Math.max(1, referenceDate.getDate());
  const dailyAvgPaise = Math.round(totalSpentPaise / daysDivisor);

  return {
    totalSpentPaise,
    totalEarnedPaise,
    netPaise,
    topCategory: categoryBreakdown[0] ?? null,
    categoryBreakdown,
    dailyTrend,
    dailyAvgPaise,
  };
}
