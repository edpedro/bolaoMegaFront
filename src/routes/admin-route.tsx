import { Navigate, Outlet } from 'react-router-dom';
import { FullPageLoader } from '@/components/shared/full-page-loader';
import { useAuth } from '@/contexts/auth-context';

export function AdminRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
