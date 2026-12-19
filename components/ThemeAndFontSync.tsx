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
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    function applyTheme() {
      const isDark =
        settings.theme === 'dark' ||
        (settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', isDark);
    }

    applyTheme();
    if (settings.theme === 'system') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [settings.theme]);

  return null;
}
