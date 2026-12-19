import type {
  Budget,
  Category,
  Goal,
  GoalContribution,
  MonthlyPlan,
  PlanItem,
  Settings,
  Transaction,
} from '@/types/models';
import type { StorageAdapter, StorageSnapshot } from './types';
import { getMonthKey, migrateBudgetsToPlan } from '@/lib/calculations/plan';

const STORAGE_KEY = 'pocketwise_data';
const BACKUP_MIGRATED_KEY = 'pocketwise_cloud_migrated';
const SCHEMA_VERSION = 3;

export function getLocalSnapshotForMigration(): StorageSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const snap = migrateSnapshot(JSON.parse(raw));
    const hasData =
      snap.transactions.length > 0 ||
      snap.plans.length > 0 ||
      snap.planItems.length > 0 ||
      snap.goals.length > 0 ||
      snap.budgets.length > 0;
    return hasData ? snap : null;
  } catch {
    return null;
  }
}

export function isLocalMigrationCompleted(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(BACKUP_MIGRATED_KEY) === 'true';
}

export function markLocalMigrationCompleted(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(BACKUP_MIGRATED_KEY, 'true');
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-savings', name: 'Savings', icon: 'PiggyBank', isCustom: false },
  { id: 'cat-rent', name: 'Rent', icon: 'House', isCustom: false },
  { id: 'cat-petrol', name: 'Petrol', icon: 'GasPump', isCustom: false },
  { id: 'cat-food', name: 'Food', icon: 'Coffee', isCustom: false },
  { id: 'cat-groceries', name: 'Groceries', icon: 'ShoppingCart', isCustom: false },
  { id: 'cat-shopping', name: 'Shopping', icon: 'ShoppingBag', isCustom: false },
  { id: 'cat-bills', name: 'Bills', icon: 'Receipt', isCustom: false },
  { id: 'cat-travel', name: 'Travel', icon: 'AirplaneTilt', isCustom: false },
  { id: 'cat-health', name: 'Health', icon: 'Heart', isCustom: false },
  { id: 'cat-salary', name: 'Salary', icon: 'Money', isCustom: false },
  { id: 'cat-other', name: 'Other', icon: 'Tag', isCustom: false },
];

export const DEFAULT_SETTINGS: Settings = {
  currency: 'INR',
  textSizePx: 16,
  theme: 'light',
  overspendPopupEnabled: true,
  overspendIntensity: 'full',
  overspendReducesSavings: false,
};

function generateFallbackId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function createEmptySnapshot(): StorageSnapshot {
  return {
    version: SCHEMA_VERSION,
    transactions: [],
    budgets: [],
    categories: DEFAULT_CATEGORIES,
    settings: DEFAULT_SETTINGS,
    plans: [],
    planItems: [],
    goals: [],
    goalContributions: [],
  };
}

function ensureBuiltInCategories(existing: Category[]): Category[] {
  const result = [...existing];
  for (const def of DEFAULT_CATEGORIES) {
    if (!result.some((c) => c.id === def.id)) {
      result.unshift(def);
    }
  }
  return result;
}

function migrateSnapshot(raw: unknown): StorageSnapshot {
  if (!raw || typeof raw !== 'object') {
    return createEmptySnapshot();
  }
  const obj = raw as Partial<StorageSnapshot>;
  const categories =
    Array.isArray(obj.categories) && obj.categories.length > 0
      ? ensureBuiltInCategories(obj.categories)
      : DEFAULT_CATEGORIES;

  const settings: Settings = {
    currency: obj.settings?.currency ?? DEFAULT_SETTINGS.currency,
    textSizePx:
      typeof obj.settings?.textSizePx === 'number'
        ? Math.min(20, Math.max(16, obj.settings.textSizePx))
        : DEFAULT_SETTINGS.textSizePx,
    theme: obj.settings?.theme ?? DEFAULT_SETTINGS.theme,
    overspendPopupEnabled:
      obj.settings?.overspendPopupEnabled ??
      DEFAULT_SETTINGS.overspendPopupEnabled,
    overspendIntensity:
      obj.settings?.overspendIntensity ?? DEFAULT_SETTINGS.overspendIntensity,
    overspendReducesSavings:
      obj.settings?.overspendReducesSavings ??
      DEFAULT_SETTINGS.overspendReducesSavings,
  };

  const transactions = Array.isArray(obj.transactions) ? obj.transactions : [];
  const budgets = Array.isArray(obj.budgets) ? obj.budgets : [];
  let plans = Array.isArray(obj.plans) ? obj.plans : [];
  let planItems = Array.isArray(obj.planItems) ? obj.planItems : [];

  if ((obj.version ?? 1) < 2 && budgets.length > 0 && plans.length === 0) {
    const monthKey = getMonthKey(new Date());
    const migrated = migrateBudgetsToPlan(
      budgets,
      transactions,
      monthKey,
      generateFallbackId
    );
    plans = [migrated.plan];
    planItems = migrated.items;
  }

  return {
    version: SCHEMA_VERSION,
    transactions,
    budgets,
    categories,
    settings,
    plans,
    planItems,
    goals: Array.isArray(obj.goals) ? obj.goals : [],
    goalContributions: Array.isArray(obj.goalContributions)
      ? obj.goalContributions
      : [],
  };
}

function readSnapshot(): StorageSnapshot {
  if (typeof window === 'undefined') {
    return createEmptySnapshot();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createEmptySnapshot();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as unknown;
    const migrated = migrateSnapshot(parsed);
    if ((parsed as { version?: number })?.version !== SCHEMA_VERSION) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    }
    return migrated;
  } catch {
    return createEmptySnapshot();
  }
}

function writeSnapshot(snapshot: StorageSnapshot): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
}

export class LocalStorageAdapter implements StorageAdapter {
  async getTransactions(): Promise<Transaction[]> {
    return readSnapshot().transactions;
  }

  async addTransaction(tx: Transaction): Promise<Transaction> {
    const snap = readSnapshot();
    snap.transactions = [tx, ...snap.transactions];
    writeSnapshot(snap);
    return tx;
  }

  async updateTransaction(tx: Transaction): Promise<Transaction> {
    const snap = readSnapshot();
    snap.transactions = snap.transactions.map((item) =>
      item.id === tx.id ? tx : item
    );
    writeSnapshot(snap);
    return tx;
  }

  async deleteTransaction(id: string): Promise<void> {
    const snap = readSnapshot();
    snap.transactions = snap.transactions.filter((item) => item.id !== id);
    writeSnapshot(snap);
  }

  async getBudgets(): Promise<Budget[]> {
    return readSnapshot().budgets;
  }

  async saveBudget(budget: Budget): Promise<Budget> {
    const snap = readSnapshot();
    const exists = snap.budgets.some((b) => b.id === budget.id);
    snap.budgets = exists
      ? snap.budgets.map((b) => (b.id === budget.id ? budget : b))
      : [...snap.budgets, budget];
    writeSnapshot(snap);
    return budget;
  }

  async deleteBudget(id: string): Promise<void> {
    const snap = readSnapshot();
    snap.budgets = snap.budgets.filter((b) => b.id !== id);
    writeSnapshot(snap);
  }

  async getPlan(
    month: string
  ): Promise<{ plan: MonthlyPlan | null; items: PlanItem[] }> {
    const snap = readSnapshot();
    const plan = snap.plans.find((p) => p.month === month) ?? null;
    const items = plan
      ? snap.planItems.filter((item) => item.planId === plan.id)
      : [];
    return { plan, items };
  }

  async savePlan(plan: MonthlyPlan): Promise<MonthlyPlan> {
    const snap = readSnapshot();
    const exists = snap.plans.some(
      (p) => p.id === plan.id || p.month === plan.month
    );
    snap.plans = exists
      ? snap.plans.map((p) =>
          p.id === plan.id || p.month === plan.month ? plan : p
        )
      : [...snap.plans, plan];
    writeSnapshot(snap);
    return plan;
  }

  async savePlanItem(item: PlanItem): Promise<PlanItem> {
    const snap = readSnapshot();
    const exists = snap.planItems.some((i) => i.id === item.id);
    snap.planItems = exists
      ? snap.planItems.map((i) => (i.id === item.id ? item : i))
      : [...snap.planItems, item];
    writeSnapshot(snap);
    return item;
  }

  async deletePlanItem(id: string): Promise<void> {
    const snap = readSnapshot();
    snap.planItems = snap.planItems.filter((i) => i.id !== id);
    writeSnapshot(snap);
  }

  async getGoals(): Promise<Goal[]> {
    return readSnapshot().goals;
  }

  async saveGoal(goal: Goal): Promise<Goal> {
    const snap = readSnapshot();
    const exists = snap.goals.some((g) => g.id === goal.id);
    snap.goals = exists
      ? snap.goals.map((g) => (g.id === goal.id ? goal : g))
      : [...snap.goals, goal];
    writeSnapshot(snap);
    return goal;
  }

  async deleteGoal(id: string): Promise<void> {
    const snap = readSnapshot();
    snap.goals = snap.goals.filter((g) => g.id !== id);
    snap.goalContributions = snap.goalContributions.filter(
      (c) => c.goalId !== id
    );
    writeSnapshot(snap);
  }

  async getContributions(goalId?: string): Promise<GoalContribution[]> {
    const all = readSnapshot().goalContributions;
    return goalId ? all.filter((c) => c.goalId === goalId) : all;
  }

  async addContribution(
    contribution: GoalContribution
  ): Promise<GoalContribution> {
    const snap = readSnapshot();
    snap.goalContributions = [contribution, ...snap.goalContributions];
    writeSnapshot(snap);
    return contribution;
  }

  async deleteContribution(id: string): Promise<void> {
    const snap = readSnapshot();
    snap.goalContributions = snap.goalContributions.filter((c) => c.id !== id);
    writeSnapshot(snap);
  }

  async getCategories(): Promise<Category[]> {
    return readSnapshot().categories;
  }

  async saveCategory(category: Category): Promise<Category> {
    const snap = readSnapshot();
    const exists = snap.categories.some((c) => c.id === category.id);
    snap.categories = exists
      ? snap.categories.map((c) => (c.id === category.id ? category : c))
      : [...snap.categories, category];
    writeSnapshot(snap);
    return category;
  }

  async getSettings(): Promise<Settings> {
    return readSnapshot().settings;
  }

  async saveSettings(settings: Settings): Promise<Settings> {
    const snap = readSnapshot();
    snap.settings = settings;
    writeSnapshot(snap);
    return settings;
  }

  async resetAll(): Promise<void> {
    const currentSettings = readSnapshot().settings;
    const fresh: StorageSnapshot = {
      ...createEmptySnapshot(),
      settings: currentSettings,
    };
    writeSnapshot(fresh);
  }

  async replaceAll(data: {
    transactions: Transaction[];
    budgets: Budget[];
    categories: Category[];
    plans?: MonthlyPlan[];
    planItems?: PlanItem[];
    goals?: Goal[];
    goalContributions?: GoalContribution[];
    settings?: Settings;
  }): Promise<void> {
    const current = readSnapshot();
    writeSnapshot({
      version: SCHEMA_VERSION,
      transactions: data.transactions,
      budgets: data.budgets,
      categories: data.categories,
      plans: data.plans ?? [],
      planItems: data.planItems ?? [],
      goals: data.goals ?? [],
      goalContributions: data.goalContributions ?? [],
      settings: data.settings ?? current.settings,
    });
  }
}
