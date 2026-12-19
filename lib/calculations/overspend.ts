import type {
  Budget,
  Category,
  PlanItem,
  Settings,
  Transaction,
} from '@/types/models';
import { isSameLocalDay } from '@/lib/utils/dates';
import { formatMoney } from '@/lib/utils/money';

export interface OverspendModalPayload {
  kind: 'modal';
  transactionId: string;
  entryAmountPaise: number;
  categoryId: string;
  categoryName: string;
  dailyLimitPaise: number;
  spentTodayPaise: number;
  overByPaise: number;
  wasAlreadyOver: boolean;
}

export interface OverspendToastPayload {
  kind: 'toast';
  message: string;
}

export type OverspendWarningResult =
  | OverspendModalPayload
  | OverspendToastPayload
  | null;

export function getDailyLimitForCategoryPaise(
  categoryId: string,
  planItems: PlanItem[],
  budgets: Budget[]
): number {
  const planMatch = planItems.find(
    (item) =>
      item.type === 'spending' &&
      item.categoryId === categoryId &&
      (item.dailyLimitPaise ?? 0) > 0
  );
  if (planMatch?.dailyLimitPaise) {
    return planMatch.dailyLimitPaise;
  }

  const budgetMatch = budgets.find(
    (b) => b.categoryId === categoryId && b.dailyLimitPaise > 0
  );
  return budgetMatch?.dailyLimitPaise ?? 0;
}

export function evaluateOverspendWarning(params: {
  transaction: Transaction;
  previousEntryAmountPaise?: number;
  allTransactions: Transaction[];
  planItems: PlanItem[];
  budgets: Budget[];
  categories: Category[];
  settings: Settings;
  referenceDate?: Date;
}): OverspendWarningResult {
  const {
    transaction,
    previousEntryAmountPaise,
    allTransactions,
    planItems,
    budgets,
    categories,
    settings,
    referenceDate = new Date(),
  } = params;

  if (!settings.overspendPopupEnabled) return null;
  if (transaction.type !== 'expense') return null;
  if (!isSameLocalDay(transaction.date, referenceDate)) return null;

  // On edit, only trigger if the edit increased the amount
  if (
    previousEntryAmountPaise !== undefined &&
    transaction.amountPaise <= previousEntryAmountPaise
  ) {
    return null;
  }

  const dailyLimitPaise = getDailyLimitForCategoryPaise(
    transaction.categoryId,
    planItems,
    budgets
  );
  if (dailyLimitPaise <= 0) return null;

  const spentTodayPaise = allTransactions
    .filter(
      (tx) =>
        tx.type === 'expense' &&
        tx.categoryId === transaction.categoryId &&
        isSameLocalDay(tx.date, referenceDate)
    )
    .reduce((sum, tx) => sum + tx.amountPaise, 0);

  if (spentTodayPaise <= dailyLimitPaise) return null;

  const previousSpentTodayPaise =
    spentTodayPaise - transaction.amountPaise + (previousEntryAmountPaise ?? 0);
  const wasAlreadyOver = previousSpentTodayPaise > dailyLimitPaise;

  const overByPaise = spentTodayPaise - dailyLimitPaise;
  const categoryName =
    categories.find((c) => c.id === transaction.categoryId)?.name ?? 'Category';

  if (settings.overspendIntensity === 'gentle') {
    return {
      kind: 'toast',
      message: `Still over on ${categoryName}: ${formatMoney(overByPaise, settings.currency)} above limit.`,
    };
  }

  return {
    kind: 'modal',
    transactionId: transaction.id,
    entryAmountPaise: transaction.amountPaise,
    categoryId: transaction.categoryId,
    categoryName,
    dailyLimitPaise,
    spentTodayPaise,
    overByPaise,
    wasAlreadyOver,
  };
}
