import { Navigate, Outlet } from 'react-router-dom';
import { FullPageLoader } from '@/components/shared/full-page-loader';
import { useAuth } from '@/contexts/auth-context';

export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageLoader />;
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
