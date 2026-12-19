import type { Category, TransactionType } from '@/types/models';
import { MAX_AMOUNT_PAISE } from '@/lib/utils/money';

export interface ParsedQuickAdd {
  categoryId: string;
  amountPaise: number;
  note: string;
  type: TransactionType;
}

export type QuickAddResult =
  | { ok: true; data: ParsedQuickAdd }
  | { ok: false; error: string };

const CATEGORY_ALIASES: Record<string, string[]> = {
  Petrol: ['petrol', 'fuel', 'diesel', 'gas', 'indianoil', 'hp', 'shell'],
  Food: ['food', 'coffee', 'tea', 'chai', 'lunch', 'dinner', 'breakfast', 'dosa', 'snack', 'cafe', 'restaurant', 'zomato', 'swiggy'],
  Groceries: ['groceries', 'grocery', 'milk', 'veg', 'vegetables', 'fruits', 'supermarket', 'blinkit', 'zepto', 'bigbasket'],
  Shopping: ['shopping', 'clothes', 'shoes', 'amazon', 'flipkart', 'myntra', 'mall', 'gift'],
  Bills: ['bills', 'bill', 'electricity', 'water', 'wifi', 'internet', 'recharge', 'rent', 'phone', 'broadband'],
  Travel: ['travel', 'uber', 'ola', 'auto', 'cab', 'metro', 'bus', 'train', 'flight', 'ticket'],
  Health: ['health', 'medicine', 'pharmacy', 'doctor', 'clinic', 'gym', 'hospital'],
  Salary: ['salary', 'income', 'retainer', 'freelance', 'bonus', 'payout'],
};

function matchCategory(
  words: string[],
  categories: Category[]
): { category: Category; matchedWord?: string } {
  const lowerWords = words.map((w) => w.toLowerCase());

  // 1. Direct exact match against any category name (including custom categories)
  for (const word of lowerWords) {
    const exact = categories.find((c) => c.name.toLowerCase() === word);
    if (exact) return { category: exact, matchedWord: word };
  }

  // 2. Prefix match against category names
  for (const word of lowerWords) {
    if (word.length < 3) continue;
    const prefix = categories.find((c) =>
      c.name.toLowerCase().startsWith(word)
    );
    if (prefix) return { category: prefix, matchedWord: word };
  }

  // 3. Alias match
  for (const word of lowerWords) {
    for (const [catName, aliases] of Object.entries(CATEGORY_ALIASES)) {
      if (aliases.includes(word)) {
        const found = categories.find(
          (c) => c.name.toLowerCase() === catName.toLowerCase()
        );
        if (found) return { category: found, matchedWord: word };
      }
    }
  }

  // Fallback to "Other" or first available category
  const other =
    categories.find((c) => c.name.toLowerCase() === 'other') ?? categories[0];
  return { category: other };
}

export function parseQuickAdd(
  rawInput: string,
  categories: Category[]
): QuickAddResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Type something like "petrol 500" first.' };
  }

  if (categories.length === 0) {
    return { ok: false, error: 'No categories available.' };
  }

  // Check for explicit + prefix or "in " prefix for income
  const hasPlusPrefix = /(?:^|\s)\+\d/.test(trimmed);
  const tokens = trimmed.split(/\s+/);

  let amountTokenIndex = -1;
  let amountValue = 0;

  for (let i = 0; i < tokens.length; i++) {
    const cleaned = tokens[i].replace(/^[+₹$€£]+/, '').replace(/,/g, '');
    if (/^-?\d+(\.\d{1,2})?$/.test(cleaned)) {
      const parsed = Number(cleaned);
      if (parsed <= 0) {
        return { ok: false, error: 'Amount must be greater than zero.' };
      }
      amountTokenIndex = i;
      amountValue = parsed;
      break;
    }
  }

  if (amountTokenIndex === -1) {
    return {
      ok: false,
      error: 'Include an amount, for example: "petrol 500" or "coffee 180".',
    };
  }

  const amountPaise = Math.round(amountValue * 100);
  if (amountPaise > MAX_AMOUNT_PAISE) {
    return { ok: false, error: 'Amount exceeds the maximum limit.' };
  }

  const labelTokens = tokens.filter((_, idx) => idx !== amountTokenIndex);
  if (labelTokens.length === 0) {
    return {
      ok: false,
      error: 'Include a category or note, for example: "petrol 500".',
    };
  }

  const { category } = matchCategory(labelTokens, categories);
  const type: TransactionType =
    hasPlusPrefix || category.name.toLowerCase() === 'salary'
      ? 'income'
      : 'expense';

  const noteRaw = labelTokens.join(' ');
  const note = noteRaw.charAt(0).toUpperCase() + noteRaw.slice(1);

  return {
    ok: true,
    data: {
      categoryId: category.id,
      amountPaise,
      note,
      type,
    },
  };
}
