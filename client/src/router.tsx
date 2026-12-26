import React, { Suspense } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { PublicLayout } from './components/layout/PublicLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { useAuth } from './context/AuthContext';

// Clean skeleton fallback for asynchronous route chunk loading
const RouteLoadingFallback: React.FC = () => (
  <div className="w-full space-y-5 p-2 sm:p-4 animate-pulse" aria-busy="true" aria-label="Loading module">
    <div className="space-y-2 pb-4 border-b border-neutral-200">
      <div className="h-7 w-48 rounded-lg bg-neutral-200" />
      <div className="h-3.5 w-72 rounded bg-neutral-200/70" />
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map((idx) => (
        <div key={idx} className="h-28 rounded-xl border border-neutral-200 bg-white p-4 space-y-3">
          <div className="h-3 w-24 rounded bg-neutral-200" />
          <div className="h-6 w-20 rounded bg-neutral-200" />
          <div className="h-2.5 w-32 rounded bg-neutral-200/70" />
        </div>
      ))}
    </div>
    <div className="h-56 rounded-2xl border border-neutral-200 bg-white" />
  </div>
);

// Lazy Loaded Public Pages
const PublicDashboardPage = React.lazy(() => import('./pages/PublicDashboardPage').then((m) => ({ default: m.PublicDashboardPage })));
const PublicReportsPage = React.lazy(() => import('./pages/PublicReportsPage').then((m) => ({ default: m.PublicReportsPage })));
const AdminLoginPage = React.lazy(() => import('./pages/auth/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })));
const UnauthorizedPage = React.lazy(() => import('./pages/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage })));
const NotFoundPage = React.lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const CalendarPage = React.lazy(() => import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage })));
const RoomFeesPage = React.lazy(() => import('./pages/RoomFeesPage').then((m) => ({ default: m.RoomFeesPage })));
const SharedExpensesPage = React.lazy(() => import('./pages/SharedExpensesPage').then((m) => ({ default: m.SharedExpensesPage })));
const MyStayPage = React.lazy(() => import('./pages/MyStayPage').then((m) => ({ default: m.MyStayPage })));
const PaymentsPage = React.lazy(() => import('./pages/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));

// Lazy Loaded Super Admin Domain Pages (Isolated Chunks)
const AdminDashboardPage = React.lazy(() => import('./pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const HostelFeeManagementPage = React.lazy(() => import('./pages/admin/HostelFeeManagementPage').then((m) => ({ default: m.HostelFeeManagementPage })));
const MessManagementPage = React.lazy(() => import('./pages/admin/MessManagementPage').then((m) => ({ default: m.MessManagementPage })));
const OutsideSpendingPage = React.lazy(() => import('./pages/admin/OutsideSpendingPage').then((m) => ({ default: m.OutsideSpendingPage })));
const AdminReportsPage = React.lazy(() => import('./pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage })));
const UserManagementPage = React.lazy(() => import('./pages/admin/UserManagementPage').then((m) => ({ default: m.UserManagementPage })));
const AuditLogsPage = React.lazy(() => import('./pages/admin/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })));
const SettingsPage = React.lazy(() => import('./pages/admin/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AdminStaysPage = React.lazy(() => import('./pages/admin/AdminStaysPage').then((m) => ({ default: m.AdminStaysPage })));

// Only Admin login is permitted for protected routes
const AdminGuard: React.FC = () => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#fafafa] flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-neutral-900 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};

export const router = createBrowserRouter([
  // Public User View & Admin Login Routes wrapped in PublicLayout
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <Suspense fallback={<RouteLoadingFallback />}><PublicDashboardPage /></Suspense> },
      { path: 'dashboard', element: <Navigate to="/" replace /> },
      { path: 'calendar', element: <Suspense fallback={<RouteLoadingFallback />}><CalendarPage /></Suspense> },
      {
        element: <AdminGuard />,
        children: [
          { path: 'payments', element: <Suspense fallback={<RouteLoadingFallback />}><PaymentsPage /></Suspense> },
          { path: 'reports', element: <Suspense fallback={<RouteLoadingFallback />}><PublicReportsPage /></Suspense> },
          { path: 'room-fees', element: <Suspense fallback={<RouteLoadingFallback />}><RoomFeesPage /></Suspense> },
          { path: 'expenses', element: <Suspense fallback={<RouteLoadingFallback />}><SharedExpensesPage /></Suspense> },
          { path: 'my-stay', element: <Suspense fallback={<RouteLoadingFallback />}><MyStayPage /></Suspense> },
        ],
      },
      { path: 'login', element: <Navigate to="/admin/login" replace /> },
      { path: 'signup', element: <Navigate to="/admin/login" replace /> },
      { path: 'admin/login', element: <Suspense fallback={<RouteLoadingFallback />}><AdminLoginPage /></Suspense> },
      { path: 'unauthorized', element: <Suspense fallback={<RouteLoadingFallback />}><UnauthorizedPage /></Suspense> },
      { path: '*', element: <Suspense fallback={<RouteLoadingFallback />}><NotFoundPage /></Suspense> },
    ],
  },

  // Admin Routes wrapped in AdminGuard & AdminLayout (Route-Level Code Splitting)
  {
    path: '/admin',
    element: <AdminGuard />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Suspense fallback={<RouteLoadingFallback />}><AdminDashboardPage /></Suspense> },
          { path: 'hostel-fees', element: <Suspense fallback={<RouteLoadingFallback />}><HostelFeeManagementPage /></Suspense> },
          { path: 'mess', element: <Suspense fallback={<RouteLoadingFallback />}><MessManagementPage /></Suspense> },
          { path: 'expenses', element: <Suspense fallback={<RouteLoadingFallback />}><OutsideSpendingPage /></Suspense> },
          { path: 'budgets', element: <Navigate to="/admin" replace /> },
          { path: 'reports', element: <Suspense fallback={<RouteLoadingFallback />}><AdminReportsPage /></Suspense> },
          { path: 'stays', element: <Suspense fallback={<RouteLoadingFallback />}><AdminStaysPage /></Suspense> },
          { path: 'users', element: <Suspense fallback={<RouteLoadingFallback />}><UserManagementPage /></Suspense> },
          { path: 'audit-logs', element: <Suspense fallback={<RouteLoadingFallback />}><AuditLogsPage /></Suspense> },
          { path: 'settings', element: <Suspense fallback={<RouteLoadingFallback />}><SettingsPage /></Suspense> },
        ],
      },
    ],
  },
]);
