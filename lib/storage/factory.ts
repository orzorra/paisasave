import { LocalStorageAdapter } from './local';
import { SupabaseStorageAdapter } from './supabase';
import type { StorageAdapter } from './types';

export const localStorageAdapter = new LocalStorageAdapter();
export const supabaseStorageAdapter = new SupabaseStorageAdapter();

export function getStorageAdapter(isAuthenticated: boolean): StorageAdapter {
  return isAuthenticated ? supabaseStorageAdapter : localStorageAdapter;
}
