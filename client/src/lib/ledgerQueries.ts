import { QueryClient } from '@tanstack/react-query';
import { apiClient } from '../services/apiClient';
import { MealDayView } from '../types';
import {
  cacheStorageKey,
  queryKeys,
  readCachedSnapshot,
  writeCachedSnapshot,
} from './queryClient';

export interface PublicOverviewPayload {
  billingPeriod: string;
  isPublished: boolean;
  publishedAt?: string;
  message?: string;
  kpis?: {
    hostelAccommodationChargesPaise: number;
    messExpenditurePaise: number;
    outsideSpendingPaise: number;
    totalRecognizedExpenditurePaise: number;
    monthlyBudgetPaise: number;
    remainingBudgetPaise: number | null;
    budgetUtilizationPct: number;
    isOverBudget: boolean;
    averageDailySpending: {
      amountPaise: number;
      daysElapsed: number;
      daysInMonth: number;
      explanation: string;
    };
    highestSpendingDay: {
      date: string;
      amountPaise: number;
      breakdown: {
        hostelPaise: number;
        messPaise: number;
        outsidePaise: number;
      };
    } | null;
  };
  paymentLedger?: {
    totalChargedPaise?: number;
    totalPaidPaise?: number;
    totalOutstandingPaise?: number;
    hostelStatus?: 'paid' | 'pending' | 'waived';
    messMode: 'fixed' | 'per_meal';
  };
  messSettlement?: {
    totalPaise: number;
    paidPaise: number;
    remainingPaise: number;
    activeFromDate: string;
    paidSpans: Array<{
      spanId: string;
      startDate: string;
      endDate: string;
      resumeDate: string | null;
      amountPaise: number;
      paidAt: string;
      note?: string;
    }>;
  };
  charts?: {
    dailyTrend: Array<{
      date: string;
      hostelPaise: number;
      messPaise: number;
      outsidePaise: number;
      totalPaise: number;
    }>;
    weeklySummary?: Array<{
      weekNumber: number;
      label: string;
      startDate: string;
      endDate: string;
      messPaise?: number;
      outsidePaise?: number;
      totalPaise: number;
    }>;
    outsideCategoryBreakdown: Array<{
      category: string;
      name: string;
      amountPaise: number;
      percentage: number;
      count: number;
    }>;
    momComparison: {
      previousPeriod: string;
      hasPreviousData: boolean;
      currentTotalPaise: number;
      previousTotalPaise: number;
      absoluteChangePaise: number;
      percentageChange: number | null;
    };
  };
  mealBreakdown?: {
    breakfastPaise: number;
    breakfastCount: number;
    lunchPaise: number;
    lunchCount: number;
    snacksPaise: number;
    snacksCount: number;
    dinnerPaise: number;
    dinnerCount: number;
    byDate?: Record<
      string,
      {
        breakfastPaise: number;
        breakfastCount: number;
        dinnerPaise: number;
        dinnerCount: number;
        otherPaise: number;
        otherCount: number;
        totalPaise: number;
        mealCount: number;
      }
    >;
  };
  insights?: string[];
}

export interface MealCalendarPayload {
  month: string;
  today: string;
  days: MealDayView[];
}

export async function fetchPublicOverview(
  period: string,
  isAdmin: boolean
): Promise<PublicOverviewPayload | null> {
  const scope = isAdmin ? 'admin' : 'public';
  const res = await apiClient.get<{ success: boolean; data?: PublicOverviewPayload }>(
    '/public/overview',
    { params: { period } }
  );
  if (res.success && res.data) {
    writeCachedSnapshot(cacheStorageKey(scope, 'overview', period), res.data);
    return res.data;
  }
  return null;
}

export function getInitialPublicOverview(period: string, isAdmin: boolean) {
  const scope = isAdmin ? 'admin' : 'public';
  return readCachedSnapshot<PublicOverviewPayload>(
    cacheStorageKey(scope, 'overview', period)
  );
}

export async function fetchMealCalendar(
  month: string,
  isAdmin: boolean
): Promise<MealCalendarPayload> {
  const scope = isAdmin ? 'admin' : 'public';
  const res = await apiClient.get<{
    success: boolean;
    data: MealCalendarPayload;
  }>(`/meal-days/calendar/${month}`);
  if (res.success && res.data) {
    writeCachedSnapshot(cacheStorageKey(scope, 'calendar', month), res.data);
    return res.data;
  }
  throw new Error('Unable to load meal calendar.');
}

export function getInitialMealCalendar(month: string, isAdmin: boolean) {
  const scope = isAdmin ? 'admin' : 'public';
  return readCachedSnapshot<MealCalendarPayload>(
    cacheStorageKey(scope, 'calendar', month)
  );
}

/**
 * Grouped parallel background job to warm Overview, Meal Calendar, and Admin meals in one wave.
 */
export async function warmLedgerWorkspace(
  qc: QueryClient,
  period: string,
  isAdmin: boolean
): Promise<void> {
  const cachedOverview = getInitialPublicOverview(period, isAdmin);
  const cachedCal = getInitialMealCalendar(period, isAdmin);

  const jobs: Array<Promise<unknown>> = [
    qc.prefetchQuery({
      queryKey: queryKeys.publicOverview(period, isAdmin),
      queryFn: () => fetchPublicOverview(period, isAdmin),
      ...(cachedOverview
        ? { initialData: cachedOverview.data, initialDataUpdatedAt: cachedOverview.updatedAt }
        : {}),
    }),
    qc.prefetchQuery({
      queryKey: queryKeys.mealCalendar(period, isAdmin),
      queryFn: () => fetchMealCalendar(period, isAdmin),
      ...(cachedCal
        ? { initialData: cachedCal.data, initialDataUpdatedAt: cachedCal.updatedAt }
        : {}),
    }),
  ];

  if (isAdmin) {
    jobs.push(
      qc.prefetchQuery({
        queryKey: queryKeys.adminMeals(period),
        queryFn: async () => {
          const res = await apiClient.get<{ success: boolean; data: { records: unknown[] } }>(
            `/admin/mess/meals?billingPeriod=${period}`
          );
          return res.data?.records ?? [];
        },
      })
    );
  }

  await Promise.allSettled(jobs);
}

/**
 * Grouped parallel refresh across Overview + Calendar + Admin views so a single Refresh
 * synchronizes every open section cleanly without waterfall requests.
 */
export async function refreshLedgerGroup(
  qc: QueryClient,
  period: string,
  isAdmin: boolean
): Promise<void> {
  const jobs: Array<Promise<unknown>> = [
    qc.invalidateQueries({ queryKey: queryKeys.publicOverview(period, isAdmin) }),
    qc.invalidateQueries({ queryKey: queryKeys.mealCalendar(period, isAdmin) }),
  ];

  if (isAdmin) {
    jobs.push(
      qc.invalidateQueries({ queryKey: queryKeys.adminMeals(period) }),
      qc.invalidateQueries({ queryKey: queryKeys.adminAnalytics(period) })
    );
  }

  await Promise.allSettled(jobs);
}
