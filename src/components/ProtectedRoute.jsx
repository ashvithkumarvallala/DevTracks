import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import AuthLoading from './AuthLoading';
import DataGate from './DataGate';
import { SearchProvider } from '../context/SearchContext';

// Wraps every private route. Signed-out visitors are sent to /login and remembered
// (location.state.from) so they return to the page they asked for after logging in.
export default function ProtectedRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <AuthLoading />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Keyed by user so no form draft or dialog carries over between accounts.
  return (
    <DataGate key={user.id}>
      <SearchProvider>
        <Outlet />
      </SearchProvider>
    </DataGate>
  );
}
