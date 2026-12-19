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

export interface StorageSnapshot {
  version: number;
  transactions: Transaction[];
  budgets: Budget[];
  categories: Category[];
  settings: Settings;
  plans: MonthlyPlan[];
  planItems: PlanItem[];
  goals: Goal[];
  goalContributions: GoalContribution[];
}

export interface StorageAdapter {
  getTransactions(): Promise<Transaction[]>;
  addTransaction(tx: Transaction): Promise<Transaction>;
  updateTransaction(tx: Transaction): Promise<Transaction>;
  deleteTransaction(id: string): Promise<void>;

  getBudgets(): Promise<Budget[]>;
  saveBudget(budget: Budget): Promise<Budget>;
  deleteBudget(id: string): Promise<void>;

  getPlan(
    month: string
  ): Promise<{ plan: MonthlyPlan | null; items: PlanItem[] }>;
  savePlan(plan: MonthlyPlan): Promise<MonthlyPlan>;
  savePlanItem(item: PlanItem): Promise<PlanItem>;
  deletePlanItem(id: string): Promise<void>;

  getGoals(): Promise<Goal[]>;
  saveGoal(goal: Goal): Promise<Goal>;
  deleteGoal(id: string): Promise<void>;
  getContributions(goalId?: string): Promise<GoalContribution[]>;
  addContribution(contribution: GoalContribution): Promise<GoalContribution>;
  deleteContribution(id: string): Promise<void>;

  getCategories(): Promise<Category[]>;
  saveCategory(category: Category): Promise<Category>;

  getSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<Settings>;

  resetAll(): Promise<void>;
  replaceAll(data: {
    transactions: Transaction[];
    budgets: Budget[];
    categories: Category[];
    plans?: MonthlyPlan[];
    planItems?: PlanItem[];
    goals?: Goal[];
    goalContributions?: GoalContribution[];
    settings?: Settings;
  }): Promise<void>;
}
