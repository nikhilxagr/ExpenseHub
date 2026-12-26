import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  Coffee,
  Moon,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { formatPaise } from '../../utils/plates';
import { apiClient } from '../../services/apiClient';
import { invalidateAllLedgerQueries } from '../../lib/queryClient';
import type { PublicOverviewPayload } from '../../lib/ledgerQueries';

export interface DayMessSummaryInput {
  breakfastPaise: number;
  breakfastCount: number;
  dinnerPaise: number;
  dinnerCount: number;
  otherPaise: number;
  totalPaise: number;
  mealCount: number;
}

export type MessSettlementInfo = PublicOverviewPayload['messSettlement'];

interface MessRangeSummaryCardProps {
  month: string;
  maxDate: string;
  getDaySummary: (dateStr: string) => DayMessSummaryInput;
  isFixedMode?: boolean;
  isAdmin?: boolean;
  messSettlement?: MessSettlementInfo;
  onChanged?: () => void;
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
  isAdmin = false,
  messSettlement,
  onChanged,
}) => {
  const minDate = `${month}-01`;
  const [yearNum, monthNum] = month.split('-').map(Number);
  const monthEndDate = `${month}-${String(new Date(Date.UTC(yearNum, monthNum, 0)).getUTCDate()).padStart(2, '0')}`;

  const [fromDate, setFromDate] = useState<string>(() =>
    shiftDateWithinMonth(maxDate, -6, minDate, maxDate)
  );
  const [toDate, setToDate] = useState<string>(maxDate);

  const [markOpen, setMarkOpen] = useState(false);
  const [resumeDate, setResumeDate] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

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

  const paidSpans = messSettlement?.paidSpans ?? [];
  const activeFromDate = messSettlement?.activeFromDate;
  const hasActiveRestartPreset =
    paidSpans.length > 0 && Boolean(activeFromDate) && (activeFromDate as string) <= maxDate;

  const dayNum = Number(maxDate.slice(8, 10));
  const weekStartDate = `${month}-${String(Math.floor((dayNum - 1) / 7) * 7 + 1).padStart(2, '0')}`;
  const last7StartDate = shiftDateWithinMonth(maxDate, -6, minDate, maxDate);

  const activePreset = useMemo(() => {
    if (rangeEnd !== maxDate) return null;
    if (hasActiveRestartPreset && activeFromDate && rangeStart === activeFromDate) return 'activeFrom';
    if (rangeStart === minDate) return 'month';
    if (rangeStart === weekStartDate) return 'week';
    if (rangeStart === last7StartDate) return 'last7';
    return null;
  }, [rangeStart, rangeEnd, maxDate, minDate, weekStartDate, last7StartDate, hasActiveRestartPreset, activeFromDate]);

  const applyPreset = (preset: 'activeFrom' | 'week' | 'last7' | 'month') => {
    if (preset === 'activeFrom' && activeFromDate) {
      setFromDate(activeFromDate <= maxDate ? activeFromDate : maxDate);
      setToDate(maxDate);
      return;
    }
    if (preset === 'month') {
      setFromDate(minDate);
      setToDate(maxDate);
      return;
    }
    if (preset === 'last7') {
      setFromDate(last7StartDate);
      setToDate(maxDate);
      return;
    }
    setFromDate(weekStartDate);
    setToDate(maxDate);
  };

  const handleOpenMarkPaid = () => {
    setFeedback(null);
    setResumeDate((prev) => prev || shiftDateWithinMonth(rangeEnd, 1, rangeEnd, monthEndDate));
    setMarkOpen(true);
  };

  const handleSavePaidSpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await apiClient.post(`/admin/mess/periods/${month}/paid-spans`, {
        startDate: rangeStart,
        endDate: rangeEnd,
        resumeDate: resumeDate && resumeDate >= rangeEnd ? resumeDate : null,
        note: note.trim() || undefined,
      });
      setMarkOpen(false);
      setNote('');
      setFeedback({
        type: 'success',
        message: `Marked ${formatShortDate(rangeStart)} – ${formatShortDate(rangeEnd)} as paid.`,
      });
      await invalidateAllLedgerQueries();
      onChanged?.();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to mark range as paid.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveSpan = async (spanId: string) => {
    setFeedback(null);
    try {
      await apiClient.delete(`/admin/mess/periods/${month}/paid-spans/${spanId}`);
      await invalidateAllLedgerQueries();
      onChanged?.();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Unable to remove paid period.',
      });
    }
  };

  const presetButtonClass = (isActive: boolean) =>
    `rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors duration-150 ${
      isActive
        ? 'border-neutral-900 bg-neutral-900 text-white'
        : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100'
    }`;

  return (
    <section
      aria-label="Hostel Mess Date Range Summary"
      className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-6 space-y-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
    >
      {/* Header + Quick Presets */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-700 shrink-0">
              <CalendarRange className="w-4 h-4" strokeWidth={1.5} />
            </span>
            <h2 className="text-base font-semibold text-neutral-900">
              Mess Date Range &amp; Settlement
            </h2>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            {isFixedMode
              ? 'Fixed monthly plan active · showing recorded meal logs in range'
              : 'Pick any date stretch to check meal totals, settled stretches, and active unpaid balance'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasActiveRestartPreset && activeFromDate && (
            <button
              type="button"
              onClick={() => applyPreset('activeFrom')}
              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors duration-150 ${
                activePreset === 'activeFrom'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:opacity-90'
              }`}
            >
              From {formatShortDate(activeFromDate)}
            </button>
          )}
          <button
            type="button"
            onClick={() => applyPreset('last7')}
            className={presetButtonClass(activePreset === 'last7')}
          >
            Last 7 days
          </button>
          <button
            type="button"
            onClick={() => applyPreset('week')}
            className={presetButtonClass(activePreset === 'week')}
          >
            This week
          </button>
          <button
            type="button"
            onClick={() => applyPreset('month')}
            className={presetButtonClass(activePreset === 'month')}
          >
            Full month
          </button>
          {isAdmin && !isFixedMode && (
            <button
              type="button"
              onClick={handleOpenMarkPaid}
              className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-neutral-800 active:scale-[0.98] transition-[background-color,transform] duration-150"
            >
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
              Mark range paid
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs animate-soft-reveal ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-neutral-500 hover:text-neutral-900"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* Clear 3-Step Settlement Strip: Full Month -> Paid -> Active Unpaid */}
      {messSettlement && paidSpans.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-lg border border-neutral-200 bg-white px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] text-neutral-500">Full month mess</div>
                <div className="text-[10px] text-neutral-400">Whole {month} calculation</div>
              </div>
              <span className="text-sm font-semibold font-mono tabular-nums text-neutral-900">
                {formatPaise(messSettlement.totalPaise, messSettlement.totalPaise % 100 !== 0)}
              </span>
            </div>

            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-medium text-emerald-800">Already paid</div>
                <div className="text-[10px] text-emerald-700/80">
                  {paidSpans.length} settled {paidSpans.length === 1 ? 'stretch' : 'stretches'}
                </div>
              </div>
              <span className="text-sm font-semibold font-mono tabular-nums text-emerald-800">
                {formatPaise(messSettlement.paidPaise, messSettlement.paidPaise % 100 !== 0)}
              </span>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-medium text-amber-800">Active balance</div>
                <div className="text-[10px] text-amber-700/85">
                  {hasActiveRestartPreset && activeFromDate
                    ? `Active from ${formatShortDate(activeFromDate)}`
                    : 'Remaining to settle'}
                </div>
              </div>
              <span className="text-sm font-semibold font-mono tabular-nums text-amber-800">
                {formatPaise(messSettlement.remainingPaise, messSettlement.remainingPaise % 100 !== 0)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {paidSpans.map((sp) => (
              <span
                key={sp.spanId}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-medium text-neutral-800 tabular-nums"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" strokeWidth={1.5} />
                <span>
                  {formatShortDate(sp.startDate)} – {formatShortDate(sp.endDate)} ·{' '}
                  {formatPaise(sp.amountPaise, sp.amountPaise % 100 !== 0)}
                  {sp.resumeDate ? ` · Restarted ${formatShortDate(sp.resumeDate)}` : ''}
                </span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveSpan(sp.spanId)}
                    title="Remove paid range"
                    aria-label="Remove paid range"
                    className="ml-0.5 text-neutral-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Admin Inline Mark-Range-Paid Form */}
      {isAdmin && markOpen && (
        <form
          onSubmit={handleSavePaidSpan}
          className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 space-y-3 animate-soft-reveal"
        >
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-neutral-900">
              Mark {formatShortDate(rangeStart)} – {formatShortDate(rangeEnd)} as Paid (
              {formatPaise(summary.totalPaise, summary.totalPaise % 100 !== 0)})
            </div>
            <button
              type="button"
              onClick={() => setMarkOpen(false)}
              className="text-neutral-500 hover:text-neutral-900"
              aria-label="Close"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                Restart meals from date (optional, e.g. returning from home)
              </label>
              <input
                type="date"
                min={rangeEnd}
                max={monthEndDate}
                value={resumeDate}
                onChange={(e) => setResumeDate(e.target.value)}
                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-900 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-neutral-600 mb-1">
                Note (optional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Paid before going home for 5 days"
                className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-900"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setMarkOpen(false)}
              className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-neutral-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Confirm Paid Range'}
            </button>
          </div>
        </form>
      )}

      {/* Clean Date Selector Row */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-end gap-2.5">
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
            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs sm:text-sm font-medium text-neutral-900 tabular-nums focus:outline-none focus:border-neutral-400 transition-colors"
          />
        </div>

        <div className="hidden sm:flex items-center justify-center pb-2.5 text-neutral-400" aria-hidden="true">
          <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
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
            className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs sm:text-sm font-medium text-neutral-900 tabular-nums focus:outline-none focus:border-neutral-400 transition-colors"
          />
        </div>
      </div>

      {/* Selected Range Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                {summary.dayCount} {summary.dayCount === 1 ? 'day' : 'days'} · {summary.mealCount}{' '}
                {summary.mealCount === 1 ? 'meal' : 'meals'}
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
