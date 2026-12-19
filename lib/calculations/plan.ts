import type {
  Budget,
  Category,
  MonthlyPlan,
  PlanItem,
  PlanItemType,
  Transaction,
} from '@/types/models';
import { formatMoney } from '@/lib/utils/money';
import type { CurrencyCode } from '@/types/models';

export interface WaterfallRow {
  item: PlanItem;
  category?: Category;
  leftAfterThisPaise: number;
}

export interface WaterfallSummary {
  orderedRows: WaterfallRow[];
  savingsRows: WaterfallRow[];
  fixedRows: WaterfallRow[];
  spendingRows: WaterfallRow[];
  savingsPaise: number;
  fixedPaise: number;
  spendingPaise: number;
  totalPlannedPaise: number;
  unallocatedPaise: number;
  isOverspent: boolean;
}

export function getMonthKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getPreviousMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 2, 1);
  return getMonthKey(d);
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate();
}

export function suggestDailyLimitPaise(
  monthlyAmountPaise: number,
  monthKey: string
): number {
  if (monthlyAmountPaise <= 0) return 0;
  const days = getDaysInMonth(monthKey);
  return Math.round(monthlyAmountPaise / days);
}

export function isTransactionInMonth(
  isoDate: string,
  monthKey: string
): boolean {
  const d = new Date(isoDate);
  return getMonthKey(d) === monthKey;
}

export function getAutoIncomeForMonthPaise(
  transactions: Transaction[],
  monthKey: string
): number {
  return transactions
    .filter(
      (tx) => tx.type === 'income' && isTransactionInMonth(tx.date, monthKey)
    )
    .reduce((sum, tx) => sum + tx.amountPaise, 0);
}

export function resolveMonthlyIncomePaise(
  plan: MonthlyPlan | null,
  transactions: Transaction[],
  monthKey: string
): number {
  if (plan && plan.incomeSource === 'manual') {
    return plan.incomeAmountPaise;
  }
  return getAutoIncomeForMonthPaise(transactions, monthKey);
}

const TYPE_ORDER: Record<PlanItemType, number> = {
  savings: 0,
  fixed: 1,
  spending: 2,
};

export function calculateWaterfall(
  incomePaise: number,
  items: PlanItem[],
  categories: Category[]
): WaterfallSummary {
  const sorted = [...items].sort(
    (a, b) => TYPE_ORDER[a.type] - TYPE_ORDER[b.type]
  );

  let running = incomePaise;
  const orderedRows: WaterfallRow[] = sorted.map((item) => {
    running -= item.amountPaise;
    return {
      item,
      category: categories.find((c) => c.id === item.categoryId),
      leftAfterThisPaise: running,
    };
  });

  const savingsRows = orderedRows.filter((r) => r.item.type === 'savings');
  const fixedRows = orderedRows.filter((r) => r.item.type === 'fixed');
  const spendingRows = orderedRows.filter((r) => r.item.type === 'spending');

  const savingsPaise = savingsRows.reduce((s, r) => s + r.item.amountPaise, 0);
  const fixedPaise = fixedRows.reduce((s, r) => s + r.item.amountPaise, 0);
  const spendingPaise = spendingRows.reduce((s, r) => s + r.item.amountPaise, 0);
  const totalPlannedPaise = savingsPaise + fixedPaise + spendingPaise;
  const unallocatedPaise = incomePaise - totalPlannedPaise;

  return {
    orderedRows,
    savingsRows,
    fixedRows,
    spendingRows,
    savingsPaise,
    fixedPaise,
    spendingPaise,
    totalPlannedPaise,
    unallocatedPaise,
    isOverspent: unallocatedPaise < 0,
  };
}

export function validatePlanItemAllocation(
  incomePaise: number,
  existingItems: PlanItem[],
  candidate: { id?: string; amountPaise: number },
  currency: CurrencyCode = 'INR'
):
  | { ok: true; leftAfterThisPaise: number }
  | { ok: false; error: string; overByPaise: number } {
  if (candidate.amountPaise <= 0) {
    return {
      ok: false,
      error: 'Amount must be greater than zero.',
      overByPaise: 0,
    };
  }

  const otherAllocated = existingItems
    .filter((item) => item.id !== candidate.id)
    .reduce((sum, item) => sum + item.amountPaise, 0);

  const leftAfterThisPaise = incomePaise - (otherAllocated + candidate.amountPaise);

  if (leftAfterThisPaise < 0) {
    const overByPaise = Math.abs(leftAfterThisPaise);
    return {
      ok: false,
      error: `That's ${formatMoney(overByPaise, currency)} more than you have left to plan.`,
      overByPaise,
    };
  }

  return { ok: true, leftAfterThisPaise };
}

export function calculatePercentageSavings(
  incomePaise: number,
  percent: number
): number {
  if (incomePaise <= 0 || percent <= 0) return 0;
  return Math.round((incomePaise * percent) / 100);
}

export function calculateSavingsPercent(
  incomePaise: number,
  amountPaise: number
): number {
  if (incomePaise <= 0 || amountPaise <= 0) return 0;
  return Math.round((amountPaise / incomePaise) * 100);
}

export function getPlanDailyLimitsTotalPaise(items: PlanItem[]): number {
  return items
    .filter((item) => item.type === 'spending')
    .reduce((sum, item) => sum + (item.dailyLimitPaise ?? 0), 0);
}

export function buildLastMonthCopyItems(
  lastMonthItems: PlanItem[],
  newPlanId: string,
  newIdFn: () => string
): PlanItem[] {
  return lastMonthItems.map((item) => ({
    ...item,
    id: newIdFn(),
    planId: newPlanId,
  }));
}

export function migrateBudgetsToPlan(
  budgets: Budget[],
  transactions: Transaction[],
  monthKey: string,
  idFn: () => string
): { plan: MonthlyPlan; items: PlanItem[] } {
  const autoIncome = getAutoIncomeForMonthPaise(transactions, monthKey);
  const budgetSum = budgets.reduce((s, b) => s + b.monthlyLimitPaise, 0);
  const useAuto = autoIncome >= budgetSum;

  const plan: MonthlyPlan = {
    id: `plan-${monthKey}`,
    month: monthKey,
    incomeAmountPaise: useAuto ? autoIncome : budgetSum,
    incomeSource: useAuto ? 'auto' : 'manual',
    createdAt: new Date().toISOString(),
  };

  const items: PlanItem[] = budgets.map((b) => ({
    id: `pi-mig-${idFn()}`,
    planId: plan.id,
    categoryId: b.categoryId,
    type: 'spending',
    amountPaise: b.monthlyLimitPaise,
    dailyLimitPaise: b.dailyLimitPaise,
  }));

  return { plan, items };
}
