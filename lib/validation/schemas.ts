import { z } from 'zod';

export const MAX_PAISE = 100_000_000_000; // ₹100 crore in paise

export const CategoryIconSchema = z.enum([
  'GasPump',
  'Coffee',
  'ShoppingBag',
  'ShoppingCart',
  'Receipt',
  'AirplaneTilt',
  'Heart',
  'Money',
  'PiggyBank',
  'House',
  'Tag',
]);

export const GoalIconSchema = z.enum([
  'DeviceMobile',
  'AirplaneTilt',
  'House',
  'Car',
  'GraduationCap',
  'Heart',
  'PiggyBank',
  'Target',
]);

export const CategorySchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(40),
  icon: CategoryIconSchema,
  isCustom: z.boolean(),
});

export const TransactionSchema = z.object({
  id: z.string().min(1).max(100),
  type: z.enum(['expense', 'income']),
  amountPaise: z.number().int().positive().max(MAX_PAISE),
  categoryId: z.string().min(1).max(100),
  note: z.string().max(200),
  date: z.string().datetime({ offset: true }).or(z.string().min(10).max(40)),
  createdAt: z.string().min(10).max(40),
});

export const MonthlyPlanSchema = z.object({
  id: z.string().min(1).max(100),
  month: z.string().regex(/^\d{4}-\d{2}$/),
  incomeAmountPaise: z.number().int().min(0).max(MAX_PAISE),
  incomeSource: z.enum(['auto', 'manual']),
  createdAt: z.string().min(10).max(40),
});

export const PlanItemSchema = z.object({
  id: z.string().min(1).max(100),
  planId: z.string().min(1).max(100),
  categoryId: z.string().min(1).max(100),
  type: z.enum(['savings', 'fixed', 'spending']),
  amountPaise: z.number().int().positive().max(MAX_PAISE),
  dailyLimitPaise: z.number().int().positive().max(MAX_PAISE).optional(),
});

export const GoalSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(80),
  targetAmountPaise: z.number().int().positive().max(MAX_PAISE),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  status: z.enum(['active', 'achieved', 'paused']),
  iconKey: GoalIconSchema,
  priority: z.number().int().min(1).max(1000),
  createdAt: z.string().min(10).max(40),
});

export const GoalContributionSchema = z.object({
  id: z.string().min(1).max(100),
  goalId: z.string().min(1).max(100),
  date: z.string().min(10).max(40),
  amountPaise: z.number().int().positive().max(MAX_PAISE),
  source: z.enum(['daily_surplus', 'manual']),
});

export const SettingsSchema = z.object({
  currency: z.enum(['INR', 'USD', 'EUR', 'GBP']),
  textSizePx: z.number().int().min(16).max(20),
  theme: z.enum(['light', 'dark', 'system']),
  overspendPopupEnabled: z.boolean(),
  overspendIntensity: z.enum(['full', 'gentle']),
  overspendReducesSavings: z.boolean(),
});

export const LocalImportSchema = z.object({
  categories: z.array(CategorySchema).max(200),
  transactions: z.array(TransactionSchema).max(10000),
  plans: z.array(MonthlyPlanSchema).max(120),
  planItems: z.array(PlanItemSchema).max(2000),
  goals: z.array(GoalSchema).max(100),
  goalContributions: z.array(GoalContributionSchema).max(5000),
  settings: SettingsSchema.optional(),
});

export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password is too long.');

export function getPasswordStrength(password: string): {
  label: 'Too short' | 'Fair' | 'Good' | 'Strong';
  score: 0 | 1 | 2 | 3;
} {
  if (password.length < 8) return { label: 'Too short', score: 0 };
  let points = 0;
  if (password.length >= 10) points += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) points += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) points += 1;

  if (points <= 1) return { label: 'Fair', score: 1 };
  if (points === 2) return { label: 'Good', score: 2 };
  return { label: 'Strong', score: 3 };
}
