export {
  getStorageAdapter,
  localStorageAdapter,
  supabaseStorageAdapter,
} from './factory';

import { localStorageAdapter } from './factory';
import type { StorageAdapter } from './types';

export const storage: StorageAdapter = localStorageAdapter;
