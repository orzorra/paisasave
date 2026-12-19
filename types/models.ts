export type TransactionType = 'expense' | 'income';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type ThemeMode = 'light' | 'dark' | 'system';

export type PlanItemType = 'savings' | 'fixed' | 'spending';

export type IncomeSource = 'auto' | 'manual';

export type OverspendIntensity = 'full' | 'gentle';

export type GoalStatus = 'active' | 'achieved' | 'paused';

export type GoalIconKey =
  | 'DeviceMobile'
  | 'AirplaneTilt'
  | 'House'
  | 'Car'
  | 'GraduationCap'
  | 'Heart'
  | 'PiggyBank'
  | 'Target';

export type CategoryIconName =
  | 'GasPump'
  | 'Coffee'
  | 'ShoppingBag'
  | 'ShoppingCart'
  | 'Receipt'
  | 'AirplaneTilt'
  | 'Heart'
  | 'Money'
  | 'PiggyBank'
  | 'House'
  | 'Tag';

export interface Category {
  id: string;
  name: string;
  icon: CategoryIconName;
  isCustom: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Stored as integer paise (1/100th of main currency unit) to avoid float rounding bugs */
  amountPaise: number;
  categoryId: string;
  note: string;
  /** ISO 8601 timestamp string */
  date: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  /** Monthly limit in integer paise */
  monthlyLimitPaise: number;
  /** Daily limit in integer paise */
  dailyLimitPaise: number;
}

export interface MonthlyPlan {
  id: string;
  /** YYYY-MM */
  month: string;
  /** Income in integer paise (used when incomeSource === 'manual', or cached) */
  incomeAmountPaise: number;
  incomeSource: IncomeSource;
  createdAt: string;
}

export interface PlanItem {
  id: string;
  planId: string;
  categoryId: string;
  type: PlanItemType;
  /** Planned monthly allocation in integer paise */
  amountPaise: number;
  /** Optional daily limit in integer paise (only for spending items) */
  dailyLimitPaise?: number;
}

export interface Goal {
  id: string;
  name: string;
  targetAmountPaise: number;
  /** YYYY-MM-DD */
  startDate: string;
  /** Optional YYYY-MM-DD */
  targetDate?: string;
  status: GoalStatus;
  iconKey: GoalIconKey;
  priority: number;
  createdAt: string;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  date: string;
  amountPaise: number;
  source: 'daily_surplus' | 'manual';
}

export interface Settings {
  currency: CurrencyCode;
  /** Root font size in px (16 to 20), scales UI via rem */
  textSizePx: number;
  theme: ThemeMode;
  overspendPopupEnabled: boolean;
  overspendIntensity: OverspendIntensity;
  overspendReducesSavings: boolean;
}
