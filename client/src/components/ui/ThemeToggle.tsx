import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className={`relative inline-flex items-center justify-center rounded-xl border border-neutral-200 bg-white w-9 h-9 text-neutral-700 hover:text-neutral-900 hover:bg-neutral-100 active:scale-95 transition-[background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      <Sun
        className={`w-4 h-4 absolute transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark
            ? 'rotate-0 scale-100 opacity-100'
            : '-rotate-90 scale-0 opacity-0'
        }`}
        strokeWidth={1.5}
      />
      <Moon
        className={`w-4 h-4 absolute transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark
            ? 'rotate-90 scale-0 opacity-0'
            : 'rotate-0 scale-100 opacity-100'
        }`}
        strokeWidth={1.5}
      />
    </button>
  );
};
