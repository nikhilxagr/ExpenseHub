import React, { Suspense, useEffect, useRef, useState } from 'react';

interface ChartSkeletonProps {
  heightClass?: string;
}

export const ChartSkeleton: React.FC<ChartSkeletonProps> = ({ heightClass = 'h-64' }) => (
  <div
    aria-hidden="true"
    className={`w-full ${heightClass} rounded-xl border border-neutral-200 bg-neutral-50 p-4 flex flex-col justify-between animate-pulse`}
  >
    <div className="space-y-2">
      <div className="h-3 w-32 rounded bg-neutral-200" />
      <div className="h-2.5 w-48 rounded bg-neutral-200/70" />
    </div>
    <div className="grid grid-cols-6 items-end gap-2 h-32 pt-4">
      <div className="h-12 rounded bg-neutral-200/80" />
      <div className="h-20 rounded bg-neutral-200/80" />
      <div className="h-16 rounded bg-neutral-200/80" />
      <div className="h-24 rounded bg-neutral-200/80" />
      <div className="h-14 rounded bg-neutral-200/80" />
      <div className="h-20 rounded bg-neutral-200/80" />
    </div>
  </div>
);

interface LazySectionProps {
  children: React.ReactNode;
  minHeightClass?: string;
  rootMargin?: string;
}

/**
 * Defers rendering heavy subtrees (e.g., Recharts bundles) until near the viewport.
 */
export const LazySection: React.FC<LazySectionProps> = ({
  children,
  minHeightClass = 'h-64',
  rootMargin = '180px',
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (visible) return;
    const node = hostRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible, rootMargin]);

  return (
    <div ref={hostRef}>
      {visible ? (
        <Suspense fallback={<ChartSkeleton heightClass={minHeightClass} />}>
          <div className="animate-soft-reveal">{children}</div>
        </Suspense>
      ) : (
        <ChartSkeleton heightClass={minHeightClass} />
      )}
    </div>
  );
};
