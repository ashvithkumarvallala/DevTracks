import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import AuthLoading from './AuthLoading';

const AUTH_PATHS = ['/login', '/signup'];

// Wraps /login and /signup. Signed-in users are redirected into the app, back to the
// page they originally requested when there is one.
export default function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <AuthLoading />;

  if (isAuthenticated) {
    const from = location.state?.from;
    const target =
      from && !AUTH_PATHS.includes(from.pathname)
        ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
        : '/';
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
