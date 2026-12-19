import type {
  Budget,
  Goal,
  GoalContribution,
  PlanItem,
  Transaction,
} from '@/types/models';
import { toLocalDateInputValue } from '@/lib/utils/dates';

export interface DailyCategoryLimit {
  categoryId: string;
  dailyLimitPaise: number;
}

export interface GoalProgress {
  goal: Goal;
  autoSavedPaise: number;
  manualSavedPaise: number;
  totalSavedPaise: number;
  remainingPaise: number;
  progressPct: number;
  isAchieved: boolean;
  avgDailySavingPaise: number;
  projectedDaysLeft: number | null;
  projectedDateISO: string | null;
}

export interface GoalsAllocationResult {
  goalProgressList: GoalProgress[];
  todayPotentialSavingPaise: number;
  yesterdaySavedPaise: number;
  yesterdayStayedUnderAll: boolean;
}

export function getEffectiveSpendingLimits(
  planItems: PlanItem[],
  budgets: Budget[]
): DailyCategoryLimit[] {
  const fromPlan = planItems
    .filter(
      (item) => item.type === 'spending' && (item.dailyLimitPaise ?? 0) > 0
    )
    .map((item) => ({
      categoryId: item.categoryId,
      dailyLimitPaise: item.dailyLimitPaise ?? 0,
    }));

  if (fromPlan.length > 0) return fromPlan;

  return budgets
    .filter((b) => b.dailyLimitPaise > 0)
    .map((b) => ({
      categoryId: b.categoryId,
      dailyLimitPaise: b.dailyLimitPaise,
    }));
}

function parseDateKeyLocal(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

function getCompletedDateKeysBetween(
  startDateKey: string,
  todayKey: string
): string[] {
  const start = parseDateKeyLocal(startDateKey);
  const today = parseDateKeyLocal(todayKey);
  const keys: string[] = [];

  const cursor = new Date(start);
  while (cursor < today) {
    keys.push(toLocalDateInputValue(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return keys;
}

export function calculateDailySurplusForDate(
  dateKey: string,
  spendingLimits: DailyCategoryLimit[],
  transactions: Transaction[],
  overspendReducesSavings: boolean
): { surplusPaise: number; stayedUnderAll: boolean } {
  if (spendingLimits.length === 0) {
    return { surplusPaise: 0, stayedUnderAll: false };
  }

  let daySum = 0;
  let stayedUnderAll = true;

  for (const limit of spendingLimits) {
    const spent = transactions
      .filter(
        (tx) =>
          tx.type === 'expense' &&
          tx.categoryId === limit.categoryId &&
          toLocalDateInputValue(new Date(tx.date)) === dateKey
      )
      .reduce((sum, tx) => sum + tx.amountPaise, 0);

    const diff = limit.dailyLimitPaise - spent;
    if (diff < 0) {
      stayedUnderAll = false;
      if (overspendReducesSavings) {
        daySum += diff;
      }
    } else {
      daySum += diff;
    }
  }

  return {
    surplusPaise: overspendReducesSavings ? daySum : Math.max(0, daySum),
    stayedUnderAll,
  };
}

export function calculateTodayPotentialSaving(
  spendingLimits: DailyCategoryLimit[],
  transactions: Transaction[],
  overspendReducesSavings: boolean,
  referenceDate: Date = new Date()
): number {
  const todayKey = toLocalDateInputValue(referenceDate);
  const { surplusPaise } = calculateDailySurplusForDate(
    todayKey,
    spendingLimits,
    transactions,
    overspendReducesSavings
  );
  return Math.max(0, surplusPaise);
}

export function calculateRequiredDailySaving(
  remainingPaise: number,
  targetDateKey?: string,
  referenceDate: Date = new Date()
): number | null {
  if (!targetDateKey || remainingPaise <= 0) return null;
  const target = parseDateKeyLocal(targetDateKey);
  const today = parseDateKeyLocal(toLocalDateInputValue(referenceDate));
  const diffDays = Math.max(
    1,
    Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  );
  return Math.ceil(remainingPaise / diffDays);
}

export function allocateGoalsProgress(params: {
  goals: Goal[];
  contributions: GoalContribution[];
  spendingLimits: DailyCategoryLimit[];
  transactions: Transaction[];
  overspendReducesSavings: boolean;
  referenceDate?: Date;
}): GoalsAllocationResult {
  const {
    goals,
    contributions,
    spendingLimits,
    transactions,
    overspendReducesSavings,
    referenceDate = new Date(),
  } = params;

  const todayKey = toLocalDateInputValue(referenceDate);
  const yesterday = new Date(referenceDate);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = toLocalDateInputValue(yesterday);

  const todayPotentialSavingPaise = calculateTodayPotentialSaving(
    spendingLimits,
    transactions,
    overspendReducesSavings,
    referenceDate
  );

  const yesterdayCheck = calculateDailySurplusForDate(
    yesterdayKey,
    spendingLimits,
    transactions,
    overspendReducesSavings
  );

  const sortedGoals = [...goals].sort((a, b) => a.priority - b.priority);
  const activeGoals = sortedGoals.filter((g) => g.status !== 'paused');

  // Compute completed days since earliest active goal's startDate
  let earliestStart = todayKey;
  for (const g of activeGoals) {
    if (g.startDate < earliestStart) earliestStart = g.startDate;
  }

  const completedKeys = getCompletedDateKeysBetween(earliestStart, todayKey);
  let totalAutoSurplusPaise = 0;

  const dailySurpluses: { dateKey: string; surplusPaise: number }[] = [];
  for (const key of completedKeys) {
    const { surplusPaise } = calculateDailySurplusForDate(
      key,
      spendingLimits,
      transactions,
      overspendReducesSavings
    );
    dailySurpluses.push({ dateKey: key, surplusPaise });
    totalAutoSurplusPaise += surplusPaise;
  }
  totalAutoSurplusPaise = Math.max(0, totalAutoSurplusPaise);

  // Average daily saving over last 14 completed days
  const last14 = dailySurpluses.slice(-14);
  const avgDailySavingPaise =
    last14.length > 0
      ? Math.max(
          0,
          Math.round(
            last14.reduce((s, d) => s + d.surplusPaise, 0) / last14.length
          )
        )
      : 0;

  // Allocate auto surplus to top-priority active goals first
  let remainingSurplus = totalAutoSurplusPaise;
  const goalProgressList: GoalProgress[] = sortedGoals.map((goal) => {
    const manualSavedPaise = contributions
      .filter((c) => c.goalId === goal.id && c.source === 'manual')
      .reduce((sum, c) => sum + c.amountPaise, 0);

    let autoSavedPaise = 0;
    if (goal.status !== 'paused' && remainingSurplus > 0) {
      const needed = Math.max(0, goal.targetAmountPaise - manualSavedPaise);
      const allocated = Math.min(needed, remainingSurplus);
      autoSavedPaise = allocated;
      remainingSurplus -= allocated;
    }

    const totalSavedPaise = autoSavedPaise + manualSavedPaise;
    const remainingPaise = Math.max(0, goal.targetAmountPaise - totalSavedPaise);
    const isAchieved =
      goal.targetAmountPaise > 0 && totalSavedPaise >= goal.targetAmountPaise;
    const progressPct =
      goal.targetAmountPaise > 0
        ? Math.min(100, Math.round((totalSavedPaise / goal.targetAmountPaise) * 100))
        : 0;

    let projectedDaysLeft: number | null = null;
    let projectedDateISO: string | null = null;
    if (!isAchieved && avgDailySavingPaise > 0 && last14.length >= 2) {
      projectedDaysLeft = Math.ceil(remainingPaise / avgDailySavingPaise);
      const proj = new Date(referenceDate);
      proj.setDate(proj.getDate() + projectedDaysLeft);
      projectedDateISO = proj.toISOString();
    }

    return {
      goal,
      autoSavedPaise,
      manualSavedPaise,
      totalSavedPaise,
      remainingPaise,
      progressPct,
      isAchieved,
      avgDailySavingPaise,
      projectedDaysLeft,
      projectedDateISO,
    };
  });

  return {
    goalProgressList,
    todayPotentialSavingPaise,
    yesterdaySavedPaise: Math.max(0, yesterdayCheck.surplusPaise),
    yesterdayStayedUnderAll:
      yesterdayCheck.stayedUnderAll && yesterdayCheck.surplusPaise > 0,
  };
}
