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
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from './local';
import {
  CategorySchema,
  GoalContributionSchema,
  GoalSchema,
  LocalImportSchema,
  MonthlyPlanSchema,
  PlanItemSchema,
  SettingsSchema,
  TransactionSchema,
} from '@/lib/validation/schemas';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Deterministically maps any non-UUID local ID (e.g. 'cat-food', 'tx-1')
 * to a valid UUID v4-formatted identifier scoped to the user, so upserting
 * guest data is 100% idempotent on retry.
 */
export function toDeterministicUuid(userId: string, localId: string): string {
  if (UUID_REGEX.test(localId)) return localId.toLowerCase();

  const input = `${userId}:${localId}`;
  // 4 independent 32-bit FNV-1a hashes to build 128 bits deterministically
  const seeds = [0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35];
  const parts = seeds.map((seed, idx) => {
    let h = seed >>> 0;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i) + idx;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  });

  const hex = parts.join('');
  // Set version 4 and variant bits
  const timeHi = '4' + hex.slice(13, 16);
  const clkSeq = ((parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80)
    .toString(16)
    .padStart(2, '0');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${timeHi}-${clkSeq}${hex.slice(18, 20)}-${hex.slice(20, 32)}`;
}

async function requireUserId(): Promise<string> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error('Authentication required.');
  }
  return data.user.id;
}

export async function importLocalSnapshotToSupabase(
  rawSnapshot: Pick<
    StorageSnapshot,
    | 'categories'
    | 'transactions'
    | 'plans'
    | 'planItems'
    | 'goals'
    | 'goalContributions'
    | 'settings'
  >
): Promise<void> {
  const parsed = LocalImportSchema.parse(rawSnapshot);
  const userId = await requireUserId();
  const supabase = getSupabaseBrowserClient();

  const catIdMap = new Map<string, string>();
  const categoriesToUpsert = parsed.categories.map((c) => {
    const stableId = toDeterministicUuid(userId, c.id);
    catIdMap.set(c.id, stableId);
    return {
      id: stableId,
      user_id: userId,
      name: c.name,
      icon: c.icon,
      is_custom: c.isCustom,
    };
  });

  if (categoriesToUpsert.length > 0) {
    const { error } = await supabase
      .from('categories')
      .upsert(categoriesToUpsert, { onConflict: 'id' });
    if (error) throw new Error('Unable to import categories.');
  }

  const planIdMap = new Map<string, string>();
  const plansToUpsert = parsed.plans.map((p) => {
    const stableId = toDeterministicUuid(userId, p.id);
    planIdMap.set(p.id, stableId);
    return {
      id: stableId,
      user_id: userId,
      month: p.month,
      income_amount_paise: p.incomeAmountPaise,
      income_source: p.incomeSource,
    };
  });

  if (plansToUpsert.length > 0) {
    const { error } = await supabase
      .from('monthly_plans')
      .upsert(plansToUpsert, { onConflict: 'user_id,month' });
    if (error) throw new Error('Unable to import monthly plans.');
  }

  const planItemsToUpsert = parsed.planItems
    .filter(
      (pi) => planIdMap.has(pi.planId) && catIdMap.has(pi.categoryId)
    )
    .map((pi) => ({
      id: toDeterministicUuid(userId, pi.id),
      user_id: userId,
      plan_id: planIdMap.get(pi.planId)!,
      category_id: catIdMap.get(pi.categoryId)!,
      type: pi.type,
      amount_paise: pi.amountPaise,
      daily_limit_paise: pi.dailyLimitPaise ?? null,
    }));

  if (planItemsToUpsert.length > 0) {
    const { error } = await supabase
      .from('plan_items')
      .upsert(planItemsToUpsert, { onConflict: 'id' });
    if (error) throw new Error('Unable to import plan items.');
  }

  const txToUpsert = parsed.transactions
    .filter((tx) => catIdMap.has(tx.categoryId))
    .map((tx) => ({
      id: toDeterministicUuid(userId, tx.id),
      user_id: userId,
      type: tx.type,
      amount_paise: tx.amountPaise,
      category_id: catIdMap.get(tx.categoryId)!,
      note: tx.note,
      date: tx.date,
    }));

  if (txToUpsert.length > 0) {
    const { error } = await supabase
      .from('transactions')
      .upsert(txToUpsert, { onConflict: 'id' });
    if (error) throw new Error('Unable to import transactions.');
  }

  const goalIdMap = new Map<string, string>();
  const goalsToUpsert = parsed.goals.map((g) => {
    const stableId = toDeterministicUuid(userId, g.id);
    goalIdMap.set(g.id, stableId);
    return {
      id: stableId,
      user_id: userId,
      name: g.name,
      target_amount_paise: g.targetAmountPaise,
      start_date: g.startDate,
      target_date: g.targetDate ?? null,
      status: g.status,
      icon_key: g.iconKey,
      priority: g.priority,
    };
  });

  if (goalsToUpsert.length > 0) {
    const { error } = await supabase
      .from('goals')
      .upsert(goalsToUpsert, { onConflict: 'id' });
    if (error) throw new Error('Unable to import goals.');
  }

  const contribToUpsert = parsed.goalContributions
    .filter((c) => goalIdMap.has(c.goalId))
    .map((c) => ({
      id: toDeterministicUuid(userId, c.id),
      user_id: userId,
      goal_id: goalIdMap.get(c.goalId)!,
      date: c.date,
      amount_paise: c.amountPaise,
      source: c.source,
    }));

  if (contribToUpsert.length > 0) {
    const { error } = await supabase
      .from('goal_contributions')
      .upsert(contribToUpsert, { onConflict: 'id' });
    if (error) throw new Error('Unable to import goal contributions.');
  }

  if (parsed.settings) {
    const s = parsed.settings;
    const { error } = await supabase.from('user_settings').upsert(
      {
        user_id: userId,
        currency: s.currency,
        text_size_px: s.textSizePx,
        theme: s.theme,
        overspend_popup_enabled: s.overspendPopupEnabled,
        overspend_intensity: s.overspendIntensity,
        overspend_reduces_savings: s.overspendReducesSavings,
      },
      { onConflict: 'user_id' }
    );
    if (error) throw new Error('Unable to import settings.');
  }
}

export class SupabaseStorageAdapter implements StorageAdapter {
  async getCategories(): Promise<Category[]> {
    const userId = await requireUserId();
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from('categories')
      .select('id, name, icon, is_custom')
      .order('created_at', { ascending: true });

    if (error) throw new Error('Failed to load categories.');

    if (!data || data.length === 0) {
      // Seed built-in categories for new user
      const rows = DEFAULT_CATEGORIES.map((c) => ({
        id: toDeterministicUuid(userId, c.id),
        user_id: userId,
        name: c.name,
        icon: c.icon,
        is_custom: c.isCustom,
      }));
      const { error: seedErr } = await supabase
        .from('categories')
        .upsert(rows, { onConflict: 'id' });
      if (seedErr) throw new Error('Failed to initialize categories.');
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        icon: r.icon,
        isCustom: r.is_custom,
      }));
    }

    return data.map((row) => ({
      id: row.id as string,
      name: row.name as string,
      icon: row.icon as Category['icon'],
      isCustom: Boolean(row.is_custom),
    }));
  }

  async saveCategory(category: Category): Promise<Category> {
    const valid = CategorySchema.parse(category);
    const userId = await requireUserId();
    const id = toDeterministicUuid(userId, valid.id);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('categories').upsert(
      {
        id,
        user_id: userId,
        name: valid.name,
        icon: valid.icon,
        is_custom: valid.isCustom,
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error('Failed to save category.');
    return { ...valid, id };
  }

  async getTransactions(): Promise<Transaction[]> {
    await requireUserId();
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from('transactions')
      .select('id, type, amount_paise, category_id, note, date, created_at')
      .order('date', { ascending: false });
    if (error) throw new Error('Failed to load transactions.');

    return (data ?? []).map((row) => ({
      id: row.id as string,
      type: row.type as Transaction['type'],
      amountPaise: Number(row.amount_paise),
      categoryId: row.category_id as string,
      note: (row.note as string) ?? '',
      date: row.date as string,
      createdAt: row.created_at as string,
    }));
  }

  async addTransaction(tx: Transaction): Promise<Transaction> {
    const valid = TransactionSchema.parse(tx);
    const userId = await requireUserId();
    const id = toDeterministicUuid(userId, valid.id);
    const categoryId = toDeterministicUuid(userId, valid.categoryId);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('transactions').upsert(
      {
        id,
        user_id: userId,
        type: valid.type,
        amount_paise: valid.amountPaise,
        category_id: categoryId,
        note: valid.note,
        date: valid.date,
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error('Failed to save entry.');
    return { ...valid, id, categoryId };
  }

  async updateTransaction(tx: Transaction): Promise<Transaction> {
    return this.addTransaction(tx);
  }

  async deleteTransaction(id: string): Promise<void> {
    const userId = await requireUserId();
    const stableId = toDeterministicUuid(userId, id);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', stableId);
    if (error) throw new Error('Failed to delete entry.');
  }

  async getBudgets(): Promise<Budget[]> {
    // Budgets are superseded by MonthlyPlan + PlanItem in cloud mode
    return [];
  }

  async saveBudget(budget: Budget): Promise<Budget> {
    return budget;
  }

  async deleteBudget(): Promise<void> {
    // No-op in cloud mode
  }

  async getPlan(
    month: string
  ): Promise<{ plan: MonthlyPlan | null; items: PlanItem[] }> {
    await requireUserId();
    const supabase = getSupabaseBrowserClient();
    const { data: planRow, error: planErr } = await supabase
      .from('monthly_plans')
      .select('id, month, income_amount_paise, income_source, created_at')
      .eq('month', month)
      .maybeSingle();

    if (planErr) throw new Error('Failed to load monthly plan.');
    if (!planRow) return { plan: null, items: [] };

    const { data: itemRows, error: itemErr } = await supabase
      .from('plan_items')
      .select('id, plan_id, category_id, type, amount_paise, daily_limit_paise')
      .eq('plan_id', planRow.id);

    if (itemErr) throw new Error('Failed to load plan items.');

    return {
      plan: {
        id: planRow.id as string,
        month: planRow.month as string,
        incomeAmountPaise: Number(planRow.income_amount_paise),
        incomeSource: planRow.income_source as MonthlyPlan['incomeSource'],
        createdAt: planRow.created_at as string,
      },
      items: (itemRows ?? []).map((r) => ({
        id: r.id as string,
        planId: r.plan_id as string,
        categoryId: r.category_id as string,
        type: r.type as PlanItem['type'],
        amountPaise: Number(r.amount_paise),
        dailyLimitPaise:
          r.daily_limit_paise !== null ? Number(r.daily_limit_paise) : undefined,
      })),
    };
  }

  async savePlan(plan: MonthlyPlan): Promise<MonthlyPlan> {
    const valid = MonthlyPlanSchema.parse(plan);
    const userId = await requireUserId();
    const id = toDeterministicUuid(userId, valid.id);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('monthly_plans').upsert(
      {
        id,
        user_id: userId,
        month: valid.month,
        income_amount_paise: valid.incomeAmountPaise,
        income_source: valid.incomeSource,
      },
      { onConflict: 'user_id,month' }
    );
    if (error) throw new Error('Failed to save monthly plan.');
    return { ...valid, id };
  }

  async savePlanItem(item: PlanItem): Promise<PlanItem> {
    const valid = PlanItemSchema.parse(item);
    const userId = await requireUserId();
    const id = toDeterministicUuid(userId, valid.id);
    const planId = toDeterministicUuid(userId, valid.planId);
    const categoryId = toDeterministicUuid(userId, valid.categoryId);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('plan_items').upsert(
      {
        id,
        user_id: userId,
        plan_id: planId,
        category_id: categoryId,
        type: valid.type,
        amount_paise: valid.amountPaise,
        daily_limit_paise: valid.dailyLimitPaise ?? null,
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error('Failed to save plan item.');
    return { ...valid, id, planId, categoryId };
  }

  async deletePlanItem(id: string): Promise<void> {
    const userId = await requireUserId();
    const stableId = toDeterministicUuid(userId, id);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from('plan_items')
      .delete()
      .eq('id', stableId);
    if (error) throw new Error('Failed to delete plan item.');
  }

  async getGoals(): Promise<Goal[]> {
    await requireUserId();
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from('goals')
      .select(
        'id, name, target_amount_paise, start_date, target_date, status, icon_key, priority, created_at'
      )
      .order('priority', { ascending: true });
    if (error) throw new Error('Failed to load goals.');

    return (data ?? []).map((r) => ({
      id: r.id as string,
      name: r.name as string,
      targetAmountPaise: Number(r.target_amount_paise),
      startDate: r.start_date as string,
      targetDate: (r.target_date as string | null) ?? undefined,
      status: r.status as Goal['status'],
      iconKey: r.icon_key as Goal['iconKey'],
      priority: Number(r.priority),
      createdAt: r.created_at as string,
    }));
  }

  async saveGoal(goal: Goal): Promise<Goal> {
    const valid = GoalSchema.parse(goal);
    const userId = await requireUserId();
    const id = toDeterministicUuid(userId, valid.id);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('goals').upsert(
      {
        id,
        user_id: userId,
        name: valid.name,
        target_amount_paise: valid.targetAmountPaise,
        start_date: valid.startDate,
        target_date: valid.targetDate ?? null,
        status: valid.status,
        icon_key: valid.iconKey,
        priority: valid.priority,
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error('Failed to save goal.');
    return { ...valid, id };
  }

  async deleteGoal(id: string): Promise<void> {
    const userId = await requireUserId();
    const stableId = toDeterministicUuid(userId, id);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('goals').delete().eq('id', stableId);
    if (error) throw new Error('Failed to delete goal.');
  }

  async getContributions(goalId?: string): Promise<GoalContribution[]> {
    const userId = await requireUserId();
    const supabase = getSupabaseBrowserClient();
    let query = supabase
      .from('goal_contributions')
      .select('id, goal_id, date, amount_paise, source')
      .order('date', { ascending: false });

    if (goalId) {
      query = query.eq('goal_id', toDeterministicUuid(userId, goalId));
    }

    const { data, error } = await query;
    if (error) throw new Error('Failed to load contributions.');

    return (data ?? []).map((r) => ({
      id: r.id as string,
      goalId: r.goal_id as string,
      date: r.date as string,
      amountPaise: Number(r.amount_paise),
      source: r.source as GoalContribution['source'],
    }));
  }

  async addContribution(
    contribution: GoalContribution
  ): Promise<GoalContribution> {
    const valid = GoalContributionSchema.parse(contribution);
    const userId = await requireUserId();
    const id = toDeterministicUuid(userId, valid.id);
    const goalId = toDeterministicUuid(userId, valid.goalId);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('goal_contributions').upsert(
      {
        id,
        user_id: userId,
        goal_id: goalId,
        date: valid.date,
        amount_paise: valid.amountPaise,
        source: valid.source,
      },
      { onConflict: 'id' }
    );
    if (error) throw new Error('Failed to add contribution.');
    return { ...valid, id, goalId };
  }

  async deleteContribution(id: string): Promise<void> {
    const userId = await requireUserId();
    const stableId = toDeterministicUuid(userId, id);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase
      .from('goal_contributions')
      .delete()
      .eq('id', stableId);
    if (error) throw new Error('Failed to remove contribution.');
  }

  async getSettings(): Promise<Settings> {
    await requireUserId();
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from('user_settings')
      .select(
        'currency, text_size_px, theme, overspend_popup_enabled, overspend_intensity, overspend_reduces_savings'
      )
      .maybeSingle();

    if (error) throw new Error('Failed to load settings.');
    if (!data) return DEFAULT_SETTINGS;

    return {
      currency: data.currency as Settings['currency'],
      textSizePx: Number(data.text_size_px),
      theme: data.theme as Settings['theme'],
      overspendPopupEnabled: Boolean(data.overspend_popup_enabled),
      overspendIntensity: data.overspend_intensity as Settings['overspendIntensity'],
      overspendReducesSavings: Boolean(data.overspend_reduces_savings),
    };
  }

  async saveSettings(settings: Settings): Promise<Settings> {
    const valid = SettingsSchema.parse(settings);
    const userId = await requireUserId();
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from('user_settings').upsert(
      {
        user_id: userId,
        currency: valid.currency,
        text_size_px: valid.textSizePx,
        theme: valid.theme,
        overspend_popup_enabled: valid.overspendPopupEnabled,
        overspend_intensity: valid.overspendIntensity,
        overspend_reduces_savings: valid.overspendReducesSavings,
      },
      { onConflict: 'user_id' }
    );
    if (error) throw new Error('Failed to save settings.');
    return valid;
  }

  async resetAll(): Promise<void> {
    await requireUserId();
    const supabase = getSupabaseBrowserClient();
    await supabase.from('goal_contributions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('goals').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('plan_items').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('monthly_plans').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('transactions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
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
    await this.resetAll();
    await importLocalSnapshotToSupabase({
      categories: data.categories,
      transactions: data.transactions,
      plans: data.plans ?? [],
      planItems: data.planItems ?? [],
      goals: data.goals ?? [],
      goalContributions: data.goalContributions ?? [],
      settings: data.settings ?? DEFAULT_SETTINGS,
    });
  }
}
