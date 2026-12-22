import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { isSupabaseConfigured } from './lib/supabaseClient';
import { AuthProvider } from './context/AuthContext';
import { DevTrackProvider } from './context/DevTrackContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import Layout from './components/Layout';
import AuthLoading from './components/AuthLoading';
import ErrorBoundary from './components/ErrorBoundary';
import ConfigError from './pages/ConfigError';

// Every page is its own downloadable chunk, so the first visit only loads the page being
// opened. Recharts (the largest dependency) is only fetched by pages that draw charts.
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Learning = lazy(() => import('./pages/Learning'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Goals = lazy(() => import('./pages/Goals'));
const Calendar = lazy(() => import('./pages/Calendar'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));

export default function App() {
  // Missing or invalid Supabase environment variables: explain how to fix them
  // instead of crashing. DevTrackProvider is kept so the saved theme still applies.
  if (!isSupabaseConfigured) {
    return (
      <DevTrackProvider>
        <ConfigError />
      </DevTrackProvider>
    );
  }

  return (
    <AuthProvider>
      <DevTrackProvider>
        <BrowserRouter>
          <ErrorBoundary>
          <Suspense fallback={<AuthLoading />}>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="/learning" element={<Learning />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/goals" element={<Goals />} />
                <Route path="/calendar" element={<Calendar />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
          </Routes>
          </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
      </DevTrackProvider>
    </AuthProvider>
  );
}
