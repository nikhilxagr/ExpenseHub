import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

type CelestialPhase = 'idle' | 'sunrise' | 'sunset';

export const ThemeToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const prevThemeRef = useRef(resolvedTheme);
  const timerRef = useRef<number | null>(null);
  const [phase, setPhase] = useState<CelestialPhase>('idle');

  useLayoutEffect(() => {
    const prev = prevThemeRef.current;
    if (prev !== resolvedTheme) {
      prevThemeRef.current = resolvedTheme;
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        setPhase('idle');
        return;
      }
      setPhase(resolvedTheme === 'dark' ? 'sunset' : 'sunrise');
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setPhase('idle');
        timerRef.current = null;
      }, 660);
    }
  }, [resolvedTheme]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTheme(isDark ? 'light' : 'dark', {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  const sunClass =
    phase === 'sunset'
      ? 'animate-celestial-set'
      : phase === 'sunrise'
      ? 'animate-celestial-rise'
      : isDark
      ? 'opacity-0 translate-y-4 scale-75'
      : 'opacity-100 -translate-y-0.5 scale-100';

  const moonClass =
    phase === 'sunrise'
      ? 'animate-celestial-set'
      : phase === 'sunset'
      ? 'animate-celestial-rise'
      : isDark
      ? 'opacity-100 -translate-y-0.5 scale-100'
      : 'opacity-0 translate-y-4 scale-75';

  return (
    <button
      type="button"
      onClick={handleToggle}
      title={isDark ? 'Switch to light mode (Sunrise)' : 'Switch to dark mode (Sunset)'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className={`group relative inline-flex items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-white w-9 h-9 text-neutral-700 hover:text-neutral-900 hover:bg-neutral-100 active:scale-95 transition-[background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
    >
      {/* Subtle quiet stars only in night state */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-1.5 left-1.5 h-0.5 w-0.5 rounded-full bg-neutral-400 transition-opacity duration-300 ${
          phase === 'sunset'
            ? 'animate-stars-in'
            : isDark && phase !== 'sunrise'
            ? 'opacity-80'
            : 'opacity-0'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-2 right-1.5 h-0.5 w-0.5 rounded-full bg-neutral-400 transition-opacity duration-300 ${
          phase === 'sunset'
            ? 'animate-stars-in'
            : isDark && phase !== 'sunrise'
            ? 'opacity-65'
            : 'opacity-0'
        }`}
      />

      {/* Dawn / dusk horizon glint active strictly during click transition */}
      {phase !== 'idle' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 inset-x-1 h-2 bg-gradient-to-t from-amber-500/20 to-transparent animate-horizon-warmth"
        />
      )}

      {/* Celestial Sun (day sky above horizon) */}
      <Sun
        aria-hidden="true"
        className={`pointer-events-none w-4 h-4 absolute text-amber-600 ${sunClass}`}
        strokeWidth={1.5}
      />

      {/* Celestial Moon (night sky above horizon) */}
      <Moon
        aria-hidden="true"
        className={`pointer-events-none w-3.5 h-3.5 absolute text-neutral-700 dark:text-neutral-200 ${moonClass}`}
        strokeWidth={1.5}
      />

      {/* Horizon hairline */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-2 inset-x-1.5 h-px transition-colors duration-300 ${
          phase !== 'idle'
            ? 'bg-amber-500/75 dark:bg-amber-400/65'
            : 'bg-neutral-300 dark:bg-white/20'
        }`}
      />
    </button>
  );
};
