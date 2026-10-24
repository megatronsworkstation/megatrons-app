'use client';

import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';

const THEME_STORAGE_KEY = 'megatrons-theme';

function subscribeToThemeChanges(onChange: () => void) {
  window.addEventListener('megatrons-theme-change', onChange);
  return () => window.removeEventListener('megatrons-theme-change', onChange);
}

function getIsDark() {
  return document.documentElement.dataset.theme !== 'light';
}

function getServerIsDark() {
  return true;
}

export function ThemeToggle() {
  const isDark = useSyncExternalStore(subscribeToThemeChanges, getIsDark, getServerIsDark);

  const toggleTheme = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    document.documentElement.dataset.theme = nextTheme;
    document.documentElement.style.colorScheme = nextTheme;
    window.dispatchEvent(new Event('megatrons-theme-change'));

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (error) {
      console.error('Failed to save the theme preference.', error);
    }
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={`Dark mode ${isDark ? 'on' : 'off'}. Switch to ${isDark ? 'light' : 'dark'} mode.`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      onClick={toggleTheme}
      className="theme-switch relative flex h-8 w-14 shrink-0 items-center rounded-full border p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full bg-[#52D06D] text-[#1A2E22] shadow transition-transform duration-200 ${
          isDark ? 'translate-x-[22px]' : 'translate-x-0'
        }`}
      >
        {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
      </span>
    </button>
  );
}
