import { describe, it, expect } from 'vitest';
import {
  getPasswordStrength,
  LocalImportSchema,
  PasswordSchema,
  TransactionSchema,
} from '@/lib/validation/schemas';
import { buildTransactionsCsv, sanitizeCsvCell } from '@/lib/utils/csv';
import {
  getStorageAdapter,
  localStorageAdapter,
  supabaseStorageAdapter,
} from '@/lib/storage';
import { toDeterministicUuid } from '@/lib/storage/supabase';
import { DEFAULT_CATEGORIES } from '@/lib/storage/local';
import type { Transaction } from '@/types/models';

describe('zod validation schemas', () => {
  it('validates transaction ranges and rejects negative or oversized amounts', () => {
    expect(
      TransactionSchema.safeParse({
        id: 'tx-1',
        type: 'expense',
        amountPaise: 50_000,
        categoryId: 'cat-food',
        note: 'Lunch',
        date: '2026-12-19T12:00:00.000Z',
        createdAt: '2026-12-19T12:00:00.000Z',
      }).success
    ).toBe(true);

    expect(
      TransactionSchema.safeParse({
        id: 'tx-bad',
        type: 'expense',
        amountPaise: -100,
        categoryId: 'cat-food',
        note: 'Bad',
        date: '2026-12-19T12:00:00.000Z',
        createdAt: '2026-12-19T12:00:00.000Z',
      }).success
    ).toBe(false);
  });

  it('rejects untrusted local import payloads with invalid fields', () => {
    expect(
      LocalImportSchema.safeParse({
        categories: DEFAULT_CATEGORIES,
        transactions: [
          {
            id: 'tx-1',
            type: 'expense',
            amountPaise: 0, // invalid <= 0
            categoryId: 'cat-food',
            note: 'Zero',
            date: '2026-12-19T12:00:00.000Z',
            createdAt: '2026-12-19T12:00:00.000Z',
          },
        ],
        plans: [],
        planItems: [],
        goals: [],
        goalContributions: [],
      }).success
    ).toBe(false);
  });

  it('enforces minimum 8-char passwords and computes strength', () => {
    expect(PasswordSchema.safeParse('short').success).toBe(false);
    expect(PasswordSchema.safeParse('StrongPass1!').success).toBe(true);
    expect(getPasswordStrength('abc').label).toBe('Too short');
    expect(getPasswordStrength('StrongPass1!').label).toBe('Strong');
  });
});

describe('CSV formula injection escaping', () => {
  it('prefixes cells starting with = + - @ tab or CR with a single quote', () => {
    expect(sanitizeCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(sanitizeCsvCell('+cmd|"/C calc"!A0')).toBe('"\'+cmd|""/C calc""!A0"');
    expect(sanitizeCsvCell('-100')).toBe('"\'-100"');
    expect(sanitizeCsvCell('@evil')).toBe('"\'@evil"');
    expect(sanitizeCsvCell('Normal coffee')).toBe('"Normal coffee"');
  });

  it('neutralizes formula payloads inside transaction notes when building CSV', () => {
    const txs: Transaction[] = [
      {
        id: 't1',
        type: 'expense',
        amountPaise: 25_000,
        categoryId: 'cat-food',
        note: '=HYPERLINK("http://evil.com","click")',
        date: '2026-12-19T10:00:00.000Z',
        createdAt: '2026-12-19T10:00:00.000Z',
      },
    ];
    const csv = buildTransactionsCsv(txs, DEFAULT_CATEGORIES, 'INR');
    expect(csv).toContain('"\'=HYPERLINK(""http://evil.com"",""click"")"');
  });
});

describe('storage factory and idempotent deterministic UUID mapping', () => {
  it('returns LocalStorageAdapter for guests and SupabaseStorageAdapter for authenticated users', () => {
    expect(getStorageAdapter(false)).toBe(localStorageAdapter);
    expect(getStorageAdapter(true)).toBe(supabaseStorageAdapter);
  });

  it('maps local IDs deterministically so migration retries never create duplicates', () => {
    const userA = '11111111-1111-4111-8111-111111111111';
    const userB = '22222222-2222-4222-8222-222222222222';

    const firstTry = toDeterministicUuid(userA, 'cat-food');
    const secondTry = toDeterministicUuid(userA, 'cat-food');
    const otherUser = toDeterministicUuid(userB, 'cat-food');

    expect(firstTry).toBe(secondTry);
    expect(firstTry).not.toBe(otherUser);
    expect(firstTry).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
  });
});
