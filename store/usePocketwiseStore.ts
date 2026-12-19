import { create } from 'zustand';
import type {
  Budget,
  Category,
  CategoryIconName,
  Goal,
  GoalContribution,
  GoalIconKey,
  GoalStatus,
  IncomeSource,
  MonthlyPlan,
  PlanItem,
  PlanItemType,
  Settings,
  Transaction,
  TransactionType,
} from '@/types/models';
import { getStorageAdapter } from '@/lib/storage';
import {
  DEFAULT_SETTINGS,
  getLocalSnapshotForMigration,
  isLocalMigrationCompleted,
  markLocalMigrationCompleted,
} from '@/lib/storage/local';
import { importLocalSnapshotToSupabase } from '@/lib/storage/supabase';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import { createSampleData } from '@/lib/seed/sampleData';
import {
  buildLastMonthCopyItems,
  getMonthKey,
  getPreviousMonthKey,
  resolveMonthlyIncomePaise,
  validatePlanItemAllocation,
} from '@/lib/calculations/plan';
import {
  evaluateOverspendWarning,
  type OverspendModalPayload,
} from '@/lib/calculations/overspend';
import { toLocalDateInputValue } from '@/lib/utils/dates';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

interface AddTransactionInput {
  type: TransactionType;
  amountPaise: number;
  categoryId: string;
  note: string;
  date: string;
}

interface SavePlanItemInput {
  id?: string;
  categoryId: string;
  type: PlanItemType;
  amountPaise: number;
  dailyLimitPaise?: number;
}

interface SaveGoalInput {
  id?: string;
  name: string;
  targetAmountPaise: number;
  startDate?: string;
  targetDate?: string;
  status?: GoalStatus;
  iconKey: GoalIconKey;
}

interface PocketwiseState {
  initialized: boolean;
  authUser: { id: string; email: string } | null;
  pendingLocalImport: boolean;
  backupPromptDismissed: boolean;

  transactions: Transaction[];
  budgets: Budget[];
  categories: Category[];
  settings: Settings;

  currentMonth: string;
  plan: MonthlyPlan | null;
  planItems: PlanItem[];

  goals: Goal[];
  goalContributions: GoalContribution[];

  overspendModal: OverspendModalPayload | null;
  overspendToast: string | null;

  lastDeletedTx: Transaction | null;
  lastDeletedPlanItem: PlanItem | null;
  lastDeletedContribution: GoalContribution | null;

  isAddModalOpen: boolean;
  editingTx: Transaction | null;

  init: () => Promise<void>;
  refreshAuthSession: () => Promise<void>;
  importLocalDataToCloud: () => Promise<{ ok: true } | { ok: false; error: string }>;
  dismissLocalImport: () => void;
  dismissBackupPrompt: () => void;
  signOut: () => Promise<void>;

  openAddModal: (tx?: Transaction | null) => void;
  closeAddModal: () => void;

  addTransaction: (input: AddTransactionInput) => Promise<Transaction>;
  updateTransaction: (tx: Transaction) => Promise<Transaction>;
  deleteTransaction: (id: string) => Promise<void>;
  undoDelete: () => Promise<void>;
  dismissUndo: () => void;

  dismissOverspendModal: () => void;
  undoOverspendTransaction: () => Promise<void>;
  dismissOverspendToast: () => void;

  addCategory: (name: string, icon?: CategoryIconName) => Promise<Category>;
  saveBudget: (input: Omit<Budget, 'id'> & { id?: string }) => Promise<Budget>;
  deleteBudget: (id: string) => Promise<void>;

  setPlanMonth: (month: string) => Promise<void>;
  savePlanIncome: (
    amountPaise: number,
    source: IncomeSource
  ) => Promise<MonthlyPlan>;
  savePlanItem: (
    input: SavePlanItemInput
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  deletePlanItem: (id: string) => Promise<void>;
  undoDeletePlanItem: () => Promise<void>;
  dismissPlanUndo: () => void;
  copyLastMonthPlan: () => Promise<{ ok: true } | { ok: false; error: string }>;

  saveGoal: (input: SaveGoalInput) => Promise<Goal>;
  deleteGoal: (id: string) => Promise<void>;
  reorderGoal: (id: string, direction: 'up' | 'down') => Promise<void>;
  addGoalContribution: (
    goalId: string,
    amountPaise: number
  ) => Promise<GoalContribution>;
  undoGoalContribution: () => Promise<void>;
  dismissGoalContributionUndo: () => void;

  updateSettings: (partial: Partial<Settings>) => Promise<void>;
  loadSampleData: () => Promise<void>;
  resetAllData: () => Promise<void>;
}

async function checkAndApplyOverspend(
  tx: Transaction,
  previousEntryAmountPaise: number | undefined,
  get: () => PocketwiseState,
  set: (partial: Partial<PocketwiseState>) => void
) {
  const state = get();
  const res = evaluateOverspendWarning({
    transaction: tx,
    previousEntryAmountPaise,
    allTransactions: state.transactions,
    planItems: state.planItems,
    budgets: state.budgets,
    categories: state.categories,
    settings: state.settings,
    referenceDate: new Date(),
  });

  if (!res) return;

  if (res.kind === 'modal') {
    set({ overspendModal: res, overspendToast: null });
  } else {
    set({ overspendToast: res.message });
  }
}

export const usePocketwiseStore = create<PocketwiseState>((set, get) => ({
  initialized: false,
  authUser: null,
  pendingLocalImport: false,
  backupPromptDismissed: false,

  transactions: [],
  budgets: [],
  categories: [],
  settings: DEFAULT_SETTINGS,

  currentMonth: getMonthKey(new Date()),
  plan: null,
  planItems: [],

  goals: [],
  goalContributions: [],

  overspendModal: null,
  overspendToast: null,

  lastDeletedTx: null,
  lastDeletedPlanItem: null,
  lastDeletedContribution: null,

  isAddModalOpen: false,
  editingTx: null,

  init: async () => {
    await get().refreshAuthSession();
  },

  refreshAuthSession: async () => {
    let confirmedUser: { id: string; email: string } | null = null;
    if (isSupabaseConfigured()) {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data: sessionData } = await supabase.auth.getSession();
        const sessionUser = sessionData.session?.user;
        if (sessionUser && sessionUser.email_confirmed_at) {
          confirmedUser = {
            id: sessionUser.id,
            email: sessionUser.email ?? '',
          };
        }
      } catch {
        confirmedUser = null;
      }
    }

    if (confirmedUser && !get().authUser) {
      set({ authUser: confirmedUser });
    }

    const adapter = getStorageAdapter(Boolean(confirmedUser));
    const month = get().currentMonth;
    const [
      transactions,
      budgets,
      categories,
      settings,
      planBundle,
      goals,
      goalContributions,
    ] = await Promise.all([
      adapter.getTransactions(),
      adapter.getBudgets(),
      adapter.getCategories(),
      adapter.getSettings(),
      adapter.getPlan(month),
      adapter.getGoals(),
      adapter.getContributions(),
    ]);

    const hasLocalToImport =
      Boolean(confirmedUser) &&
      !isLocalMigrationCompleted() &&
      getLocalSnapshotForMigration() !== null;

    set({
      initialized: true,
      authUser: confirmedUser,
      pendingLocalImport: hasLocalToImport,
      transactions,
      budgets,
      categories,
      settings,
      plan: planBundle.plan,
      planItems: planBundle.items,
      goals,
      goalContributions,
    });
  },

  importLocalDataToCloud: async () => {
    try {
      const snap = getLocalSnapshotForMigration();
      if (!snap) {
        markLocalMigrationCompleted();
        set({ pendingLocalImport: false });
        return { ok: true };
      }
      await importLocalSnapshotToSupabase(snap);
      markLocalMigrationCompleted();
      set({ pendingLocalImport: false });
      await get().refreshAuthSession();
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Unable to import your local data right now. Please retry.',
      };
    }
  },

  dismissLocalImport: () => {
    markLocalMigrationCompleted();
    set({ pendingLocalImport: false });
  },

  dismissBackupPrompt: () => {
    set({ backupPromptDismissed: true });
  },

  signOut: async () => {
    if (isSupabaseConfigured()) {
      try {
        const supabase = getSupabaseBrowserClient();
        await supabase.auth.signOut();
      } catch {
        // Ignore network errors on signOut; still clear memory
      }
    }

    // Wipe cached user data from memory immediately
    set({
      authUser: null,
      pendingLocalImport: false,
      transactions: [],
      budgets: [],
      categories: [],
      plan: null,
      planItems: [],
      goals: [],
      goalContributions: [],
      overspendModal: null,
      overspendToast: null,
      lastDeletedTx: null,
      lastDeletedPlanItem: null,
      lastDeletedContribution: null,
    });

    await get().refreshAuthSession();
  },

  openAddModal: (tx = null) => {
    set({ isAddModalOpen: true, editingTx: tx });
  },

  closeAddModal: () => {
    set({ isAddModalOpen: false, editingTx: null });
  },

  addTransaction: async (input) => {
    const now = new Date().toISOString();
    const tx: Transaction = {
      id: generateId(),
      type: input.type,
      amountPaise: input.amountPaise,
      categoryId: input.categoryId,
      note: input.note.trim(),
      date: input.date,
      createdAt: now,
    };
    await getStorageAdapter(Boolean(get().authUser)).addTransaction(tx);
    set((state) => ({ transactions: [tx, ...state.transactions] }));
    await checkAndApplyOverspend(tx, undefined, get, set);
    return tx;
  },

  updateTransaction: async (tx) => {
    const prevAmount = get().transactions.find((item) => item.id === tx.id)?.amountPaise;
    await getStorageAdapter(Boolean(get().authUser)).updateTransaction(tx);
    set((state) => ({
      transactions: state.transactions.map((item) =>
        item.id === tx.id ? tx : item
      ),
    }));
    await checkAndApplyOverspend(tx, prevAmount, get, set);
    return tx;
  },

  deleteTransaction: async (id) => {
    const target = get().transactions.find((t) => t.id === id) ?? null;
    await getStorageAdapter(Boolean(get().authUser)).deleteTransaction(id);
    set((state) => ({
      transactions: state.transactions.filter((t) => t.id !== id),
      lastDeletedTx: target,
    }));
  },

  undoDelete: async () => {
    const deleted = get().lastDeletedTx;
    if (!deleted) return;
    await getStorageAdapter(Boolean(get().authUser)).addTransaction(deleted);
    set((state) => ({
      transactions: [deleted, ...state.transactions],
      lastDeletedTx: null,
    }));
  },

  dismissUndo: () => {
    set({ lastDeletedTx: null });
  },

  dismissOverspendModal: () => {
    set({ overspendModal: null });
  },

  undoOverspendTransaction: async () => {
    const modal = get().overspendModal;
    if (!modal) return;
    await getStorageAdapter(Boolean(get().authUser)).deleteTransaction(modal.transactionId);
    set((state) => ({
      transactions: state.transactions.filter(
        (t) => t.id !== modal.transactionId
      ),
      overspendModal: null,
    }));
  },

  dismissOverspendToast: () => {
    set({ overspendToast: null });
  },

  addCategory: async (name, icon = 'Tag') => {
    const trimmed = name.trim();
    const existing = get().categories.find(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return existing;

    const category: Category = {
      id: `cat-${generateId()}`,
      name: trimmed,
      icon,
      isCustom: true,
    };
    await getStorageAdapter(Boolean(get().authUser)).saveCategory(category);
    set((state) => ({ categories: [...state.categories, category] }));
    return category;
  },

  saveBudget: async (input) => {
    const existing = get().budgets.find(
      (b) => b.id === input.id || b.categoryId === input.categoryId
    );
    const budget: Budget = {
      id: existing?.id ?? input.id ?? `bgt-${generateId()}`,
      categoryId: input.categoryId,
      monthlyLimitPaise: input.monthlyLimitPaise,
      dailyLimitPaise: input.dailyLimitPaise,
    };
    await getStorageAdapter(Boolean(get().authUser)).saveBudget(budget);
    set((state) => {
      const exists = state.budgets.some((b) => b.id === budget.id);
      return {
        budgets: exists
          ? state.budgets.map((b) => (b.id === budget.id ? budget : b))
          : [...state.budgets, budget],
      };
    });
    return budget;
  },

  deleteBudget: async (id) => {
    await getStorageAdapter(Boolean(get().authUser)).deleteBudget(id);
    set((state) => ({
      budgets: state.budgets.filter((b) => b.id !== id),
    }));
  },

  setPlanMonth: async (month) => {
    const bundle = await getStorageAdapter(Boolean(get().authUser)).getPlan(month);
    set({
      currentMonth: month,
      plan: bundle.plan,
      planItems: bundle.items,
    });
  },

  savePlanIncome: async (amountPaise, source) => {
    const { currentMonth, plan } = get();
    const nextPlan: MonthlyPlan = {
      id: plan?.id ?? `plan-${currentMonth}`,
      month: currentMonth,
      incomeAmountPaise: amountPaise,
      incomeSource: source,
      createdAt: plan?.createdAt ?? new Date().toISOString(),
    };
    await getStorageAdapter(Boolean(get().authUser)).savePlan(nextPlan);
    set({ plan: nextPlan });
    return nextPlan;
  },

  savePlanItem: async (input) => {
    const {
      currentMonth,
      plan,
      planItems,
      transactions,
      settings,
      savePlanIncome,
    } = get();

    const incomePaise = resolveMonthlyIncomePaise(
      plan,
      transactions,
      currentMonth
    );
    const check = validatePlanItemAllocation(
      incomePaise,
      planItems,
      { id: input.id, amountPaise: input.amountPaise },
      settings.currency
    );
    if (!check.ok) {
      return { ok: false, error: check.error };
    }

    const activePlan = plan ?? (await savePlanIncome(incomePaise, 'auto'));

    const item: PlanItem = {
      id: input.id ?? `pi-${generateId()}`,
      planId: activePlan.id,
      categoryId: input.categoryId,
      type: input.type,
      amountPaise: input.amountPaise,
      dailyLimitPaise:
        input.type === 'spending' ? input.dailyLimitPaise : undefined,
    };

    await getStorageAdapter(Boolean(get().authUser)).savePlanItem(item);
    set((state) => {
      const exists = state.planItems.some((i) => i.id === item.id);
      return {
        plan: activePlan,
        planItems: exists
          ? state.planItems.map((i) => (i.id === item.id ? item : i))
          : [...state.planItems, item],
      };
    });

    return { ok: true };
  },

  deletePlanItem: async (id) => {
    const target = get().planItems.find((i) => i.id === id) ?? null;
    await getStorageAdapter(Boolean(get().authUser)).deletePlanItem(id);
    set((state) => ({
      planItems: state.planItems.filter((i) => i.id !== id),
      lastDeletedPlanItem: target,
    }));
  },

  undoDeletePlanItem: async () => {
    const deleted = get().lastDeletedPlanItem;
    if (!deleted) return;
    await getStorageAdapter(Boolean(get().authUser)).savePlanItem(deleted);
    set((state) => ({
      planItems: [...state.planItems, deleted],
      lastDeletedPlanItem: null,
    }));
  },

  dismissPlanUndo: () => {
    set({ lastDeletedPlanItem: null });
  },

  copyLastMonthPlan: async () => {
    const { currentMonth, plan, transactions, savePlanIncome } = get();
    const prevMonth = getPreviousMonthKey(currentMonth);
    const prevBundle = await getStorageAdapter(Boolean(get().authUser)).getPlan(prevMonth);

    if (!prevBundle.plan || prevBundle.items.length === 0) {
      return {
        ok: false,
        error: 'No plan found for last month to copy.',
      };
    }

    const incomePaise = resolveMonthlyIncomePaise(
      plan,
      transactions,
      currentMonth
    );
    const activePlan =
      plan ??
      (await savePlanIncome(
        incomePaise > 0 ? incomePaise : prevBundle.plan.incomeAmountPaise,
        incomePaise > 0 ? 'auto' : 'manual'
      ));

    const copied = buildLastMonthCopyItems(
      prevBundle.items,
      activePlan.id,
      () => `pi-${generateId()}`
    );

    for (const item of copied) {
      await getStorageAdapter(Boolean(get().authUser)).savePlanItem(item);
    }

    set((state) => ({
      plan: activePlan,
      planItems: [...state.planItems, ...copied],
    }));

    return { ok: true };
  },

  saveGoal: async (input) => {
    const existing = get().goals.find((g) => g.id === input.id);
    const maxPriority = get().goals.reduce(
      (max, g) => Math.max(max, g.priority),
      0
    );
    const goal: Goal = {
      id: existing?.id ?? input.id ?? `goal-${generateId()}`,
      name: input.name.trim(),
      targetAmountPaise: input.targetAmountPaise,
      startDate:
        existing?.startDate ?? input.startDate ?? toLocalDateInputValue(),
      targetDate: input.targetDate || undefined,
      status: input.status ?? existing?.status ?? 'active',
      iconKey: input.iconKey,
      priority: existing?.priority ?? maxPriority + 1,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
    };
    await getStorageAdapter(Boolean(get().authUser)).saveGoal(goal);
    set((state) => {
      const exists = state.goals.some((g) => g.id === goal.id);
      return {
        goals: exists
          ? state.goals.map((g) => (g.id === goal.id ? goal : g))
          : [...state.goals, goal],
      };
    });
    return goal;
  },

  deleteGoal: async (id) => {
    await getStorageAdapter(Boolean(get().authUser)).deleteGoal(id);
    set((state) => ({
      goals: state.goals.filter((g) => g.id !== id),
      goalContributions: state.goalContributions.filter((c) => c.goalId !== id),
    }));
  },

  reorderGoal: async (id, direction) => {
    const sorted = [...get().goals].sort((a, b) => a.priority - b.priority);
    const idx = sorted.findIndex((g) => g.id === id);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;

    const a = { ...sorted[idx], priority: sorted[swapIdx].priority };
    const b = { ...sorted[swapIdx], priority: sorted[idx].priority };
    await Promise.all([getStorageAdapter(Boolean(get().authUser)).saveGoal(a), getStorageAdapter(Boolean(get().authUser)).saveGoal(b)]);
    set((state) => ({
      goals: state.goals.map((g) =>
        g.id === a.id ? a : g.id === b.id ? b : g
      ),
    }));
  },

  addGoalContribution: async (goalId, amountPaise) => {
    const contribution: GoalContribution = {
      id: `gc-${generateId()}`,
      goalId,
      date: new Date().toISOString(),
      amountPaise,
      source: 'manual',
    };
    await getStorageAdapter(Boolean(get().authUser)).addContribution(contribution);
    set((state) => ({
      goalContributions: [contribution, ...state.goalContributions],
      lastDeletedContribution: contribution,
    }));
    return contribution;
  },

  undoGoalContribution: async () => {
    const recent = get().lastDeletedContribution;
    if (!recent) return;
    await getStorageAdapter(Boolean(get().authUser)).deleteContribution(recent.id);
    set((state) => ({
      goalContributions: state.goalContributions.filter(
        (c) => c.id !== recent.id
      ),
      lastDeletedContribution: null,
    }));
  },

  dismissGoalContributionUndo: () => {
    set({ lastDeletedContribution: null });
  },

  updateSettings: async (partial) => {
    const next: Settings = { ...get().settings, ...partial };
    await getStorageAdapter(Boolean(get().authUser)).saveSettings(next);
    set({ settings: next });
  },

  loadSampleData: async () => {
    const sample = createSampleData(new Date());
    await getStorageAdapter(Boolean(get().authUser)).replaceAll({
      transactions: sample.transactions,
      budgets: sample.budgets,
      categories: sample.categories,
      plans: sample.plans,
      planItems: sample.planItems,
      goals: sample.goals,
      goalContributions: sample.goalContributions,
    });
    const month = get().currentMonth;
    const bundle = await getStorageAdapter(Boolean(get().authUser)).getPlan(month);
    set({
      transactions: sample.transactions,
      budgets: sample.budgets,
      categories: sample.categories,
      plan: bundle.plan,
      planItems: bundle.items,
      goals: sample.goals,
      goalContributions: sample.goalContributions,
      overspendModal: null,
      overspendToast: null,
      lastDeletedTx: null,
      lastDeletedPlanItem: null,
      lastDeletedContribution: null,
    });
  },

  resetAllData: async () => {
    await getStorageAdapter(Boolean(get().authUser)).resetAll();
    const month = get().currentMonth;
    const [transactions, budgets, categories, bundle, goals, goalContributions] =
      await Promise.all([
        getStorageAdapter(Boolean(get().authUser)).getTransactions(),
        getStorageAdapter(Boolean(get().authUser)).getBudgets(),
        getStorageAdapter(Boolean(get().authUser)).getCategories(),
        getStorageAdapter(Boolean(get().authUser)).getPlan(month),
        getStorageAdapter(Boolean(get().authUser)).getGoals(),
        getStorageAdapter(Boolean(get().authUser)).getContributions(),
      ]);
    set({
      transactions,
      budgets,
      categories,
      plan: bundle.plan,
      planItems: bundle.items,
      goals,
      goalContributions,
      overspendModal: null,
      overspendToast: null,
      lastDeletedTx: null,
      lastDeletedPlanItem: null,
      lastDeletedContribution: null,
    });
  },
}));
