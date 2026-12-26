import React, { useEffect, useMemo, useState } from 'react';
import { CalendarRange, Coffee, Moon, UtensilsCrossed } from 'lucide-react';
import { formatPaise } from '../../utils/plates';

export interface DayMessSummaryInput {
  breakfastPaise: number;
  breakfastCount: number;
  dinnerPaise: number;
  dinnerCount: number;
  otherPaise: number;
  totalPaise: number;
  mealCount: number;
}

interface MessRangeSummaryCardProps {
  month: string;
  maxDate: string;
  getDaySummary: (dateStr: string) => DayMessSummaryInput;
  isFixedMode?: boolean;
}

function shiftDateWithinMonth(dateStr: string, deltaDays: number, minDate: string, maxDate: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().slice(0, 10);
  if (shifted < minDate) return minDate;
  if (shifted > maxDate) return maxDate;
  return shifted;
}

function formatShortDate(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return dateStr;
  return new Date(`${dateStr}T00:00:00Z`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  });
}

function iterateDates(startDate: string, endDate: string): string[] {
  const result: string[] = [];
  let cursor = startDate;
  let guard = 0;
  while (cursor <= endDate && guard < 35) {
    result.push(cursor);
    const [y, m, d] = cursor.split('-').map(Number);
    cursor = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
    guard += 1;
  }
  return result;
}

export const MessRangeSummaryCard: React.FC<MessRangeSummaryCardProps> = ({
  month,
  maxDate,
  getDaySummary,
  isFixedMode = false,
}) => {
  const minDate = `${month}-01`;
  const [fromDate, setFromDate] = useState<string>(() =>
    shiftDateWithinMonth(maxDate, -6, minDate, maxDate)
  );
  const [toDate, setToDate] = useState<string>(maxDate);

  // Keep selected range clamped cleanly when month or today changes
  useEffect(() => {
    setFromDate((prev) => (prev < minDate || prev > maxDate ? minDate : prev));
    setToDate((prev) => (prev < minDate || prev > maxDate ? maxDate : prev));
  }, [minDate, maxDate]);

  const [rangeStart, rangeEnd] = fromDate <= toDate ? [fromDate, toDate] : [toDate, fromDate];

  const summary = useMemo(() => {
    const dates = iterateDates(rangeStart, rangeEnd);
    let totalPaise = 0;
    let breakfastPaise = 0;
    let breakfastCount = 0;
    let dinnerPaise = 0;
    let dinnerCount = 0;
    let mealCount = 0;

    for (const dt of dates) {
      const s = getDaySummary(dt);
      totalPaise += s.totalPaise;
      breakfastPaise += s.breakfastPaise;
      breakfastCount += s.breakfastCount;
      dinnerPaise += s.dinnerPaise;
      dinnerCount += s.dinnerCount;
      mealCount += s.mealCount;
    }

    return {
      dayCount: dates.length,
      totalPaise,
      breakfastPaise,
      breakfastCount,
      dinnerPaise,
      dinnerCount,
      mealCount,
    };
  }, [rangeStart, rangeEnd, getDaySummary]);

  const applyPreset = (preset: 'week' | 'last7' | 'month') => {
    if (preset === 'month') {
      setFromDate(minDate);
      setToDate(maxDate);
      return;
    }
    if (preset === 'last7') {
      setFromDate(shiftDateWithinMonth(maxDate, -6, minDate, maxDate));
      setToDate(maxDate);
      return;
    }
    const dayNum = Number(maxDate.slice(8, 10));
    const weekStartDay = Math.floor((dayNum - 1) / 7) * 7 + 1;
    setFromDate(`${month}-${String(weekStartDay).padStart(2, '0')}`);
    setToDate(maxDate);
  };

  return (
    <section
      aria-label="Hostel Mess Date Range Summary"
      className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CalendarRange className="w-4 h-4 text-neutral-700" strokeWidth={1.5} />
            <h2 className="text-base font-semibold text-neutral-900">
              Mess Expense by Date Range
            </h2>
          </div>
          <p className="text-xs text-neutral-500 mt-0.5">
            {isFixedMode
              ? 'Fixed monthly plan active · showing recorded meal logs in range'
              : 'Pick any start and end date to check total hostel mess spending'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset('last7')}
            className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 transition-colors"
          >
            Last 7 days
          </button>
          <button
            type="button"
            onClick={() => applyPreset('week')}
            className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 transition-colors"
          >
            This week
          </button>
          <button
            type="button"
            onClick={() => applyPreset('month')}
            className="rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-700 hover:bg-neutral-100 transition-colors"
          >
            Full month
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor={`mess-range-from-${month}`}
            className="block text-[11px] font-medium text-neutral-500 mb-1"
          >
            From date
          </label>
          <input
            id={`mess-range-from-${month}`}
            type="date"
            min={minDate}
            max={maxDate}
            value={fromDate}
            onChange={(e) => {
              if (e.target.value) setFromDate(e.target.value);
            }}
            className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs sm:text-sm font-medium text-neutral-900 tabular-nums focus:outline-none focus:border-neutral-400"
          />
        </div>

        <div>
          <label
            htmlFor={`mess-range-to-${month}`}
            className="block text-[11px] font-medium text-neutral-500 mb-1"
          >
            To date
          </label>
          <input
            id={`mess-range-to-${month}`}
            type="date"
            min={minDate}
            max={maxDate}
            value={toDate}
            onChange={(e) => {
              if (e.target.value) setToDate(e.target.value);
            }}
            className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs sm:text-sm font-medium text-neutral-900 tabular-nums focus:outline-none focus:border-neutral-400"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-white/80 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
              <UtensilsCrossed className="w-4 h-4" strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-medium text-neutral-900 truncate">
                {formatShortDate(rangeStart)} – {formatShortDate(rangeEnd)}
              </div>
              <div className="text-[11px] text-neutral-600 tabular-nums">
                {summary.dayCount} {summary.dayCount === 1 ? 'day' : 'days'} · {summary.mealCount} meals
              </div>
            </div>
          </div>
          <span className="text-base sm:text-lg font-semibold font-mono tabular-nums text-emerald-800 shrink-0">
            {formatPaise(summary.totalPaise, summary.totalPaise % 100 !== 0)}
          </span>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center shrink-0">
              <Coffee className="w-4 h-4" strokeWidth={1.5} />
            </span>
            <div>
              <div className="text-xs font-medium text-neutral-900">Breakfast</div>
              <div className="text-[11px] text-neutral-500 tabular-nums">
                {summary.breakfastCount} {summary.breakfastCount === 1 ? 'meal' : 'meals'}
              </div>
            </div>
          </div>
          <span className="text-sm font-semibold font-mono tabular-nums text-neutral-900">
            {formatPaise(summary.breakfastPaise, summary.breakfastPaise % 100 !== 0)}
          </span>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-neutral-100 text-neutral-800 border border-neutral-200 flex items-center justify-center shrink-0">
              <Moon className="w-4 h-4" strokeWidth={1.5} />
            </span>
            <div>
              <div className="text-xs font-medium text-neutral-900">Dinner</div>
              <div className="text-[11px] text-neutral-500 tabular-nums">
                {summary.dinnerCount} {summary.dinnerCount === 1 ? 'meal' : 'meals'}
              </div>
            </div>
          </div>
          <span className="text-sm font-semibold font-mono tabular-nums text-neutral-900">
            {formatPaise(summary.dinnerPaise, summary.dinnerPaise % 100 !== 0)}
          </span>
        </div>
      </div>
    </section>
  );
};
