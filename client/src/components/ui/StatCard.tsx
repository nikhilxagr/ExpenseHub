import React from 'react';
import { CurrencyDisplay } from './CurrencyDisplay';
import { StatusBadge, BadgeVariant } from './StatusBadge';

interface StatCardProps {
  title: string;
  amount: number;
  subtitle?: string;
  icon: React.ReactNode;
  iconBgColor?: string;
  statusBadge?: {
    text: string;
    variant: BadgeVariant;
  };
  highlight?: boolean;
  alert?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  amount,
  subtitle,
  icon,
  iconBgColor = 'bg-neutral-100 text-neutral-700 border border-neutral-200',
  statusBadge,
  highlight = false,
  alert = false,
}) => {
  let cardStyles =
    'bg-white border border-neutral-200 hover:border-neutral-300 shadow-[0_1px_2px_rgba(0,0,0,0.03)]';
  if (highlight) {
    cardStyles =
      'bg-neutral-50 border border-neutral-300 hover:border-neutral-400 shadow-[0_1px_3px_rgba(0,0,0,0.05)] ring-1 ring-inset ring-neutral-900/5';
  } else if (alert) {
    cardStyles = 'bg-rose-50/70 border border-rose-200';
  }

  return (
    <div
      className={`group relative p-5 rounded-2xl transition-[border-color,background-color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${cardStyles}`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-medium text-neutral-600 truncate">
          {title}
        </span>
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 ${iconBgColor}`}
        >
          {icon}
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-2 mb-2">
        <CurrencyDisplay amount={amount} size="xl" className="text-neutral-900" />
        {statusBadge && (
          <StatusBadge status={statusBadge.text} variant={statusBadge.variant} />
        )}
      </div>

      {subtitle && (
        <p className="text-xs text-neutral-500 truncate leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
};
