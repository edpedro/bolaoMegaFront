import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/app-shell';
import { AdminAiGamesPage } from '@/pages/admin/admin-ai-games-page';
import { AdminAuditPage } from '@/pages/admin/admin-audit-page';
import { AdminContestsPage } from '@/pages/admin/admin-contests-page';
import { AdminDashboardPage } from '@/pages/admin/admin-dashboard-page';
import { AdminPaymentsPage } from '@/pages/admin/admin-payments-page';
import { AdminSettingsPage } from '@/pages/admin/admin-settings-page';
import { AdminStatisticsPage } from '@/pages/admin/admin-statistics-page';
import { AdminUserDetailPage } from '@/pages/admin/admin-user-detail-page';
import { AdminUsersPage } from '@/pages/admin/admin-users-page';
import { CpfCheckPage } from '@/pages/auth/cpf-check-page';
import { RegisterPage } from '@/pages/auth/register-page';
import { DashboardPage } from '@/pages/dashboard/dashboard-page';
import { MyGamesPage } from '@/pages/games/my-games-page';
import { NewGamePage } from '@/pages/games/new-game-page';
import { NotFoundPage } from '@/pages/not-found-page';
import { ParticipantsPage } from '@/pages/participants/participants-page';
import { PaymentDetailPage } from '@/pages/payments/payment-detail-page';
import { PaymentsPage } from '@/pages/payments/payments-page';
import { ResultsPage } from '@/pages/results/results-page';
import { AdminRoute } from '@/routes/admin-route';
import { ProtectedRoute } from '@/routes/protected-route';
import { PublicOnlyRoute } from '@/routes/public-only-route';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  {
    element: <PublicOnlyRoute />,
    children: [
      { path: '/login', element: <CpfCheckPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/participants', element: <ParticipantsPage /> },
          { path: '/games', element: <MyGamesPage /> },
          { path: '/games/new', element: <NewGamePage /> },
          { path: '/payments', element: <PaymentsPage /> },
          { path: '/payments/:id', element: <PaymentDetailPage /> },
          { path: '/results', element: <ResultsPage /> },
          {
            element: <AdminRoute />,
            children: [
              { path: '/admin', element: <AdminDashboardPage /> },
              { path: '/admin/users', element: <AdminUsersPage /> },
              { path: '/admin/users/:id', element: <AdminUserDetailPage /> },
              { path: '/admin/payments', element: <AdminPaymentsPage /> },
              { path: '/admin/contests', element: <AdminContestsPage /> },
              { path: '/admin/statistics', element: <AdminStatisticsPage /> },
              { path: '/admin/ai-games', element: <AdminAiGamesPage /> },
              { path: '/admin/settings', element: <AdminSettingsPage /> },
              { path: '/admin/audit', element: <AdminAuditPage /> },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);
