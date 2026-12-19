'use client';

import { useEffect } from 'react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';

export function ThemeAndFontSync() {
  const initialized = usePocketwiseStore((s) => s.initialized);
  const init = usePocketwiseStore((s) => s.init);
  const settings = usePocketwiseStore((s) => s.settings);

  useEffect(() => {
    if (!initialized) {
      void init();
    }
  }, [initialized, init]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = `${settings.textSizePx}px`;
  }, [settings.textSizePx]);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  return null;
}
